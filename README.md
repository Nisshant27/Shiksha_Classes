# Shiksha Classes

Website for Shiksha Classes, a tuition centre with about 300 students in classes 6 to 11.

Parents log in with their phone number and a one-time code to follow their own child: fees, attendance, marks, homework, timings and notices. The teacher runs everything from one admin account, and sends ready-written WhatsApp messages with a tap.

## How it is built

| Part | Choice | Why |
|---|---|---|
| Screens | React, TypeScript, Vite, Tailwind CSS | A fast site that works well on phones |
| Database, login, files | [Supabase](https://supabase.com) (Postgres) | The access rules live in the database itself |
| Hosting | [Cloudflare Workers static assets](https://developers.cloudflare.com/workers/static-assets/) | Free, with no request limit for static files |
| Login codes | A Supabase function that sends SMS through [2Factor](https://2factor.in) | Pay per SMS, with no monthly fee |

There is no server of our own. The browser talks to Supabase, and Postgres row level security decides what each person can read or change. So a mistake in a screen cannot show a parent another family's child.

- **Access rules, tables and functions:** [`supabase/migrations`](supabase/migrations)
- **Tests of those rules, run as a visitor, a parent and the admin:** [`tests/access.test.ts`](tests/access.test.ts)
- **Admin screens:** [`src/admin`](src/admin). **Parent screens:** [`src/parent`](src/parent)
- **Putting it online:** [`docs/SETUP.md`](docs/SETUP.md)

## Run it on your computer

You need Node 22 and Docker.

```sh
npm install
npm run db:start            # local database with made-up students; prints a publishable key
cp .env.example .env.local  # paste that key into it
npm run dev
```

Open http://127.0.0.1:5173 and log in with a demo number. The code is always `123456`.

| Number | Who |
|---|---|
| 9800000099 | Admin |
| 9800000001 | Parent with two children |
| 9800000002, 9800000003 | Parents with one child |

```sh
npm test            # dates, phone numbers, Excel import, WhatsApp text
npm run test:db     # access rules and fee rules, on the local database
npm run db:reset    # start again with fresh demo data
```

## Private data

This repository is public. Never commit student lists, backups or keys. `.gitignore` already leaves out CSV and Excel files, `.env` files and a `backups/` folder.
