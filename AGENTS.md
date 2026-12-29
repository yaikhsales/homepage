# Yaikh homepage agent guide

Read the [full guide](MUST_READ.md) before changing shared infrastructure or release settings.

## Apps and ports

- `yaikh-com/` is the Next.js marketing and checkout app on `http://localhost:3001`.
- `yaikh-dashboard/` is the Experience dashboard on `http://localhost:3002`.
- Start both with `./run.sh`. Start one with `cd yaikh-com && npm run dev` or `cd yaikh-dashboard && PORT=3002 BROWSER=none npm start`.

## Where code lives

- Pricing is in `yaikh-com/components/pricing-staircase.tsx` and shared price rules are in `yaikh-com/lib/subscription-pricing.ts`.
- Checkout is in `yaikh-com/app/subscribe/`.
- ABA signing is in `yaikh-com/app/api/payway/sign/route.ts`, with helpers in `yaikh-com/lib/payway/`.
- Invoice requests are in `yaikh-com/app/api/plan-interest/route.ts`.
- The admin invoice list is `yaikh-com/app/admin/plan-inquiries/page.tsx`; its cookie helpers are in `yaikh-com/lib/admin.ts`.

## Checks

- Run `cd yaikh-com && npm run typecheck` for the marketing app.
- Run `cd yaikh-com && npm run test:payments` for isolated payment rules. It uses throwaway Mongo, port 3011, and `.next-payments-test`, then cleans up without live DB, PayWay, email, or the running dev server.
- Test only the screen or route you changed. Do not run a production build while the dev server is running.

## Traps

- A push to `main` goes live.
- `README.md` is outdated. `MUST_READ.md` is the full guide.
- Never use the live database.
- Never run `npm run build` while the dev server runs. Both use `yaikh-com/.next`, and the site then breaks.
- Keep local credentials in `yaikh-com/.env.local` and out of commits.
