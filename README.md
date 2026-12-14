# Pebblo Admin

The admin console for Pebblo: one place to see how the business is doing and to act on users, workspaces,
plans, payments, published sites, support messages, the status page and the system. It is a separate web app
that talks to the same API as the main app ([pebblo-backend](https://github.com/mrtdofficial11/pebblo-backend)),
under `/api/v1/admin`.

| Page | What you can do |
| --- | --- |
| Overview | Users, paying workspaces, monthly recurring revenue, 30-day revenue, sign-ups chart, health warnings |
| Growth | Month by month: sign-ups, first Launch Check, free → paid, MRR, revenue, cancellations |
| Users | Search; see workspaces, devices, sign-ins and payments; suspend or unsuspend (optionally taking their sites down), sign out everywhere, confirm an email, reset two-factor sign-in; download their data or delete the account (DPDP requests) |
| Workspaces & plans | Search by name or member email, filter by plan; see usage; give credits or AI fixes; give a complimentary plan until a date, or end it; cancel a paid plan's renewal (or undo), move to a cheaper plan from the next renewal; pause AI |
| Payments & GST | Every order, filter failed or paid, download invoices; invoices for a date range as CSV (GSTIN, state, taxable value, GST) |
| Waitlist | Everyone who left their email, by source, with whether they signed up; CSV export |
| Announcements | Email everyone, paying, free or team customers; product news only to those who opted in; send yourself a test first |
| Projects | Every project with its Launch Check history and open issues (read-only) |
| AI usage & cost | Switch estimated Claude costs between INR and USD by day, model and workspace. Review unusual jumps or pause AI for a workspace. |
| Published sites | Take a site down (with an email to the owners) or restore it |
| Support | Messages from the Help page, with delivery state |
| Status page | Post incidents, post updates, resolve |
| System | Release, settings in use, alerts, background jobs, emails that did not send (send again), backups |
| Audit log | Every change made from the console: who, what, when, from which IP |

### AI cost currency

AI costs default to **₹ INR**. Select **Edit rate** to adjust the rupees per dollar or **$ USD** to see the original dollar estimates.
The console applies one rate across the displayed period and remembers the choice in this browser.
The default is a dated [Federal Reserve reference rate](https://fred.stlouisfed.org/series/DEXINUS) shown beside the switch. It does not update automatically.
Changing this setting leaves recorded amounts, invoices and billing unchanged.

## Who can use it

The API decides, on every request:

- the account's email is in `ADMIN_EMAILS` (API setting) and confirmed;
- in production, the account has two-factor sign-in on (turn it on in the main app: Settings → Security);
- the sign-in is less than 12 hours old (then the console asks you to sign in again);
- if `ADMIN_IPS` is set, the request comes from one of those addresses.

**Support role:** emails in `SUPPORT_EMAILS` get a limited console: people, workspaces, projects, sites, waitlist,
support, status page and system; they can confirm emails, sign people out and resend emails. They do not see
revenue, payments, growth, AI costs, announcements or the audit log, and cannot suspend, delete, change plans or
pause AI. The API enforces this; the console just hides what they cannot use.

Everything that changes data asks for confirmation (and usually a reason) and is written to the audit log.

## Run it locally

1. In pebblo-backend's `.env`, add your email and the console's address, then start the API (`npm run dev`):

   ```
   ADMIN_EMAILS=you@example.com
   ADMIN_ORIGIN=http://localhost:5175
   ```

2. Here: `cp .env.example .env` (change `VITE_API_URL` if your API is not on port 4000), then

   ```
   npm install
   npm run dev
   ```

3. Open http://localhost:5175 and sign in with your normal Pebblo account (it must have a confirmed email).
   No account yet? In pebblo-backend run `npm run admin -- create-admin you@example.com`: it asks for a password
   (hidden) and creates the account with its email already confirmed (or sets a new password on an existing one).

### Try it with demo data

To see every page full of made-up data without touching your own development data, in pebblo-backend:

```
npm run demo:admin
npm run dev:demo
```

The first builds `.data/admin-demo` (about 260 customers at @example.com addresses, teams, payments, projects,
Launch Checks, AI usage, waitlist, incidents, announcements) and asks you to choose a password for your
`ADMIN_EMAILS` account in that demo database. The second runs the API on it. Then start this console and sign in.
Run `npm run dev` again to go back to your normal data; delete `.data/admin-demo` when you're done.

## Deploy

pebblo-backend's `deploy/compose.yml` builds this folder (clone it next to pebblo-backend, or set `ADMIN_DIR`)
and the main Caddy serves it on `ADMIN_DOMAIN` with HTTPS. Set in `deploy/.env`:

```
ADMIN_DOMAIN=admin.yourdomain.com
ADMIN_EMAILS=you@yourdomain.com
```

Keep `ADMIN_DOMAIN` on the same domain as the API (for example `admin.pebblo.dev` next to `api.pebblo.dev`) so the
sign-in cookie is sent. The image's own Caddy sets a strict content policy (scripts only from the console, requests
only to the API), no framing, no caching and no search indexing.

## Checks

`npm run typecheck`, `npm test`, `npm run build`. CI also builds the image and validates the Caddyfile.
