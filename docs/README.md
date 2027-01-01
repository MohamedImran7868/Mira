# Mira documentation

Everything about how Mira works, why it works that way, and how to run it. It describes version 2.0, the rebuild that went live on 29 December 2026, as the code stood on 1 January 2027.

## Where to start

| You are                       | Read                                                                                                               |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| New to the project            | [Overview](overview.md), then [Requirements](requirements.md)                                                      |
| Changing the code             | [System design](system-design.md), then [Database](database.md) or [Server API](api.md)                            |
| Changing how something looks  | [Design rules](../DESIGN.md)                                                                                       |
| Putting a version live        | [Going live](going-live.md) and [Operations](operations.md)                                                        |
| Assessing or marking the work | [Overview](overview.md), [Requirements](requirements.md), [System design](system-design.md), [Testing](testing.md) |
| Using Mira                    | [User guide](user-guide.md)                                                                                        |
| Looking after Mira            | [Admin guide](admin-guide.md)                                                                                      |

## All documents

Each one is also a PDF, with the diagrams drawn, in [`pdf`](pdf).

| Document                                | What is in it                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------------- |
| [Overview](overview.md)                 | The problem, goals, scope, people involved, constraints and glossary                  |
| [Requirements](requirements.md)         | Use cases, functional and non-functional requirements, business rules, traceability   |
| [System design](system-design.md)       | Architecture, the site, the server, main flows, interface design and design decisions |
| [Database](database.md)                 | Tables, relationships, database functions, scheduled jobs and how long data is kept   |
| [Server API](api.md)                    | Every server function and action, who may call it, limits and error codes             |
| [Security and privacy](security.md)     | Who can do what, threats and controls, personal data                                  |
| [Testing](testing.md)                   | Test strategy, suites, results, manual checks and what isn't tested                   |
| [Operations](operations.md)             | Environments, settings, releases, monitoring, backups and common faults               |
| [User guide](user-guide.md)             | For guests and people with an account                                                 |
| [Admin guide](admin-guide.md)           | For admins and super admins                                                           |
| [Status and history](status.md)         | How Mira got here, what is still open and known limits                                |
| [Going live](going-live.md)             | The steps for a release                                                               |
| [Emails](emails.md)                     | The mailbox and how to set it up                                                      |
| [Privacy risks](privacy-risks.md)       | What could go wrong for the people who use Mira                                       |
| [If data may have leaked](data-leak.md) | What to do in the first hour, 72 hours and 7 days                                     |

## Keeping it right

- The code is the truth. If a document and the code disagree, fix the document in the same pull request as the code.
- Each fact has one home. Other documents link to it. Limits are in [Requirements](requirements.md#business-rules), table details in [Database](database.md), actions in [Server API](api.md).
- Requirement numbers never change and are never used again. Mark a requirement that is dropped as withdrawn.
- Most diagrams are written in [Mermaid](https://mermaid.js.org), which GitHub draws. Change the text, not a picture. The line `accTitle` is the caption in the PDF. The two in [`diagrams`](diagrams) are SVG files.
- Run `npm run docs` after changing a document, so its PDF says the same.
