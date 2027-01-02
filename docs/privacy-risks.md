# Privacy Risk Assessment

A draft assessment of what could go wrong for the people who use Mira, and what is in place. Look at it again when Mira collects something new or changes a service. It needs a check by someone who knows Malaysian data protection law.

Mira holds what people write about their feelings and health. The law calls that sensitive personal data, so harm from a mistake is high even when it is unlikely.

| What could go wrong                       | What is in place                                                                        | What is left                                                                                |
| ----------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| An admin reads someone's chats            | No admin page or function can open them. People choose to report one reply at a time.   | Whoever runs the database can technically reach it. Keep that to as few people as possible. |
| Someone else at the same screen sees Mira | Quick exit, neutral reminder emails, crisis chats named by date                         | A phone that is left open                                                                   |
| An admin's password is stolen             | A code from the phone, slowed sign-in, an activity log, areas for each admin            | Backup codes kept in a bad place                                                            |
| Data is taken from the database           | Tables are closed to browsers, every request is checked on the server, the attack log   | The free plan has no backups and only a day of logs                                         |
| The AI service sees what people write     | No names or emails are sent. Cloudflare says it doesn't train on this content.          | People can type names themselves                                                            |
| The AI answers badly in a crisis          | Danger is caught before the AI by a list of words, and the AI is asked to flag it too   | A list misses things. The Malay part needs a fluent speaker's check.                        |
| Small totals point to one person          | Mood totals stay hidden under 10 people, and anyone can leave them                      |                                                                                             |
| Someone under 18 signs up                 | They must say that they are 18 or older                                                 | Nobody checks. Delete the account when you find out.                                        |
| Data is kept too long                     | Unused accounts go after two years, attack logs after 30 days, guest counts after a day |                                                                                             |
| Data leaves Malaysia                      | The notice names each service, and people agree before the first message                | A check that each service's contract is good enough                                         |

If something does go wrong, follow [Data Breach Response Plan](data-leak.md).
