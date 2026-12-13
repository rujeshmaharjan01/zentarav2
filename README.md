# Zentara Travels

Travel booking site for Zentara Travels. Next.js 16, React 19, Prisma 7 (Postgres), Better Auth, Tailwind.

Bookings are requests, not instant purchases: customers submit a trip request, and an admin confirms availability and sets the quote total. Public pages never show prices.

## Local setup

```bash
bun install
cp .env.example .env      # fill in the values
bunx prisma migrate deploy
bun run dev
```

Open http://localhost:3000.

`bun install` runs `prisma generate` automatically. To seed sample data: `bunx prisma db seed`.

## Environment

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string. Neon needs `sslmode=require`. |
| `NEXT_PUBLIC_APP_URL` | yes | Public origin, used for links and sitemap. |
| `BETTER_AUTH_URL` | yes | Same origin as the app. |
| `BETTER_AUTH_SECRET` | yes | Random secret, e.g. `openssl rand -base64 32`. |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | for GitHub login | Callback: `<origin>/api/auth/callback/github`. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | for Google login | Callback: `<origin>/api/auth/callback/google`. |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | production | Without SMTP, development logs emails instead of sending; production returns errors. |
| `BOOKING_NOTIFY_EMAIL` | no | Receives new booking requests. Defaults to `SMTP_FROM`. |

`NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL` must match the URL users open, including port on localhost.

## Checks

```bash
bunx tsc --noEmit
bun test
bun run lint
bun run build
```

## Deploy

1. Set the environment variables above in the host (Vercel).
2. Run `bunx prisma migrate deploy` against the production database.
3. Build with `bun run build`.

Migrations are in `prisma/migrations`. If `migrate deploy` times out with `P1002` on Neon, a stale advisory lock from an interrupted run is the usual cause; remove `channel_binding=require` from the URL if the driver cannot connect.
