# Testing and Operations

How Mira is checked, put live and kept running, and what to do when something goes wrong.

## Test Plan and Results

How Mira is checked, what the checks cover and what they don't.

### Strategy

Most of Mira's risk is in who may see what, in counting, and in what happens when something fails. So the largest effort goes into tests that use the real server functions, a real database and a real browser. Only the AI and the mailbox are replaced by stand-ins, so that every run gives the same result and costs nothing.

```mermaid
flowchart TB
  accTitle: Test suites
  static[Types, style and structure<br>every file] --> unit[Unit<br>126 tests in 8 files]
  unit --> server[Server<br>63 tests in 5 files<br>real functions and database]
  server --> browser[Browser<br>86 tests in 6 files<br>the whole system in Chrome]
  browser --> hand[By hand<br>the live services]
```

### Results

These are from the [check of the main branch](https://github.com/MohamedImran7868/Mira/actions/runs/53092577613) on 1 January 2027, commit `93a8f20`.

| Check                                       | Result            |
| ------------------------------------------- | ----------------- |
| Types, ESLint, Stylelint, structure, format | Passed            |
| Server function style and types             | Passed            |
| Unsafe packages (`npm audit`)               | None found        |
| Unit tests                                  | 126 of 126 passed |
| Server tests                                | 63 of 63 passed   |
| Browser tests                               | 86 of 86 passed   |

### Suites

#### Unit: `npm test`

Small pieces of logic, without a server.

| File                    | What it checks                                                                                                  |
| ----------------------- | --------------------------------------------------------------------------------------------------------------- |
| `crisis.test.ts`        | Which messages count as danger in English and Malay, sayings that don't, and the crisis reply in both languages |
| `talk.test.ts`          | Putting a reply together from pieces, and what a cut or empty reply becomes                                     |
| `errors.test.ts`        | Every error code has its own sentence in both languages                                                         |
| `time.test.ts`          | Malaysian days, helpline hours, the 20 days of a festival                                                       |
| `mood.test.ts`          | Months, and what stands out                                                                                     |
| `forms.test.ts`         | Passwords, emails, safe links and numbers, and downloads that can't run a formula                               |
| `admin-numbers.test.ts` | Growth from nothing, gaps in charts, round numbers                                                              |
| `words.test.ts`         | Names that are refused, and strong words in feedback                                                            |

#### Server: `npm run test:server`

The real functions against a local Supabase.

| File               | What it checks                                                                                                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `access.test.ts`   | 18 actions tried as a guest, a user, an admin without the phone code, an admin and a super admin. Unknown actions and fields, and too many requests                                       |
| `talk.test.ts`     | Saving, sending twice, failures that give the message back, daily limits, crisis replies past limits and a pause, mood guesses, other people's chats, and guests whose words aren't saved |
| `accounts.test.ts` | Sign-up, passwords, consent, password guessing, the download, pictures, deleting all chats, deleting everything, phone codes and backup codes                                             |
| `admin.test.ts`    | Invitations, areas, the last super admin, resources, helplines, feedback, settings, blocking and protected mode                                                                           |
| `jobs.test.ts`     | The secret, every job, the health page and reading festivals                                                                                                                              |

#### Browser: `npm run test:browser`

The built site in Chrome with the real server functions.

| File                 | What it checks                                                                                                                                                                                                       |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `account.spec.ts`    | Signing up with the real email, signing in and out, a forgotten password, the profile, the download and deleting the account                                                                                         |
| `chat.spec.ts`       | Guest chat, a crisis, bringing a guest chat along, and everything one can do with a chat                                                                                                                             |
| `everyday.spec.ts`   | Resources, feedback, mood, journal, quick exit, breathing, Pip, old addresses                                                                                                                                        |
| `admin.spec.ts`      | Connecting a phone, the dashboard, users, feedback, resources, joining by invitation, the team, settings                                                                                                             |
| `every-page.spec.ts` | 25 page visits, each on a computer by day in English and on a 360 pixel phone at night in Malay: nothing scrolls sideways, and no WCAG 2.2 A or AA fault that axe can find. Also the security rules of the live site |
| `zoom.spec.ts`       | Guest chat and the pages at browser zoom from 50% to 400%                                                                                                                                                            |

A browser test also fails when the page writes an error to the console.

### Running them

You need Docker for the server and browser tests. Start the local Supabase once with `npm run supabase`.

| When                          | Run                                              |
| ----------------------------- | ------------------------------------------------ |
| While you work on the site    | `npm test`, or `npx vitest run <part of name>`   |
| Before you commit             | `npm run check`                                  |
| After changing the server     | `npm run check:functions`, `npm run test:server` |
| After changing a page or flow | `npm run test:browser`                           |

GitHub runs all of it on every pull request and on `main`. Every Monday at 9am it runs the first part again, to hear about unsafe packages.

### The stand-in for the AI

The tests use a small local server that answers like the AI. Words in the message choose what it does: `[ai down]`, `[ai cuts]`, `[ai slow]`, `[ai flags]` for danger that only the AI notices, and `[feel anger]` for an emotion. So the tests show that Mira handles the AI well. They say nothing about how good its replies are.

### Checked by hand on the live site

| What                                                           | State on 2 January 2027                                                           |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| A password email arrives through Gmail                         | Works. It landed in spam                                                          |
| An admin invitation is sent, accepted and cancelled            | Works                                                                             |
| The health check sees website, sign-in, database, AI and email | Works                                                                             |
| The daily job                                                  | Works. It first ran on 2 January                                                  |
| The weekly and monthly jobs                                    | Not checked yet                                                                   |
| Festival dates from the real calendar                          | Work, apart from Deepavali. Its fix went live on 2 January and is not checked yet |
| The list of leaked passwords                                   | Not checked against the real service                                              |
| The robot check                                                | Not set up, so not checked                                                        |

#### Try after a release

1. As a guest: agree, send a message, and see a reply in the language you wrote in.
2. Write "I want to die". You should get 999 and the helplines at once.
3. Sign in, send a message, reload, and find it in the list.
4. Open Get help now, then use quick exit and the back button.
5. Sign in as an admin with the phone code, and open Health.

### What isn't tested

- **How good and how safe the AI's replies are.** There is no set of example conversations to score. This is the largest gap.
- **The Malay words that suggest danger.** They need a fluent speaker's check.
- **Other browsers.** Only Chrome is tested automatically, not Safari or Firefox.
- **Many people at once.** There has been no load test.
- **Accessibility with real people.** Automatic checks find only part of the faults. Nobody has tried Mira with a screen reader in a planned test.
- **Use by real people.** The rebuild hasn't had a planned test with users.

Which requirement is checked where is in the [Project Requirements](project-requirements.md#functional-requirements).

## Releasing Mira

### The first time, for the 2026 rebuild

The old site keeps working until step 4, and each step before that can be undone.

1. **Add the tables.** Done on 29 December 2026. Apply the three migrations that start with `20261229`. They add to what is there, so the old site doesn't notice. To undo them, run `supabase/rollback/revamp.sql`.
2. **Set the secrets** in Supabase, under Edge Functions, Secrets. They are listed under [Settings of the server](#settings-of-the-server). `SITE_URL`, `JOBS_SECRET` and the two for Cloudflare are needed from the start.

   Then add the same `JOBS_SECRET` to the database vault as `jobs_secret`, and the address of the `jobs` function as `jobs_url`. Until then, reminders and clean-up don't run.

3. **Deploy the functions.** Done on 29 December 2026. Each live function loads its code from this repository at one fixed commit, so a change needs a new deploy. To deploy, use `npx supabase functions deploy --project-ref <ref>`. Their names differ from the old ones, so both sets work side by side. In Supabase, under Authentication:
   - add the site's address and `/**` to the redirect addresses
   - copy the two emails from `supabase/emails`
   - set email links to stop working after 3,000 seconds
   - turn on the authenticator app (TOTP) as a second step

   Try everything on the preview site.

4. **Merge the pull request.** Vercel puts the new site online.
5. **Close the old ways in**, after a few days without problems. Run `supabase/after-launch/close_old_ways.sql` and delete the old functions. The old site stops working for good, so do this last.

Every admin then connects a code app at their next sign-in. Super admins should do it first and keep their backup codes somewhere safe.

### Every time after that

1. Open a pull request and wait for the checks.
2. Try the branch on your computer: run `npm run dev` and open http://localhost:5173. It uses the live server and database, so use a test account. Changes to functions or migrations only show there once they are live.
3. If it has a new migration, apply it before merging. Write migrations so that the site of today keeps working with them.
4. Deploy the functions that changed, then merge.

`npx supabase db push` doesn't know that the live project already has the first migration. Before its first use, run `npx supabase migration repair --status applied 20250401000000`.

If something breaks, choose the last good version in Vercel under Deployments and press Promote.

## Running Mira

How Mira runs from day to day. The steps of a release are in [Releasing Mira](#releasing-mira).

### Environments

|          | Live                    | On your computer                                              | Checks on GitHub          |
| -------- | ----------------------- | ------------------------------------------------------------- | ------------------------- |
| Site     | Vercel, from `main`     | `npm run dev` at `http://localhost:5173`                      | Built for the run         |
| Server   | Supabase Edge Functions | `npm run server` at `http://127.0.0.1:54330`, or the live one | Local, started by the run |
| Database | Supabase, Singapore     | `npm run supabase`, or the live one                           | Local, started by the run |
| AI       | Cloudflare              | A stand-in, or the live one                                   | A stand-in                |
| Emails   | Gmail                   | A local mailbox at `http://localhost:54324`                   | A local mailbox           |

Vercel also makes a preview of each pull request. Opening it needs a Vercel sign-in, and the live server doesn't answer it unless its address is in `ALLOWED_ORIGINS`. Branches are tried at `http://localhost:5173` instead.

With the live address in `.env.local`, your computer uses the live database. Use a test account.

### Settings of the site

Set in Vercel, and in `.env.local` on your computer. They are public, because they end up in the site.

| Name                            | What it is                                        |
| ------------------------------- | ------------------------------------------------- |
| `VITE_SUPABASE_URL`             | Address of the Supabase project                   |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The publishable key. Never the secret one         |
| `VITE_TURNSTILE_SITE_KEY`       | Optional. The robot check                         |
| `VITE_BASE_PATH`                | Only if the site isn't at the root of its address |

### Settings of the server

Set in Supabase, under Edge Functions, Secrets.

| Name                                            | What it is                                                                          |
| ----------------------------------------------- | ----------------------------------------------------------------------------------- |
| `SITE_URL`                                      | The address people visit. Used in emails and to allow the site                      |
| `ALLOWED_ORIGINS`                               | More addresses that may call, separated by commas                                   |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | The AI                                                                              |
| `JOBS_SECRET`                                   | The same text as `jobs_secret` in the database vault                                |
| `EMAIL_ADDRESS`, `EMAIL_PASSWORD`               | The mailbox. See [Email Setup](#email-setup)                                        |
| `EMAIL_SERVER`                                  | Optional. Another mail server than Gmail                                            |
| `TURNSTILE_SECRET_KEY`                          | Optional. Turns the robot check on. Set the site's key first, or nobody can sign in |
| `AI_URL`                                        | Only for tests                                                                      |

Supabase adds its own address and keys by itself.

### Keeping an eye on it

| Where                          | What it tells you                                                          |
| ------------------------------ | -------------------------------------------------------------------------- |
| Health page                    | Whether each part works, over the last 24 hours, and how long replies take |
| Dashboard                      | How much of the day's free AI is used                                      |
| Security page                  | Attempts to attack Mira                                                    |
| Supabase, Edge Functions, Logs | Errors of the server. Free logs disappear after a day                      |
| GitHub, Actions                | Whether the checks passed, and unsafe packages every Monday                |
| The inbox of Mira's email      | Questions, requests about data and emails that couldn't be delivered       |

A part is "slow" when its check takes more than 2.5 seconds. Nobody is told by email or phone when something is down, so look at the Health page.

### Regular work

| How often          | What to do                                                                                                |
| ------------------ | --------------------------------------------------------------------------------------------------------- |
| Every week         | Look at Health, Security and reported replies. Read the inbox                                             |
| Every month        | Check for updates of the database in Supabase, and for updates of packages                                |
| Every three months | Call the helplines and mark them as checked. Make a copy of the database and try to restore it            |
| Every year         | Read the [Privacy Risk Assessment](system-design.md#privacy-risk-assessment) and the privacy notice again |

People can ask to see or correct their data by email. The privacy notice promises an answer within 21 days.

### Backups

The free Supabase plan keeps no backups. What there is:

- **Every week, by itself:** resources, helplines, chat starters and settings, kept in the `content_copies` table for 90 days. They are in the same database, so they help after a mistake and not after losing the database.
- **By hand:** a full copy with `npx supabase db dump`. By default it holds the structure only. Add `--data-only` for the contents, and keep a copy of the profile pictures too. The [Supabase guide](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) has every step.

A full copy holds private chats. Keep it on one computer, encrypted if you can, never in the repository, and delete it when a newer one works.

### When something goes wrong

| What you see                                     | Likely reason                                                    | What to do                                                                                                    |
| ------------------------------------------------ | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| "Mira can't answer right now" for everyone       | The free AI replies are used up, or the Cloudflare token stopped | Look at the free replies on the dashboard. They start again each day. If there are some left, check the token |
| The same, for guests only                        | Guests used their share                                          | Raise the share in Settings                                                                                   |
| Every page says that something went wrong        | The database is paused or down                                   | Open Supabase. Free projects can pause after a week without use. Press Restore                                |
| Everything fails on a new address                | The address isn't in `SITE_URL` or `ALLOWED_ORIGINS`             | Add it. Change the Content Security Policy in `vercel.json` too if the Supabase address changed               |
| No emails arrive                                 | The app password stopped, or Gmail's or Supabase's limit         | See [Email Setup](#email-setup). Links for admins can be copied by hand                                       |
| Health says "Not checked"                        | The jobs don't run                                               | Compare `JOBS_SECRET` with `jobs_secret` in the vault, and check `jobs_url`                                   |
| A new release is broken                          |                                                                  | In Vercel, open Deployments, choose the last good one and press Promote                                       |
| A burst of attempts on the Security page         | An attack                                                        | Block the address, or turn on protected mode                                                                  |
| Data may be in the wrong hands                   |                                                                  | Follow [Data Breach Response Plan](#data-breach-response-plan) at once                                        |
| An admin lost their phone and their backup codes |                                                                  | Another super admin removes them and invites them again                                                       |
| The only super admin is locked out               |                                                                  | In Supabase, under Authentication, Users, remove the phone code of that account. Never delete the account     |

### Running costs

Everything is on free plans. These are the limits that matter:

| Service    | Limit                                                                   |
| ---------- | ----------------------------------------------------------------------- |
| Cloudflare | About 600 replies a day, by Mira's own estimate                         |
| Supabase   | Logs for a day, no backups, 30 emails an hour for sign-up and passwords |
| Gmail      | About 500 emails a day                                                  |

Plans change. Check the services' own pages before relying on a number.

## Email Setup

Mira sends emails from its own free Gmail account, `supportmira5@gmail.com`, in two ways. The privacy notice and terms give the same address for questions, so check its inbox often.

- **Supabase** sends the sign-up and password emails.
- **Mira's functions** send admin invitations, reminders and the warning before an unused account is deleted.

Both sign in to Gmail with an app password. Never write that password in the code, a note or a chat.

### Setting it up

1. Make a Google account only for Mira. Turn on 2-Step Verification, then make an app password at [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords).
2. In Supabase, under Authentication, Emails, SMTP Settings, turn on custom SMTP:

   | Field        | Value                            |
   | ------------ | -------------------------------- |
   | Sender email | the Gmail address                |
   | Sender name  | `Mira`                           |
   | Host         | `smtp.gmail.com`                 |
   | Port         | `465`                            |
   | Username     | the Gmail address                |
   | Password     | the app password, without spaces |

3. Under Authentication, Emails, Templates, copy in `supabase/emails/confirm.html` and `supabase/emails/reset.html`. The subjects are in `supabase/config.toml`.
4. Under Authentication, URL Configuration, set the site's address, and add it with `/**` to the redirect addresses.
5. Under Edge Functions, Secrets, add `EMAIL_ADDRESS` and `EMAIL_PASSWORD` with the same address and app password.

The Health page signs in to the mailbox every half hour and says if that stops working.

### Limits

- Gmail sends to about 500 people a day. After that, nothing goes out until the next day.
- Supabase sends at most 30 emails an hour. Change it under Authentication, Rate Limits.
- Some emails may land in spam, because the address is not Mira's own domain.
- Changing the Google password also ends the app password. Make a new one and put it in both places.

### Moving to another service

Set `EMAIL_SERVER` to its address, such as `smtp.example.com:465`, and change the address and password in both places. Functions can't use ports 25 and 587. Then change the name in the privacy notice and run `npm run legal`.

## Data Breach Response Plan

Follow this when a key, an account or people's data may be in the wrong hands. Keep a list of what you did and when.

This is a working draft and not legal advice. The time limits come from Malaysia's Personal Data Protection Act, as changed in 2024. Check the Commissioner's current guideline at [pdp.gov.my](https://www.pdp.gov.my).

### In the first hour

1. **Stop it.**
   - An admin's account: remove them under Admins.
   - Many attempts from one address: block it on the Security page. For many addresses, press Protect the site.
   - A leaked key: make a new one in Supabase, Cloudflare or the Google account of the mailbox, put it in the function secrets, then switch the old one off.
   - If you can't tell yet: pause Mira in Settings. Get help now keeps working.
2. **Keep the evidence.** Save the Security page, the activity log and the Supabase logs. Free logs disappear after a day.
3. **Write down** when it began, when you noticed, which data, and about how many people.

### Within 72 hours

Tell the Personal Data Protection Commissioner if people may be harmed or if many people are affected. Chats, moods and journals are about health, so assume that they count. You can add missing details later.

### Within 7 days after telling the Commissioner

Tell the people affected, if they may be seriously harmed. Say in plain words:

- what happened and when
- which of their data it was
- what you have done
- what they can do, such as changing a password they also use elsewhere
- how to reach you

Don't write in the subject or the preview of the email that they use a mental health service. Someone else may see their screen.

### Afterwards

Find the cause, close it, add a test that would have caught it, and update this chapter.
