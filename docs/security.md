# Security and Privacy

What Mira protects, from whom, and how. Two other documents belong to this one: [Privacy Risk Assessment](privacy-risks.md) and [Data Breach Response Plan](data-leak.md).

## What needs protecting

| Data                                               | How private                        | Who can see it in Mira                                                      |
| -------------------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------- |
| Chats, moods, journal, support card, saved replies | Most private. About health         | Only the person                                                             |
| A reported reply                                   | Private. One reply, without a name | Admins with Feedback                                                        |
| Feedback, with a name                              | Personal                           | Admins with Feedback. The latest three are also on their dashboard          |
| Name, email and joining date                       | Personal                           | Admins with Users                                                           |
| Internet address in the attack log                 | Personal                           | Super admins                                                                |
| Totals of moods and crisis replies                 | Could point to someone when small  | Mood totals: all admins. Crisis replies: super admins. Both hidden below 10 |
| Passwords                                          | Secret                             | Nobody. Supabase keeps a scrambled form                                     |
| Keys and secrets                                   | Secret                             | The maintainer, in the settings of each service                             |

The person who runs the database could technically reach what is stored. Keep that to as few people as possible.

## Who can do what

| Action                                                        |     Guest      | User |              Admin              |           Super admin           |
| ------------------------------------------------------------- | :------------: | :--: | :-----------------------------: | :-----------------------------: |
| Get help now, Support, About, privacy                         |      Yes       | Yes  | Support, About and privacy only | Support, About and privacy only |
| Chat                                                          | Yes, not saved | Yes  |               No                |               No                |
| Mood, journal, saved replies, support card                    |       No       | Yes  |               No                |               No                |
| Send feedback                                                 |       No       | Yes  |               No                |               No                |
| Dashboard with totals                                         |       No       |  No  |               Yes               |               Yes               |
| List and delete users                                         |       No       |  No  |           With Users            |               Yes               |
| Read and answer feedback, reported replies                    |       No       |  No  |          With Feedback          |               Yes               |
| Resources, helplines, chat starters                           |       No       |  No  |         With Resources          |               Yes               |
| Health                                                        |       No       |  No  |           With Health           |               Yes               |
| Admins, activity log, security, settings, downloads of totals |       No       |  No  |               No                |               Yes               |
| Open someone else's chat, mood or journal                     |       No       |  No  |               No                |               No                |

`tests/server/access.test.ts` tries an action of almost every function as each kind of person.

## Threats and controls

| Threat                                       | What stops it                                                                                                                                 |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Someone pretends to be another person        | Supabase checks each sign-in. The role is read from the database, never from what the browser says                                            |
| A stolen or guessed password                 | 8 wrong tries in 15 minutes, passwords checked against known leaks, and a phone code for every admin action                                   |
| An admin loses their phone                   | 8 backup codes, each used once and stored scrambled                                                                                           |
| Reaching another person's data               | Each action looks for the thing and its owner together. Someone else's chat looks the same as one that never existed                          |
| Code typed into a form to reach the database | Input is checked and handed over as a value. It never becomes part of a command                                                               |
| A script placed in a page                    | React shows text as text, links from admins are checked, and the browser only runs scripts from Mira and Cloudflare (Content Security Policy) |
| Mira hidden inside another site              | `X-Frame-Options: DENY` and `frame-ancestors 'none'`                                                                                          |
| A harmful file as a picture                  | The server reads the first bytes, takes only WebP up to 1 MB and makes the file name                                                          |
| Too many requests, robots                    | 180 requests a minute, blocked addresses, protected mode, and a robot check once it is set up. Vercel and Supabase stand in front             |
| Using up the free AI                         | Limits for each person, each guest and all guests. Turns are counted in the database, so bursts can't slip past                               |
| Finding out who has an account               | Password reset and resending answer the same either way. Sign-up does say when an email is taken                                              |
| Misuse of an invitation                      | A random link that works once within 24 hours and is stored scrambled                                                                         |
| Someone tricks the AI with instructions      | The rules are sent with every message, the AI has no access to data or tools, and the crisis reply isn't written by it                        |
| A spreadsheet that runs a formula            | Cells in downloads can't start one                                                                                                            |
| A dependency with a known fault              | `npm audit` on each pull request and every Monday                                                                                             |
| An admin misuses their access                | Areas, an activity log that stays, and no way to open private writing                                                                         |
| Someone looks over a shoulder                | Quick exit, neutral reminder emails, and crisis chats listed by date                                                                          |

The attack log is for seeing, not for stopping. Nothing depends on Mira noticing typed code. Chats, journal, moods, support cards and profiles are never looked at for it.

## Secrets

| Secret                                                              | Where it is kept                   |
| ------------------------------------------------------------------- | ---------------------------------- |
| Supabase secret key                                                 | Given to the functions by Supabase |
| Cloudflare token, mailbox password, jobs secret, robot check secret | Supabase function secrets          |
| Jobs secret, for the schedule                                       | The database vault as well         |
| Supabase publishable key                                            | The site. It is meant to be public |

Never put a secret in the code, a document, a pull request or a chat. If one gets out, make a new one and switch the old one off. See [Data Breach Response Plan](data-leak.md).

## Privacy by design

- **Only what is needed.** A name, an email and a password. No phone number, birthday or place.
- **Consent first.** The terms and the privacy notice, in both languages, before an account or a guest chat. Mood guesses are a separate choice and start switched off. When the text changes, people are asked again.
- **Little leaves Mira.** The AI gets the latest messages and the reply style, without the name or email of the account. People may still type names themselves.
- **Totals, not people.** Admins see counts. Mood totals need 10 people, and anyone can leave them.
- **Logs without words.** Names of errors and codes only.
- **An end date.** See [How long data is kept](database.md#how-long-data-is-kept).

## What the PDPA asks for

| The PDPA asks for                | Where it is in Mira                                                                                 |
| -------------------------------- | --------------------------------------------------------------------------------------------------- |
| A notice in Malay and English    | [`legal/content`](../src/features/legal/content), on the site and as PDFs                           |
| Clear consent for sensitive data | Before sign-up and before the first guest message, recorded with version and date                   |
| Data given only to those named   | Supabase, Cloudflare, Vercel and Google are named in the notice, with the transfer outside Malaysia |
| Security                         | This page                                                                                           |
| Kept no longer than needed       | Clean-up every day                                                                                  |
| Correct data                     | People change their own name and picture, and write to the address in the notice for the rest       |
| Access to one's own data         | Download in Profile, and by email within 21 days                                                    |
| Report of a leak                 | [Data Breach Response Plan](data-leak.md): 72 hours for the Commissioner, then 7 days for people    |

This is a reading by the makers of Mira, not legal advice. The notice, the terms and this list still need a check by someone who knows the law.

## Reporting a weakness

Write to supportmira5@gmail.com. Please don't open a public issue, and don't look at other people's data to prove it.
