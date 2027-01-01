# Status and history

Where Mira stands on 1 January 2027. Update this page when something on it is done.

## History

| When             | What happened                                                                                                                                              |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2025             | First version, as a final-year project for two people. React site, Supabase, and an AI on its own server: DistilRoBERTa for emotions and LLaMA for replies |
| 2026             | The free domain ran out and the AI server was switched off, so Mira stopped working                                                                        |
| 27 December 2026 | Mira is back: access to data closed down, and a new chat on Cloudflare Workers AI                                                                          |
| 29 December 2026 | Version 2.0: new site, server functions, database, design, Bahasa Melayu, guest chat, journal, mood calendar and admin tools                               |
| 30 December 2026 | Emails through Gmail                                                                                                                                       |
| 1 January 2027   | An email address for questions, and the scheduled jobs are switched on                                                                                     |

### What changed from the first version

|                  | First version                    | Version 2.0                                                 |
| ---------------- | -------------------------------- | ----------------------------------------------------------- |
| For              | University students              | Anyone aged 18 or older                                     |
| Without account  | No chat                          | Guest chat that isn't saved                                 |
| Languages        | English                          | English and Bahasa Melayu                                   |
| AI               | Two models on Mira's own server  | One hosted model                                            |
| Danger           | No check                         | A word list, then the AI, then a fixed reply with helplines |
| Admins and chats | Admins could read them           | Admins can't open them                                      |
| Access to data   | Partly straight from the browser | Through server functions                                    |
| Admin sign-in    | Password                         | Password and a code from the phone                          |
| Code             | JavaScript                       | TypeScript, with 274 automatic tests                        |

## Still open

| What                                                                                     | Why it matters                                                     |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Last step of [Going live](going-live.md): remove the first version's functions and rules | Less to look after, and one way in to the data                     |
| Update Postgres in Supabase, after a full copy                                           | Security updates are waiting                                       |
| A fluent speaker checks the Malay texts, mainly the words that suggest danger            | A missed message matters most there                                |
| A legal check of the privacy notice, terms and [privacy risks](privacy-risks.md)         | They are drafts                                                    |
| Keys for the robot check (Cloudflare Turnstile)                                          | Without them, only the limits slow robots down                     |
| Resources for the Support page                                                           | The ones from the first version were lost, and the page needs some |
| See the daily job and the festival calendar work on the live site                        | They run for the first time on 2 January 2027                      |

## Known differences

Found while writing this documentation, by comparing the code with what Mira tells people. They need a decision or a fix.

| What                                                                                                                                              | Where                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| **Delete all chats also deletes every mood**, also those the person chose. The question before it says that moods stay                            | `delete_all_chats` in the database, `your-data.tsx` in the site |
| The download leaves out a few small things: the picture, the emotion the AI named for each reply, the topics of feedback and daily message counts | `everything.ts`                                                 |
| Users are asked to agree to a changed privacy notice by the site only. The server doesn't check it before it answers a chat. For guests it does   | `access.tsx`, `talk`                                            |

## Known limits

- Until the last step of [Going live](going-live.md) is done, the first version's functions and database rules are still in place beside the new ones. The new site doesn't use them. Only after that step is the server the one way in to every table, for admins too.
- About 600 AI replies a day for everyone together. Only the guests' share is enforced, so users could use up the rest.
- Emails may land in spam until Mira has its own domain.
- Nobody is told when a part of Mira goes down. Someone has to look at the Health page.
- No automatic backup of chats and accounts.
- The AI can be wrong, and its replies have no planned quality test. See [What isn't tested](testing.md#what-isnt-tested).
- Age is the person's own statement.

## Ideas for later

These aren't planned or promised.

- A set of example conversations in both languages, to score the AI's replies before changing the model or its instructions
- A test with real users, and one with a screen reader
- A message to the maintainer when Health sees a part go down
- An automatic, encrypted backup
- A domain of its own, for emails that arrive
