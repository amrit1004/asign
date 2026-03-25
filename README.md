# Golf Charity Subscription Platform (Selection Sample)

This repository contains an end-to-end MVP implementation for the **Golf Charity Subscription Platform** from the PRD.

## What is implemented

- Public + authenticated + admin APIs
- JWT-like session token (HMAC signed)
- Subscription plans and access gating
- Rolling 5-score Stableford score management
- Monthly draw engine (random + weighted)
- Prize pool tier split (40/35/25) with jackpot rollover
- Charity selection and minimum 10% contribution validation
- Winner proof upload placeholder + admin approval/rejection + payout state transitions
- User dashboard and admin dashboard JSON summaries
- SQL schema for Supabase/PostgreSQL
- Automated tests for critical domain rules

## Run locally

```bash
npm install
npm test
npm run dev
```

Server starts at `http://localhost:3000`.

## Key endpoints

- `POST /auth/signup`
- `POST /auth/login`
- `GET /me/dashboard`
- `POST /scores`
- `GET /scores`
- `POST /draws/simulate` (admin)
- `POST /draws/publish` (admin)
- `POST /winners/:id/verify` (admin)
- `POST /winners/:id/payout` (admin)
- `GET /admin/dashboard` (admin)

## Notes

- This implementation is intentionally dependency-light for portability in assessment environments.
- For production, swap in Stripe webhooks, Supabase Auth, object storage for proof files, and a full UI framework.
