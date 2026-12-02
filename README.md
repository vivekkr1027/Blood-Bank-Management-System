# HemaLink — Regional Blood Bank & Transfusion Network

A full-stack Next.js (App Router, TypeScript, Tailwind CSS) and Supabase-ready blood bank platform connecting **public visitors**, **blood donors**, **verified hospitals**, **blood bank staff**, and **administrators**.

> **Operational & Regulatory Notice:** This repository includes a clearly labeled **Demo Mode** populated strictly with synthetic sample data. Do not enter real donor or patient protected health information in demo mode, and do not treat this software as production-ready or legally/regulatorily compliant without independent security, operational, and clinical validation by the operating organization.

## Implemented Capabilities

### Public Website
- **Overview (`/`)**: Service workflow, aggregate cleared blood supply summary (zero donor PII or unit storage locations exposed), featured collection sites, and urgent request protocol guidance.
- **Eligibility & Component Guide (`/eligibility`)**: General baseline eligibility criteria, component shelf-life reference, accessible FAQs, and explicit notice that qualified clinical staff make final eligibility decisions on-site.
- **Centers & Drives (`/centers`)**: Searchable and filterable directory of fixed donor centers and mobile blood drives.
- **Public Booking (`/book`)**: Appointment booking workflow with site selection, date/time slots, and authenticated session gating.
- **Urgent Protocol & Contact (`/contact`)**: 24/7 clinical dispatch guidance, hotline display, and regional format info.

### Role-Based Portals & Security
- **Authentication & Approval Gating (`/login`, `/register`, `/pending-approval`)**:
  - Donors activate immediately; Hospital and Blood Bank Staff accounts default to `pending` approval and are blocked from `/hospital` and `/staff` until approved by an Administrator.
  - Server-side `requirePortalUser()` and `authorizeApiRequest()` checks enforce role and approval status on both pages and API Route Handlers.
- **Donor Portal (`/donor`)**: Profile & notification channel preferences, appointment booking/rescheduling/cancellation, reminders, donation history, optional general-guidance eligibility self-check, and privacy consent toggles.
- **Hospital Portal (`/hospital`)**: Facility profile, authorized user roster, blood request submission (group, component, quantity, urgency, delivery location, required-by timestamp), request tracking, and two-way messaging with blood bank staff. Never promises blood availability until staff verify compatibility and confirm allocation.
- **Staff & Inventory Portal (`/staff`)**: Unit-level inventory table, donation intake (enters `quarantined` + `pending_screening`), screening clearance / reactive hold, component processing, returns, discards with reason codes, low-stock and approaching-expiry alerts, advisory ABO/Rh compatibility filter, verified unit allocation (strictly blocks expired, quarantined, or unavailable units server-side), dispatch, and timestamped audit trail.
- **Administration & Reporting (`/admin`)**: Network KPIs, hospital/staff verification approvals, role management, donation center/drive creation & toggles, filterable inventory reports, controlled PII-free CSV exports (logged to `audit_logs`), searchable audit log, configurable regional settings (country, currency, date format, timezone, hotline, alert thresholds, regulatory label/disclaimer), notification provider status, and demo data reset.

## Synthetic Demo Accounts

When Supabase environment variables are not configured, HemaLink runs in **Demo Mode** with one-click role sign-in on `/login` (or password `DemoUser!2026`):

| Role | Email | Approval State |
| :--- | :--- | :--- |
| Donor | `donor@demo.hemalink.org` | Approved |
| Verified Hospital | `hospital@demo.hemalink.org` | Approved |
| Pending Hospital | `pending-hospital@demo.hemalink.org` | Pending (gated at `/pending-approval`) |
| Blood Bank Staff | `staff@demo.hemalink.org` | Approved |
| Administrator | `admin@demo.hemalink.org` | Approved |

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables (optional for Demo Mode)**:
   Copy `.env.example` to `.env.local` and fill in values if connecting Supabase or external notification providers:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SESSION_SECRET` (generate via `openssl rand -base64 32`)
   - Optional notification providers: `EMAIL_PROVIDER`, `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, `SMS_PROVIDER`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`
3. **Database setup (Supabase)**:
   Run the SQL migration and seed scripts in order against your Supabase PostgreSQL project:
   - [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql)
   - [`supabase/seed.sql`](supabase/seed.sql)
4. **Run locally**:
   ```bash
   npm run dev
   ```
5. **Production build check**:
   ```bash
   npm run lint
   npm run build
   ```

## Notification Providers & Safe Fallback
- **In-App Notifications**: Active by default.
- **Email / SMS**: Require `RESEND_API_KEY` or `TWILIO_*` server credentials. When unconfigured, notifications safely record as `simulated_demo_dispatch` and **never expose sensitive health or donor personal details in notification previews**.
