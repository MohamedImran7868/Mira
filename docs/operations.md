# Operations Guide

How Mira runs from day to day. The steps of a release are in [Release Guide](going-live.md).

## Environments

|          | Live                    | On your computer                                              | Checks on GitHub          |
| -------- | ----------------------- | ------------------------------------------------------------- | ------------------------- |
| Site     | Vercel, from `main`     | `npm run dev` at `http://localhost:5173`                      | Built for the run         |
| Server   | Supabase Edge Functions | `npm run server` at `http://127.0.0.1:54330`, or the live one | Local, started by the run |
| Database | Supabase, Singapore     | `npm run supabase`, or the live one                           | Local, started by the run |
| AI       | Cloudflare              | A stand-in, or the live one                                   | A stand-in                |
| Emails   | Gmail                   | A local mailbox at `http://localhost:54324`                   | A local mailbox           |

Vercel also makes a preview of each pull request. Opening it needs a Vercel sign-in, and the live server doesn't answer it unless its address is in `ALLOWED_ORIGINS`. Branches are tried at `http://localhost:5173` instead.

With the live address in `.env.local`, your computer uses the live database. Use a test account.

## Settings of the site

Set in Vercel, and in `.env.local` on your computer. They are public, because they end up in the site.

| Name                            | What it is                                        |
| ------------------------------- | ------------------------------------------------- |
| `VITE_SUPABASE_URL`             | Address of the Supabase project                   |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The publishable key. Never the secret one         |
| `VITE_TURNSTILE_SITE_KEY`       | Optional. The robot check                         |
| `VITE_BASE_PATH`                | Only if the site isn't at the root of its address |

## Settings of the server

Set in Supabase, under Edge Functions, Secrets.

| Name                                            | What it is                                                                          |
| ----------------------------------------------- | ----------------------------------------------------------------------------------- |
| `SITE_URL`                                      | The address people visit. Used in emails and to allow the site                      |
| `ALLOWED_ORIGINS`                               | More addresses that may call, separated by commas                                   |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | The AI                                                                              |
| `JOBS_SECRET`                                   | The same text as `jobs_secret` in the database vault                                |
| `EMAIL_ADDRESS`, `EMAIL_PASSWORD`               | The mailbox. See [Email Setup Guide](emails.md)                                     |
| `EMAIL_SERVER`                                  | Optional. Another mail server than Gmail                                            |
| `TURNSTILE_SECRET_KEY`                          | Optional. Turns the robot check on. Set the site's key first, or nobody can sign in |
| `AI_URL`                                        | Only for tests                                                                      |

Supabase adds its own address and keys by itself.

## Keeping an eye on it

| Where                          | What it tells you                                                          |
| ------------------------------ | -------------------------------------------------------------------------- |
| Health page                    | Whether each part works, over the last 24 hours, and how long replies take |
| Dashboard                      | How much of the day's free AI is used                                      |
| Security page                  | Attempts to attack Mira                                                    |
| Supabase, Edge Functions, Logs | Errors of the server. Free logs disappear after a day                      |
| GitHub, Actions                | Whether the checks passed, and unsafe packages every Monday                |
| The inbox of Mira's email      | Questions, requests about data and emails that couldn't be delivered       |

A part is "slow" when its check takes more than 2.5 seconds. Nobody is told by email or phone when something is down, so look at the Health page.

## Regular work

| How often          | What to do                                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| Every week         | Look at Health, Security and reported replies. Read the inbox                                  |
| Every month        | Check for updates of the database in Supabase, and for updates of packages                     |
| Every three months | Call the helplines and mark them as checked. Make a copy of the database and try to restore it |
| Every year         | Read the [Privacy Risk Assessment](privacy-risks.md) and the privacy notice again              |

People can ask to see or correct their data by email. The privacy notice promises an answer within 21 days.

## Backups

The free Supabase plan keeps no backups. What there is:

- **Every week, by itself:** resources, helplines, chat starters and settings, kept in the `content_copies` table for 90 days. They are in the same database, so they help after a mistake and not after losing the database.
- **By hand:** a full copy with `npx supabase db dump`. By default it holds the structure only. Add `--data-only` for the contents, and keep a copy of the profile pictures too. The [Supabase guide](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) has every step.

A full copy holds private chats. Keep it on one computer, encrypted if you can, never in the repository, and delete it when a newer one works.

## When something goes wrong

| What you see                                     | Likely reason                                                    | What to do                                                                                                    |
| ------------------------------------------------ | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| "Mira can't answer right now" for everyone       | The free AI replies are used up, or the Cloudflare token stopped | Look at the free replies on the dashboard. They start again each day. If there are some left, check the token |
| The same, for guests only                        | Guests used their share                                          | Raise the share in Settings                                                                                   |
| Every page says that something went wrong        | The database is paused or down                                   | Open Supabase. Free projects can pause after a week without use. Press Restore                                |
| Everything fails on a new address                | The address isn't in `SITE_URL` or `ALLOWED_ORIGINS`             | Add it. Change the Content Security Policy in `vercel.json` too if the Supabase address changed               |
| No emails arrive                                 | The app password stopped, or Gmail's or Supabase's limit         | See [Email Setup Guide](emails.md). Links for admins can be copied by hand                                    |
| Health says "Not checked"                        | The jobs don't run                                               | Compare `JOBS_SECRET` with `jobs_secret` in the vault, and check `jobs_url`                                   |
| A new release is broken                          |                                                                  | In Vercel, open Deployments, choose the last good one and press Promote                                       |
| A burst of attempts on the Security page         | An attack                                                        | Block the address, or turn on protected mode                                                                  |
| Data may be in the wrong hands                   |                                                                  | Follow [Data Breach Response Plan](data-leak.md) at once                                                      |
| An admin lost their phone and their backup codes |                                                                  | Another super admin removes them and invites them again                                                       |
| The only super admin is locked out               |                                                                  | In Supabase, under Authentication, Users, remove the phone code of that account. Never delete the account     |

## Running costs

Everything is on free plans. These are the limits that matter:

| Service    | Limit                                                                   |
| ---------- | ----------------------------------------------------------------------- |
| Cloudflare | About 600 replies a day, by Mira's own estimate                         |
| Supabase   | Logs for a day, no backups, 30 emails an hour for sign-up and passwords |
| Gmail      | About 500 emails a day                                                  |

Plans change. Check the services' own pages before relying on a number.
