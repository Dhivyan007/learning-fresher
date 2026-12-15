create table if not exists customers(
 id bigint generated always as identity primary key,
 name varchar(120) not null,
 email varchar(254) not null unique
);
create table if not exists invoices(
 id bigint generated always as identity (start with 1001) primary key,
 customer_id bigint not null references customers,
 issued date not null default current_date,
 due date not null check(due >= issued),
 tax numeric(5,2) not null check(tax between 0 and 100),
 total numeric(18,2) not null check(total > 0)
);
create table if not exists items(
 id bigint generated always as identity primary key,
 invoice_id bigint not null references invoices,
 description varchar(180) not null,
 quantity integer not null check(quantity > 0),
 price numeric(14,2) not null check(price > 0)
);
create table if not exists payments(
 id bigint generated always as identity primary key,
 invoice_id bigint not null references invoices,
 amount numeric(18,2) not null check(amount > 0),
 paid_on date not null default current_date
);
create index if not exists payments_invoice on payments(invoice_id);
create index if not exists items_invoice on items(invoice_id);
