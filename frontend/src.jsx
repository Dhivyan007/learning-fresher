import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  LayoutDashboard,
  FileText,
  Users,
  Wallet,
  LogOut,
  Plus,
  ArrowRight,
  Search,
  X,
  Trash2,
  Printer,
  ArrowUpRight,
  Clock,
  TriangleAlert,
  CalendarDays,
  ChevronRight,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";

const money = (n) =>
  Number(n).toLocaleString("en-US", { style: "currency", currency: "USD" });
const sum = (rows, key) =>
  rows.reduce((s, r) => s + Math.round(r[key] * 100), 0) / 100;
const date = (d) =>
  new Date(d + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const day = (offset = 0) =>
  new Date(Date.now() + 86400000 * offset).toISOString().slice(0, 10);
const pages = {
  Overview: LayoutDashboard,
  Invoices: FileText,
  Customers: Users,
  Payments: Wallet,
};
const blank = () => ({ description: "", quantity: 1, price: "" });
const Brand = () => (
  <strong className="brand">
    <Layers /> Mintline
  </strong>
);
let token;
async function api(path, data) {
  const form = data instanceof URLSearchParams;
  const r = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          headers: {
            "X-CSRF-TOKEN": token,
            ...(!form && { "Content-Type": "application/json" }),
          },
          body: form ? data : JSON.stringify(data),
        }
      : {},
  );
  const result = await r.json().catch(() => null);
  if (!r.ok)
    throw Error(
      result?.message ||
        (r.status === 401
          ? "Check your login details."
          : r.status === 403
            ? "Session expired. Reload to sign in."
            : "Check the fields and try again."),
    );
  return result;
}

function App() {
  const [ledger, setLedger] = useState(null),
    [page, setPage] = useState("Overview"),
    [modal, setModal] = useState(null);
  const [error, fail] = useState(""),
    [busy, setBusy] = useState(false),
    [query, search] = useState(""),
    [status, filter] = useState("All");
  const [lines, setLines] = useState([blank()]),
    [tax, setTax] = useState(0);
  const [ready, setReady] = useState(false);
  async function refresh() {
    const s = await api("session");
    token = s.token;
    setLedger(s.authenticated ? await api("ledger") : null);
    setReady(true);
  }
  useEffect(() => {
    refresh().catch(() => fail("Cannot connect to the billing server."));
  }, []);
  function open(m) {
    fail("");
    setModal(m);
    setLines([blank()]);
    setTax(0);
  }
  function go(p) {
    setPage(p);
    search("");
    filter("All");
    open(null);
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    fail("");
    try {
      if (!ledger) await api("login", new URLSearchParams(data));
      else if (modal === "Customer") await api("customers", data);
      else if (modal === "Invoice")
        await api("invoices", { ...data, tax, items: lines });
      else await api("invoices/" + modal.id + "/payments", data);
      await refresh();
      open(null);
    } catch (err) {
      fail(err.message);
    } finally {
      setBusy(false);
    }
  }
  const warning = error && <p role="alert">{error}</p>;
  if (!ledger)
    return (
      <main className="login">
        <form onSubmit={submit}>
          <Brand />
          <h1>Welcome back</h1>
          <p>Sign in to your billing workspace.</p>
          <label>
            Username
            <input
              name="username"
              autoComplete="username"
              defaultValue="admin"
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
            />
          </label>
          {warning}
          <button disabled={busy || !ready}>
            Sign in <ArrowRight />
          </button>
        </form>
      </main>
    );
  const { customers, invoices, payments, items } = ledger;
  const overview = page === "Overview";
  const outstanding = invoices.filter((i) => i.status !== "Paid");
  const balance = (rows) => sum(rows, "total") - sum(rows, "paid");
  const months = Array.from({ length: 6 }, (_, i) => {
    const now = new Date(),
      d = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + i, 1),
      );
    return {
      name: d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
      value: sum(
        payments.filter((p) =>
          p.paid_on.startsWith(d.toISOString().slice(0, 7)),
        ),
        "amount",
      ),
    };
  });
  const max = Math.max(1, ...months.map((m) => m.value));
  const invoice = typeof modal === "object" && modal;
  const rows = invoice
    ? items.filter((l) => l.invoice_id === invoice.id)
    : lines;
  const subtotal =
    rows.reduce((n, l) => n + Math.round(l.price * 100) * l.quantity, 0) / 100;
  const taxAmount =
    Number(
      (BigInt(Math.round(subtotal * 100)) *
        BigInt(Math.round(Number(tax) * 100)) +
        5000n) /
        10000n,
    ) / 100;
  const newInvoice = () => open(customers.length ? "Invoice" : "Customer");
  const match = (s) => s.toLowerCase().includes(query.toLowerCase());
  const list =
    page === "Customers"
      ? customers.filter((c) => match(c.name + " " + c.email))
      : page === "Payments"
        ? payments
            .map((p) => ({
              ...p,
              name: invoices.find((i) => i.id === p.invoice_id).name,
            }))
            .filter((p) => match(p.name + " INV-" + p.invoice_id))
        : overview
          ? invoices.slice(0, 6)
          : invoices.filter(
              (i) =>
                match(i.name + " INV-" + i.id) &&
                (status === "All" || i.status === status),
            );
  const person = (name) => (
    <span className="person">
      <b>{name.slice(0, 2).toUpperCase()}</b>
      {name}
    </span>
  );
  return (
    <div className="shell">
      <aside>
        <Brand />
        <small>WORKSPACE</small>
        <nav>
          {Object.entries(pages).map(([p, Icon]) => (
            <button
              key={p}
              className={page === p ? "active" : ""}
              onClick={() => go(p)}
            >
              <Icon />
              {p}
            </button>
          ))}
        </nav>
        <button
          className="logout"
          onClick={async () => {
            await api("logout", {});
            location.reload();
          }}
        >
          <LogOut />
          Sign out
        </button>
      </aside>
      <main>
        <header>
          <span>
            Workspace <ChevronRight /> <strong>{page}</strong>
          </span>
          <span>
            <CalendarDays />
            {date(day())}
            <b>AD</b>
          </span>
        </header>
        <section>
          <div className="bar">
            <div>
              <h1>{overview ? "Billing overview" : page}</h1>
              <p>
                {overview
                  ? "Track your revenue and outstanding invoices."
                  : page === "Customers"
                    ? "Manage your customer directory."
                    : page === "Payments"
                      ? "Review recorded payments."
                      : "View and manage your invoices."}
              </p>
            </div>
            <button
              onClick={
                page === "Customers" ? () => open("Customer") : newInvoice
              }
            >
              <Plus />
              {page === "Customers" || !customers.length
                ? "New customer"
                : "New invoice"}
            </button>
          </div>
          {!modal && warning}
          {overview && (
            <>
              <div className="metrics">
                {[
                  [Wallet, "Total collected", sum(payments, "amount")],
                  [Clock, "Outstanding", balance(outstanding)],
                  [
                    TriangleAlert,
                    "Overdue",
                    balance(invoices.filter((i) => i.status === "Overdue")),
                  ],
                  [FileText, "Total invoiced", sum(invoices, "total")],
                ].map(([Icon, label, n]) => (
                  <article key={label}>
                    <span>
                      <Icon />
                      {label}
                    </span>
                    <strong>{money(n)}</strong>
                  </article>
                ))}
              </div>
              <div className="charts">
                <article>
                  <div className="bar">
                    <h2>Payment activity</h2>
                    <small>Last 6 months</small>
                  </div>
                  <div className="plot">
                    {months.map((m) => (
                      <div key={m.name}>
                        <small>{m.value ? money(m.value) : "$0"}</small>
                        <i style={{ height: (m.value / max) * 120 + 3 }} />
                        {m.name}
                      </div>
                    ))}
                  </div>
                </article>
                <article>
                  <h2>Invoice status</h2>
                  <div className="legend">
                    {["Paid", "Partial", "Unpaid", "Overdue"].map((s) => {
                      const count = invoices.filter(
                        (i) => i.status === s,
                      ).length;
                      return (
                        <button
                          key={s}
                          onClick={() => {
                            go("Invoices");
                            filter(s);
                          }}
                        >
                          <span className={s}>{s}</span>
                          <em>
                            <i
                              style={{
                                width:
                                  (100 * count) / (invoices.length || 1) + "%",
                              }}
                            />
                          </em>
                          {count}
                        </button>
                      );
                    })}
                  </div>
                </article>
              </div>
            </>
          )}
          <article className="table">
            <div className="bar">
              {overview ? (
                <>
                  <h2>Recent invoices</h2>
                  <button className="link" onClick={() => go("Invoices")}>
                    View all <ArrowRight />
                  </button>
                </>
              ) : (
                <>
                  <div className="search">
                    <Search />
                    <input
                      placeholder={"Search " + page.toLowerCase()}
                      value={query}
                      onChange={(e) => search(e.target.value)}
                    />
                  </div>
                  {page === "Invoices" && (
                    <select
                      aria-label="Status"
                      value={status}
                      onChange={(e) => filter(e.target.value)}
                    >
                      {["All", "Paid", "Partial", "Unpaid", "Overdue"].map(
                        (s) => (
                          <option key={s}>{s}</option>
                        ),
                      )}
                    </select>
                  )}
                </>
              )}
            </div>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {(page === "Customers"
                      ? ["Customer", "Email", "Invoices", "Balance"]
                      : page === "Payments"
                        ? ["Invoice", "Customer", "Payment date", "Amount"]
                        : [
                            "Invoice",
                            "Customer",
                            "Due date",
                            "Amount",
                            "Status",
                            "",
                          ]
                    ).map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {list.map((r) => (
                    <tr key={r.id}>
                      {page === "Customers" ? (
                        <>
                          <td>{person(r.name)}</td>
                          <td>{r.email}</td>
                          <td>
                            {
                              invoices.filter((i) => i.customer_id === r.id)
                                .length
                            }
                          </td>
                          <td>
                            {money(
                              balance(
                                invoices.filter((i) => i.customer_id === r.id),
                              ),
                            )}
                          </td>
                        </>
                      ) : page === "Payments" ? (
                        <>
                          <td>INV-{r.invoice_id}</td>
                          <td>{person(r.name)}</td>
                          <td>{date(r.paid_on)}</td>
                          <td>{money(r.amount)}</td>
                        </>
                      ) : (
                        <>
                          <td>
                            <button className="link" onClick={() => open(r)}>
                              INV-{r.id}
                            </button>
                          </td>
                          <td>{person(r.name)}</td>
                          <td>{date(r.due)}</td>
                          <td>{money(r.total)}</td>
                          <td>
                            <span className={"badge " + r.status}>
                              {r.status}
                            </span>
                          </td>
                          <td>
                            <button
                              aria-label="Open invoice"
                              className="link"
                              onClick={() => open(r)}
                            >
                              <ArrowUpRight />
                            </button>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!list.length && (
              <div className="empty">
                {query || status !== "All"
                  ? "No matching records."
                  : !customers.length
                    ? "Add your first customer to start billing."
                    : page === "Payments"
                      ? "Open an invoice to record a payment."
                      : "Create your first invoice to see it here."}
              </div>
            )}
          </article>
        </section>
      </main>
      {modal && (
        <div className="overlay">
          <form role="dialog" aria-modal="true" onSubmit={submit}>
            <div className="bar">
              <h2>
                {invoice
                  ? "Invoice INV-" + invoice.id
                  : "New " + modal.toLowerCase()}
              </h2>
              <button
                className="link"
                type="button"
                aria-label="Close"
                onClick={() => open(null)}
              >
                <X />
              </button>
            </div>
            {modal === "Customer" ? (
              <>
                <label>
                  Customer name
                  <input name="name" maxLength={120} required />
                </label>
                <label>
                  Email
                  <input type="email" name="email" required />
                </label>
              </>
            ) : (
              <>
                {invoice ? (
                  <>
                    <h3>{invoice.name}</h3>
                    {invoice.email}
                    <p>
                      Issued {date(invoice.issued)} · Due {date(invoice.due)}
                    </p>
                    {rows.map((r) => (
                      <p className="bar" key={r.id}>
                        {r.description} × {r.quantity}
                        <strong>{money(r.quantity * r.price)}</strong>
                      </p>
                    ))}
                  </>
                ) : (
                  <>
                    <label>
                      Customer
                      <select name="customerId">
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} · {c.email}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="bar">
                      <label>
                        Due date
                        <input
                          type="date"
                          name="due"
                          min={day()}
                          defaultValue={day(30)}
                          required
                        />
                      </label>
                      <label>
                        Tax (%)
                        <input
                          type="number"
                          required
                          min="0"
                          max="100"
                          step=".01"
                          value={tax}
                          onChange={(e) => setTax(e.target.value)}
                        />
                      </label>
                    </div>
                    {lines.map((line, index) => (
                      <div className="line" key={index}>
                        {["description", "quantity", "price"].map((key, j) => (
                          <label key={key}>
                            {["Description", "Qty", "Price ($)"][j]}
                            <input
                              required
                              type={j ? "number" : "text"}
                              min={j === 1 ? 1 : 0.01}
                              step={j === 1 ? 1 : 0.01}
                              maxLength={180}
                              value={line[key]}
                              onChange={(e) =>
                                setLines(
                                  lines.map((l, k) =>
                                    index === k
                                      ? { ...l, [key]: e.target.value }
                                      : l,
                                  ),
                                )
                              }
                            />
                          </label>
                        ))}
                        <button
                          type="button"
                          aria-label="Remove item"
                          className="link"
                          disabled={lines.length === 1}
                          onClick={() =>
                            setLines(lines.filter((_, k) => k !== index))
                          }
                        >
                          <Trash2 />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="link"
                      onClick={() => setLines([...lines, blank()])}
                    >
                      <Plus /> Add item
                    </button>
                  </>
                )}
                <hr />
                <p className="bar">
                  Subtotal <strong>{money(subtotal)}</strong>
                </p>
                <p className="bar">
                  Tax ({invoice ? invoice.tax : tax}%){" "}
                  <strong>
                    {money(invoice ? invoice.total - subtotal : taxAmount)}
                  </strong>
                </p>
                <h3 className="bar">
                  Total{" "}
                  <strong>
                    {money(invoice ? invoice.total : subtotal + taxAmount)}
                  </strong>
                </h3>
                {invoice && (
                  <>
                    <p className="bar">
                      Paid <strong>{money(invoice.paid)}</strong>
                    </p>
                    <h3 className="bar">
                      Balance <strong>{money(balance([invoice]))}</strong>
                    </h3>
                    <button
                      type="button"
                      className="link"
                      onClick={() => window.print()}
                    >
                      <Printer /> Print invoice
                    </button>
                    {invoice.status !== "Paid" && (
                      <label className="record">
                        Payment amount ($)
                        <input
                          name="amount"
                          type="number"
                          step=".01"
                          min=".01"
                          max={balance([invoice]).toFixed(2)}
                          defaultValue={balance([invoice]).toFixed(2)}
                          required
                        />
                      </label>
                    )}
                  </>
                )}
              </>
            )}
            {warning}
            {invoice?.status !== "Paid" && (
              <button disabled={busy}>
                {invoice
                  ? "Record payment"
                  : modal === "Customer"
                    ? "Save customer"
                    : "Issue invoice"}
              </button>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
