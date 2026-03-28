# ApexFares

Premium flight deal discovery platform. Find the cheapest Business Class and First Class fares worldwide.

## Tech Stack

- **Framework**: Next.js 15 (App Router) + React 19
- **Language**: TypeScript (strict)
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: PostgreSQL via Prisma
- **Auth**: Clerk
- **Cache**: Upstash Redis (optional)
- **Email**: Resend (optional)
- **Deployment**: Vercel + Neon/Supabase

---

## Local Setup

### Prerequisites

- Node.js 20+
- pnpm, npm, or yarn
- PostgreSQL (local or [Neon](https://neon.tech) free tier)

### 1. Clone and install

```bash
git clone <your-repo-url>
cd apex-fares
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in:
- `DATABASE_URL` — your PostgreSQL connection string
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` — from [clerk.com](https://clerk.com)
- Leave `FLIGHT_PROVIDER=mock` to run without API keys

### 3. Set up the database

```bash
# Generate Prisma client
npm run db:generate

# Push schema to database (creates tables)
npm run db:push

# Seed with airports, airlines, and sample data
npm run db:seed
```

### 4. Install shadcn/ui components

Run this once to install the UI components used by the app:

```bash
npx shadcn@latest add button input label select badge card tabs separator tooltip popover command calendar skeleton dialog sheet slider
```

### 5. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Running Without API Keys (Mock Mode)

The app ships with a **mock flight provider** that generates realistic Business and First Class fare data. This works out of the box — no Amadeus or other API keys needed.

To use mock mode, ensure in `.env.local`:
```
FLIGHT_PROVIDER=mock
```

This is the default.

---

## Connecting a Real Flight Provider

### Amadeus (recommended for testing)

1. Create a free account at [developers.amadeus.com](https://developers.amadeus.com)
2. Create an app → copy Client ID and Secret
3. In `.env.local`:
   ```
   FLIGHT_PROVIDER=amadeus
   AMADEUS_CLIENT_ID=your_client_id
   AMADEUS_CLIENT_SECRET=your_client_secret
   AMADEUS_ENVIRONMENT=test
   ```

---

## Project Structure

```
app/            Next.js pages and API routes
components/     React components (search, results, layout, shared)
lib/            Business logic (providers, scoring, validation, utils)
prisma/         Database schema and seed script
store/          Zustand client state
types/          Shared TypeScript types
tests/          Unit and E2E tests
```

---

## Key Commands

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript type check |
| `npm run db:seed` | Seed airports + sample data |
| `npm run db:studio` | Open Prisma Studio (DB GUI) |
| `npm test` | Run unit tests |
| `npm run test:e2e` | Run Playwright E2E tests |

---

## Phased Roadmap

| Phase | Features |
|---|---|
| **1 (current)** | Search form, results, flight detail, mock provider, auth |
| **2** | Price alerts, saved itineraries, flexible dates, deal finder |
| **3** | Subscriptions, admin dashboard, analytics, real provider |

---

## Legal Notes

- This app does **not** scrape any website
- All flight data comes from official API providers
- Affiliate redirect behavior is disclosed to users
- See `/terms`, `/privacy`, and `/affiliate-disclosure` (placeholder pages)
