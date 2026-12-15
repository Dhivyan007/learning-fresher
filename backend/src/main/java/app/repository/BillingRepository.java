package app.repository;

import app.entity.BillingModels.*;
import java.math.BigDecimal;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class BillingRepository {
    private final JdbcTemplate db;
    public BillingRepository(JdbcTemplate db) { this.db = db; }

    public Map<String, Object> ledger() {
        return Map.of(
            "customers", db.queryForList("select * from customers order by name"),
            "invoices", db.queryForList("""
                select i.*, c.name, c.email, coalesce(p.paid,0) paid,
                  case when p.paid=i.total then 'Paid' when due<current_date then 'Overdue'
                       when p.paid>0 then 'Partial' else 'Unpaid' end status
                from invoices i join customers c on c.id=i.customer_id
                left join (select invoice_id,sum(amount) paid from payments group by invoice_id) p
                  on p.invoice_id=i.id order by i.id desc
                """),
            "payments", db.queryForList("select * from payments order by id desc"),
            "items", db.queryForList("select * from items order by id"));
    }

    public long addCustomer(Customer c) {
        return db.queryForObject("insert into customers(name,email) values(?,lower(?)) returning id",
            Long.class, c.name().strip(), c.email());
    }

    public long addInvoice(Invoice i, BigDecimal total) {
        long id = db.queryForObject("""
            insert into invoices(customer_id,due,tax,total) values(?,?,?,?) returning id
            """, Long.class, i.customerId(), i.due(), i.tax(), total);
        for (Item line : i.items()) {
            db.update("insert into items(invoice_id,description,quantity,price) values(?,?,?,?)",
                id, line.description().strip(), line.quantity(), line.price());
        }
        return id;
    }

    public BigDecimal lockBalance(long id) {
        var total = db.queryForObject("select total from invoices where id=? for update", BigDecimal.class,id);
        var paid = db.queryForObject("select coalesce(sum(amount),0) from payments where invoice_id=?",
            BigDecimal.class,id);
        return total.subtract(paid);
    }

    public void pay(long id, Payment p) {
        db.update("insert into payments(invoice_id,amount) values(?,?)", id, p.amount());
    }
}
