# Mira

Mira is a chatbot for anyone who wants to talk something through without being judged. It listens, points to real people who can help, and keeps a private mood calendar and journal. It speaks English and Bahasa Melayu.

Mira is not a counsellor and can't replace one. In an emergency in Malaysia, call 999.

Mira began as a final-year project by Imran, who built the site and the server, and Zahin Adri, who built the first AI models. Those models are kept in [archive/ai-model](archive/ai-model).

## What it does

- **Guests** can chat without an account, up to a daily limit. Nothing they write is saved.
- **Users** get saved chats, a mood calendar, a journal, saved replies, a support card and reminders.
- **Admins** look after feedback, resources and helplines, and see counts without names. They can't open chats, moods or journals. Each admin needs a password and a code from their phone.
- **Super admins** also invite admins, change the settings and see the security page.

When a message suggests someone may be in danger, Mira answers with 999 and helplines at once, without asking the AI.

## How it is built

| Part   | Made with                                               |
| ------ | ------------------------------------------------------- |
| Site   | React, TypeScript and Vite, hosted on Vercel            |
| Server | Supabase: Postgres, sign-in, storage and Edge Functions |
| AI     | Gemma 4 on Cloudflare Workers AI                        |

```
src/                     The site, in Feature-Sliced Design
  app/                   Start, routes, layouts and access
  pages/                 One folder for each page. Most code lives here
  features/              Parts that several pages use, such as chat messages and Pip
  shared/                Buttons, forms, theme, languages and the connection to the server
supabase/
  migrations/            Every change to the database, in order
  functions/             The server. Each folder is one function
  functions/_shared/contract/   Types, limits and error codes that the site and the server share
tests/                   unit, server and browser
docs/                    Requirements, system design, testing and operations, and the user manual
```

Read [DESIGN.md](DESIGN.md) before changing how something looks. Everything else, from the requirements to the guides for users and admins, is in the [documentation](docs/README.md).

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer and [Docker](https://www.docker.com/products/docker-desktop/).

```bash
npm install
npm run supabase        # starts a local database, sign-in and mailbox
cp .env.example .env.local
```

Put the publishable key that the last command printed into `.env.local`, and set `VITE_SUPABASE_URL=http://127.0.0.1:54330`. Then use two terminals:

```bash
npm run server          # the server functions, with a stand-in for the AI
npm run dev             # the site, at http://localhost:5173
```

Emails, such as the one that confirms a new account, arrive in the local mailbox at http://localhost:54324.

## Check a change

```bash
npm run check           # types, code style, structure and unit tests
npm run check:functions # the same for the server
npm run test:server     # the server against the local database
npm run test:browser    # every flow and every page in a real browser
```

GitHub runs all of these on every pull request, and looks for unsafe packages every Monday.

## Common changes

- **A word on a page:** edit the `en` and `ms` texts at the top of that page's file. A text missing in one language stops the build.
- **A colour or a size:** edit `src/shared/theme/tokens.css`, by day and by night.
- **The privacy notice or the terms:** edit the files in `src/features/legal/content`, run `npm run legal` for the PDFs, and change `LEGAL_VERSION` so that people are asked to agree again.
- **The database:** add a file with `npx supabase migration new <name>`. Never edit an old one.

To put a new version online, follow [Releasing Mira](docs/testing-and-operations.md#releasing-mira).
