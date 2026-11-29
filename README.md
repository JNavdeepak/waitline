# Waitline: class waitlist SMS console (ENG-135180)

Floor staff and managers manage class waitlists, watch open seats and run the notification job. SMS goes through a Twilio **mock**; nothing is sent.

| Layer | Tech |
|---|---|
| Client | React 18, TypeScript, Vite, Tailwind CSS 3, TanStack Query, React Router |
| Server | Node.js, Express 4, TypeScript (run with tsx), Zod |
| Database | PostgreSQL 16 + Prisma 6 |
| Tests | Vitest (+ Supertest) |
| Docs | [ERD](docs/ERD.md) · [API contracts](docs/API.md) |

## Run it

```bash
docker compose up -d                       # Postgres on :5432

cd server
cp .env.example .env
npm install
npx prisma migrate dev --name init         # creates tables, generates the client
npm run db:seed                            # 8 classes, 6 waitlists, failure-prone demo numbers
npm run dev                                # API on :4000

cd ../client
npm install
npm run dev                                # UI on :5173 (proxies /api to :4000)
```

Try it: in **Classes** (dev build) click **Release seat** on a full class with a waitlist, then **Run notification job**. Seeded numbers ending `0196` and `0129` fail on purpose, so you can see retries and error details.

## Tests

```bash
cd server && npm test          # job engine, retry rules, validation, API surface
cd client && npm run typecheck
```

The job engine (`server/src/engine`) depends on a small `JobStore` interface, not on Prisma, so its rules are unit-tested with an in-memory store. `PrismaJobStore` is the production implementation. Integration tests against a real database are not included yet.

## Layout

```
server/prisma/        schema + seed
server/src/engine/    notification job, retry logic, Prisma store
server/src/sms/       SmsProvider interface + Twilio mock
server/src/routes/    REST routes
client/src/pages/     Dashboard, Classes, Waitlist, Notifications, Jobs
client/src/components Layout, Badge, Modal, Table, states
```
