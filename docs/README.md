# Mira documentation

Everything about what Mira is for, how it works and how to run it. It describes version 2.0, the rebuild that went live on 29 December 2026, as it stood on 2 January 2027.

There are four documents. Each is also a PDF, with a cover, contents, numbered chapters and its diagrams drawn.

| Document                                            | PDF                                          | What is in it                                                                                                                                  |
| --------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| [Project Requirements](project-requirements.md)     | [PDF](<pdf/Mira Project Requirements.pdf>)   | The problem, goals and scope, use cases, functional and non-functional requirements, business rules, project history and status, glossary      |
| [System Design](system-design.md)                   | [PDF](<pdf/Mira System Design.pdf>)          | Architecture, the site, the server, main flows, database design, every server function, security and privacy, and the reasons behind decisions |
| [Testing and Operations](testing-and-operations.md) | [PDF](<pdf/Mira Testing and Operations.pdf>) | Test plan and results, releases, settings, monitoring, backups, common faults, email setup and the data breach response plan                   |
| [User Manual](user-manual.md)                       | [PDF](<pdf/Mira User Manual.pdf>)            | How to use Mira, for guests, users, admins and super admins                                                                                    |

How Mira should look is in the [design rules](../DESIGN.md).

## Keeping it right

- The code is the truth. If a document and the code disagree, fix the document in the same pull request as the code.
- Each fact has one home, and other places link to it. Limits are in [Business rules](project-requirements.md#business-rules), tables in [Database Design](system-design.md#database-design), actions in [Server API Reference](system-design.md#server-api-reference).
- Requirement numbers never change and are never used again. Mark a requirement that is dropped as withdrawn.
- Most diagrams are written in [Mermaid](https://mermaid.js.org), which GitHub draws. Change the text, not a picture. The line `accTitle` is the caption in the PDF. The two in [`diagrams`](diagrams) are SVG files.
- Run `npm run docs` after changing a document, so its PDF says the same. Chapter, figure and page numbers are added by itself.
