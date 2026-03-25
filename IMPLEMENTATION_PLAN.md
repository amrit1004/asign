# Implementation Status Against PRD

## Completed in this repository

- **Auth and Roles:** subscriber/admin role model + token auth middleware.
- **Subscription Lifecycle (MVP):** monthly/yearly setup and active-status gating.
- **Score System:** Stableford validation and rolling latest-5 retention.
- **Draw System:** monthly draw payload with random/weighted modes and simulation vs publish.
- **Prize Pool:** tiered split 40/35/25 plus jackpot rollover behaviour.
- **Charity:** minimum 10% contribution validation and per-subscriber contribution calculations.
- **Winner Verification:** pending -> approved/rejected and pending -> paid transitions.
- **User Dashboard API:** subscription, scores, charity selection, participation, winnings.
- **Admin Dashboard API:** users, draws, total prize pool, charity totals, winners list.
- **Scalability Base:** SQL schema and indexes suitable for Supabase/Postgres migration.

## Remaining for production hardening

- Stripe Checkout + webhook sync for real billing lifecycle states.
- Secure password hashing and refresh-token/session revocation.
- File upload storage + signed URLs for winner proof.
- Email notification system for draws, status changes, payouts.
- Full front-end UI with motion interactions and responsive design polish.
- Background job scheduler for monthly draws.
- Expanded integration and e2e test suite.
