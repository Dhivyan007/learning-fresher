package app.service;

import app.entity.BillingModels.*;
import app.repository.BillingRepository;
import java.math.*;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;

@Service
public class BillingService {
    private final BillingRepository repo;
    public BillingService(BillingRepository repo) { this.repo = repo; }

    @Transactional(readOnly=true, isolation=Isolation.REPEATABLE_READ)
    public Map<String,Object> ledger() { return repo.ledger(); }

    public long create(Customer c) { return repo.addCustomer(c); }

    @Transactional
    public long issue(Invoice i) {
        BigDecimal subtotal = i.items().stream()
            .map(item -> item.price().multiply(BigDecimal.valueOf(item.quantity())))
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        var tax = subtotal.multiply(i.tax()).movePointLeft(2);
        return repo.addInvoice(i, subtotal.add(tax).setScale(2, RoundingMode.HALF_UP));
    }

    @Transactional
    public void record(long id, Payment payment) {
        if (payment.amount().compareTo(repo.lockBalance(id)) > 0)
            throw new IllegalArgumentException("Payment exceeds the outstanding balance.");
        repo.pay(id, payment);
    }
}
