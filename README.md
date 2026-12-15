# Mintline billing

Single-admin USD billing workspace. Create a customer, issue a multi-item invoice, then open its number to print or record a payment. Payments are manual records. The app does not charge cards or send email.

## Local development

Use JDK 21, Maven 3.9+, Node 22.12+ and PostgreSQL 17. Docker Compose can supply PostgreSQL. Set two different passwords in your shell or secret manager. Keep the database password for subsequent runs with the same volume.

```bash
read -rsp 'Database password: ' DB_PASSWORD
export DB_PASSWORD
read -rsp 'Admin password: ' BILLING_PASSWORD
export BILLING_PASSWORD
docker compose up -d --wait
cd backend
mvn spring-boot:run
```

For an existing PostgreSQL instance, skip Compose and provide an empty database owned by the application user. Defaults are DB_USER=billing and DB_URL=jdbc:postgresql://127.0.0.1:5432/billing. Spring runs src/main/resources/schema.sql on startup. The script creates missing tables and indexes. Use migrations before changing existing tables.

In a second terminal from the project root:

```bash
cd frontend
npm ci
npm run dev
```

Open the Vite address (default port 5173) and sign in as **admin** with BILLING_PASSWORD. Vite forwards /api to Spring Boot on port 8080. Serve both under one HTTPS origin for deployment. The backend uses Spring Security sessions and CSRF tokens. Use a strong password. This development build has no separate staff roles, audit log or automated backups.

## Verification

Run `mvn package` in backend and `npm run build` in frontend. For the browser smoke test start both services against a **disposable empty database**, export the same BILLING_PASSWORD in the test shell, and run the following in frontend:

```bash
npx playwright install chromium
npm test
```

Alternatively set CHROMIUM_PATH to an installed Chromium executable. The test creates a customer, issues a $105 invoice including 5% tax, records $25, checks the $80 balance, settles the invoice and signs out. It leaves those records in the test database.

## Backend structure

Under backend/src/main/java/app, controller exposes JSON endpoints, entity defines validated records, service handles totals and transactions, repository runs parameterized SQL, configuration configures JDBC, and security controls access. GET /api/session returns the login state and CSRF token. Send it as X-CSRF-TOKEN for POST requests and refresh it after login. POST /api/login accepts form fields username and password. GET /api/ledger returns the workspace. POST /api/customers, /api/invoices and /api/invoices/{id}/payments accept JSON. POST /api/logout ends the session.
