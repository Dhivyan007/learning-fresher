const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(15000);
    p.on("pageerror", (e) => console.log(e.message));
    p.on("response", (r) => {
      if (r.url().includes("/api/")) console.log(r.status(), r.url());
    });
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const fill = (name, value) => p.getByLabel(name).fill(value);
    await p.goto("http://localhost:5173");
    await fill("Password", process.env.BILLING_PASSWORD);
    await click("Sign in");
    await p.getByText("Add your first customer to start billing.").waitFor();
    await click("New customer");
    await fill("Customer name", "Smoke Test");
    await fill("Email", "smoke@example.test");
    await click("Save customer");
    await click("New invoice");
    await fill("Description", "Test item");
    await fill("Qty", "2");
    await fill("Price", "50");
    await fill("Tax", "5");
    await click("Issue invoice");
    await click("Open invoice");
    await fill("Payment amount", "25");
    await click("Record payment");
    await p.getByText("Partial", { exact: true }).last().waitFor();
    await click("Open invoice");
    await p.getByText("$80.00", { exact: true }).last().waitFor();
    await click("Record payment");
    await p.locator(".badge.Paid").waitFor();
    await click("Sign out");
    await p.getByLabel("Password").waitFor();
    console.log("PASS");
  } finally {
    await browser.close();
  }
})();
