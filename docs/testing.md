# Test Plan and Results

How Mira is checked, what the checks cover and what they don't.

## Strategy

Most of Mira's risk is in who may see what, in counting, and in what happens when something fails. So the largest effort goes into tests that use the real server functions, a real database and a real browser. Only the AI and the mailbox are replaced by stand-ins, so that every run gives the same result and costs nothing.

```mermaid
flowchart TB
  accTitle: Test suites
  static[Types, style and structure<br>every file] --> unit[Unit<br>126 tests in 8 files]
  unit --> server[Server<br>63 tests in 5 files<br>real functions and database]
  server --> browser[Browser<br>86 tests in 6 files<br>the whole system in Chrome]
  browser --> hand[By hand<br>the live services]
```

## Results

These are from the [check of the main branch](https://github.com/MohamedImran7868/Mira/actions/runs/53092577613) on 1 January 2027, commit `93a8f20`.

| Check                                       | Result            |
| ------------------------------------------- | ----------------- |
| Types, ESLint, Stylelint, structure, format | Passed            |
| Server function style and types             | Passed            |
| Unsafe packages (`npm audit`)               | None found        |
| Unit tests                                  | 126 of 126 passed |
| Server tests                                | 63 of 63 passed   |
| Browser tests                               | 86 of 86 passed   |

## Suites

### Unit: `npm test`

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

### Server: `npm run test:server`

The real functions against a local Supabase.

| File               | What it checks                                                                                                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `access.test.ts`   | 18 actions tried as a guest, a user, an admin without the phone code, an admin and a super admin. Unknown actions and fields, and too many requests                                       |
| `talk.test.ts`     | Saving, sending twice, failures that give the message back, daily limits, crisis replies past limits and a pause, mood guesses, other people's chats, and guests whose words aren't saved |
| `accounts.test.ts` | Sign-up, passwords, consent, password guessing, the download, pictures, deleting all chats, deleting everything, phone codes and backup codes                                             |
| `admin.test.ts`    | Invitations, areas, the last super admin, resources, helplines, feedback, settings, blocking and protected mode                                                                           |
| `jobs.test.ts`     | The secret, every job, the health page and reading festivals                                                                                                                              |

### Browser: `npm run test:browser`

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

## Running them

You need Docker for the server and browser tests. Start the local Supabase once with `npm run supabase`.

| When                          | Run                                              |
| ----------------------------- | ------------------------------------------------ |
| While you work on the site    | `npm test`, or `npx vitest run <part of name>`   |
| Before you commit             | `npm run check`                                  |
| After changing the server     | `npm run check:functions`, `npm run test:server` |
| After changing a page or flow | `npm run test:browser`                           |

GitHub runs all of it on every pull request and on `main`. Every Monday at 9am it runs the first part again, to hear about unsafe packages.

## The stand-in for the AI

The tests use a small local server that answers like the AI. Words in the message choose what it does: `[ai down]`, `[ai cuts]`, `[ai slow]`, `[ai flags]` for danger that only the AI notices, and `[feel anger]` for an emotion. So the tests show that Mira handles the AI well. They say nothing about how good its replies are.

## Checked by hand on the live site

| What                                                           | State on 1 January 2027                          |
| -------------------------------------------------------------- | ------------------------------------------------ |
| A password email arrives through Gmail                         | Works. It landed in spam                         |
| An admin invitation is sent, accepted and cancelled            | Works                                            |
| The health check sees website, sign-in, database, AI and email | Works                                            |
| The daily, weekly and monthly jobs on the live site            | Not run yet. The first daily run is on 2 January |
| Festival dates from the real calendar                          | Not checked yet                                  |
| The list of leaked passwords                                   | Not checked against the real service             |
| The robot check                                                | Not set up, so not checked                       |

### Try after a release

1. As a guest: agree, send a message, and see a reply in the language you wrote in.
2. Write "I want to die". You should get 999 and the helplines at once.
3. Sign in, send a message, reload, and find it in the list.
4. Open Get help now, then use quick exit and the back button.
5. Sign in as an admin with the phone code, and open Health.

## What isn't tested

- **How good and how safe the AI's replies are.** There is no set of example conversations to score. This is the largest gap.
- **The Malay words that suggest danger.** They need a fluent speaker's check.
- **Other browsers.** Only Chrome is tested automatically, not Safari or Firefox.
- **Many people at once.** There has been no load test.
- **Accessibility with real people.** Automatic checks find only part of the faults. Nobody has tried Mira with a screen reader in a planned test.
- **Use by real people.** The rebuild hasn't had a planned test with users.

Which requirement is checked where is in [Software Requirements Specification](requirements.md#functional-requirements).
