# Mira documentation

Everything about how Mira works, why it works that way, and how to run it. It describes version 2.0, the rebuild that went live on 29 December 2026, as the code stood on 1 January 2027.

## Where to start

| You are                       | Read                                                                                                                                                            |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| New to the project            | [Project Overview](overview.md), then [Software Requirements Specification](requirements.md)                                                                    |
| Changing the code             | [System Design](system-design.md), then [Database Design](database.md) or [Server API Reference](api.md)                                                        |
| Changing how something looks  | [Design rules](../DESIGN.md)                                                                                                                                    |
| Putting a version live        | [Release Guide](going-live.md) and [Operations Guide](operations.md)                                                                                            |
| Assessing or marking the work | [Project Overview](overview.md), [Software Requirements Specification](requirements.md), [System Design](system-design.md), [Test Plan and Results](testing.md) |
| Using Mira                    | [User Guide](user-guide.md)                                                                                                                                     |
| Looking after Mira            | [Admin Guide](admin-guide.md)                                                                                                                                   |

## All documents

Each one is also a PDF, with the diagrams drawn, in [`pdf`](pdf).

| Document                                               | PDF                                                       | What is in it                                                                         |
| ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| [Project Overview](overview.md)                        | [PDF](<pdf/Mira Project Overview.pdf>)                    | The problem, goals, scope, people involved, constraints and glossary                  |
| [Software Requirements Specification](requirements.md) | [PDF](<pdf/Mira Software Requirements Specification.pdf>) | Use cases, functional and non-functional requirements, business rules, traceability   |
| [System Design](system-design.md)                      | [PDF](<pdf/Mira System Design.pdf>)                       | Architecture, the site, the server, main flows, interface design and design decisions |
| [Database Design](database.md)                         | [PDF](<pdf/Mira Database Design.pdf>)                     | Tables, relationships, database functions, scheduled jobs and how long data is kept   |
| [Server API Reference](api.md)                         | [PDF](<pdf/Mira Server API Reference.pdf>)                | Every server function and action, who may call it, limits and error codes             |
| [Security and Privacy](security.md)                    | [PDF](<pdf/Mira Security and Privacy.pdf>)                | Who can do what, threats and controls, personal data                                  |
| [Test Plan and Results](testing.md)                    | [PDF](<pdf/Mira Test Plan and Results.pdf>)               | Test strategy, suites, results, manual checks and what isn't tested                   |
| [Operations Guide](operations.md)                      | [PDF](<pdf/Mira Operations Guide.pdf>)                    | Environments, settings, releases, monitoring, backups and common faults               |
| [User Guide](user-guide.md)                            | [PDF](<pdf/Mira User Guide.pdf>)                          | For guests and people with an account                                                 |
| [Admin Guide](admin-guide.md)                          | [PDF](<pdf/Mira Admin Guide.pdf>)                         | For admins and super admins                                                           |
| [Project Status and History](status.md)                | [PDF](<pdf/Mira Project Status and History.pdf>)          | How Mira got here, what is still open and known limits                                |
| [Release Guide](going-live.md)                         | [PDF](<pdf/Mira Release Guide.pdf>)                       | The steps for a release                                                               |
| [Email Setup Guide](emails.md)                         | [PDF](<pdf/Mira Email Setup Guide.pdf>)                   | The mailbox and how to set it up                                                      |
| [Privacy Risk Assessment](privacy-risks.md)            | [PDF](<pdf/Mira Privacy Risk Assessment.pdf>)             | What could go wrong for the people who use Mira                                       |
| [Data Breach Response Plan](data-leak.md)              | [PDF](<pdf/Mira Data Breach Response Plan.pdf>)           | What to do in the first hour, 72 hours and 7 days                                     |

## Keeping it right

- The code is the truth. If a document and the code disagree, fix the document in the same pull request as the code.
- Each fact has one home. Other documents link to it. Limits are in [Software Requirements Specification](requirements.md#business-rules), table details in [Database Design](database.md), actions in [Server API Reference](api.md).
- Requirement numbers never change and are never used again. Mark a requirement that is dropped as withdrawn.
- Most diagrams are written in [Mermaid](https://mermaid.js.org), which GitHub draws. Change the text, not a picture. The line `accTitle` is the caption in the PDF. The two in [`diagrams`](diagrams) are SVG files.
- Run `npm run docs` after changing a document, so its PDF says the same.
