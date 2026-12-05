# TestFlow

A web app for pentest engagements. You can create clients and each client has as many "tests" as needed, I have inlcuded a few examples of what the JSON formatting is like for these tests, each test has its own checklist, scope, creds, variables, auth, and notes. Fair warning: it's probably not much use to anyone who doesn't have my exact notes. I will not be including my full JSON checklists for testing as some of its confidential per my job. 

It's a SvelteKit app with a local SQLite database (Drizzle ORM + better-sqlite3), styled with Tailwind. It's meant to run locally on your own machine.

## Requirements

- Node.js 22.12+ (or 20.19+), as required by Vite 8
- npm
- A C/C++ toolchain, in case `better-sqlite3` has no prebuilt binary for your platform

## Getting started

```sh
# 1. Install dependencies
npm install

# 2. Create your env file
cp .env.example .env

# 3. Create the database tables (makes local.db)
npm run db:push

# 4. Start the dev server
npm run dev
```

Open http://localhost:5173 and log in with the password `testflow`. You can change it in `.env`; see below.

The checklist templates load into the database automatically when the server starts.

## Configuration

Settings live in `.env`:

| Variable            | Default    | What it does                                     |
| ------------------- | ---------- | ------------------------------------------------ |
| `DATABASE_URL`      | `local.db` | Path to the SQLite database file (required)      |
| `TESTFLOW_PASSWORD` | `testflow` | Master password for the login page               |

The password gate is a convenience for local use, not real security, so don't expose the app to the internet. Sessions expire after 30 minutes idle or 9 hours total. Changing the password logs everyone out.

## Checklist templates

Templates are JSON files in [src/lib/data/templates/](src/lib/data/templates/), one per test category (`web`, `api`, `internal`, `external`, `desktop`):

```json
{
	"category": "web",
	"name": "Web Application",
	"version": 1,
	"description": "Optional",
	"sections": [
		{
			"name": "Recon",
			"tasks": [{ "name": "Task title", "description": "Optional details" }]
		}
	]
}
```

To change a template, edit the file and **bump `version`**. On the next server start the database copy updates. Tests you've already created keep the checklist they started with. To add a category, add a new JSON file with a unique `category`.

## Database

```sh
npm run db:push      # Apply schema.ts to the database
npm run db:studio    # Browse the data in Drizzle Studio
npm run db:generate  # Generate SQL migration files from schema changes
npm run db:migrate   # Run generated migrations
```

The schema is in [src/lib/server/db/schema.ts](src/lib/server/db/schema.ts). After changing it, run `npm run db:push` again. To start fresh, stop the server and delete `local.db`, `local.db-shm` and `local.db-wal`, then run `db:push`.

## Other scripts

```sh
npm run check     # Type-check the project
npm run build     # Production build
npm run preview   # Serve the production build locally
```

## Project layout

```
src/
  hooks.server.ts         Login check on every request
  lib/
    components/           Shared UI components
    data/templates/       Checklist template JSON files
    server/
      auth.ts             Password + session cookie handling
      db/                 Drizzle schema and connection
      templates.ts        Template sync and creating tests
  routes/
    login/                Login page
    clients/[id]/         A client and its tests
    tests/[id]/           A test's checklist
    templates/            Browse the templates
```

## License

See [LICENSE](LICENSE).
