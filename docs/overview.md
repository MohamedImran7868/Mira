# Project Overview

## What Mira is

Mira is a web chatbot for anyone aged 18 or older who wants to talk something through without being judged. It listens and answers in English or Bahasa Melayu, points to real people who can help, and keeps a private mood calendar and journal.

Mira is not a counsellor, and never calls itself one. In an emergency in Malaysia, people should call 999.

The live site is [mira-eta-seven.vercel.app](https://mira-eta-seven.vercel.app).

## The problem

Talking about a hard feeling is often the first step, and it is the one people put off. They may fear being judged, not know who to ask, or need someone at 2am when nobody is awake. Mira is built for that moment: it answers at once, watches for signs of danger, knows Malaysian helplines and keeps the conversation private.

Mira began as a final-year project for university students. It is now open to any adult, so the rest of the documentation says "people" or "users". The database still uses the word `student` for a user account.

## Goals

| Number | Goal                                                                                                   |
| ------ | ------------------------------------------------------------------------------------------------------ |
| G1     | Let people talk about how they feel at any hour, in English or Bahasa Melayu, without being judged     |
| G2     | Get someone in danger to real help at once, whatever else is broken or limited                         |
| G3     | Keep what people write private, including from Mira's own admins                                       |
| G4     | Help people see how they have been feeling over time                                                   |
| G5     | Be easy to use on any device, at any zoom level, by day or night                                       |
| G6     | Give a small team what it needs to run Mira safely: feedback, resources, health, security and settings |
| G7     | Run on free services, and be simple enough for one person to maintain                                  |

### From the first version's objectives

| Objective of the first version         | Where it is now                                                                     |
| -------------------------------------- | ----------------------------------------------------------------------------------- |
| An accessible, easy interface          | G5. Every page is checked for accessibility, sideways scrolling and zoom            |
| A chat that takes emotion into account | G1 and G4. One AI model now names the emotion and writes the reply in the same call |
| Privacy and security                   | G3. Admins can no longer open chats                                                 |
| Feedback from users                    | G6. Feedback can now be answered, and single replies reported                       |
| A working architecture end to end      | G7. See [System Design](system-design.md)                                           |

## Scope

**In scope**

- Chat with an AI, as a guest or with an account
- Crisis detection that shows 999 and helplines
- Mood calendar, journal, saved replies, support card and email reminders
- Support page with helplines, a breathing exercise and things to read
- Feedback from users and answers from admins
- Admin pages for users, feedback, resources, health, team, security and settings
- English and Bahasa Melayu throughout

**Out of scope**

- Diagnosis, therapy, medical advice or anything that replaces a professional
- A person who reads or takes over chats
- Telling anyone else when someone may be in danger
- People under 18, and checking someone's age beyond their own statement
- Phone apps from an app store, voice chat and group chat
- Payments and advertising
- Training an AI model on what people write

## People involved

| Who                           | What they need                                                                    |
| ----------------------------- | --------------------------------------------------------------------------------- |
| Guest                         | To try Mira at once, without an account and without leaving a trace on the server |
| User                          | A private place to return to, and control over their own data                     |
| Admin                         | To do one or more parts of the work without seeing private things                 |
| Super admin                   | To choose who helps, change limits and react to attacks                           |
| Maintainer                    | To understand, change, release and repair the system                              |
| Helplines                     | To have their number and hours shown correctly                                    |
| The data protection regulator | That Malaysia's Personal Data Protection Act (PDPA) is followed                   |

Mira was started by two people. Imran built the site and the server. Zahin Adri built the first AI models, which are kept in [archive/ai-model](../archive/ai-model).

## Constraints

| Constraint                                                           | What it means for the design                                                               |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Free plans only                                                      | About 600 AI replies a day, shared by everyone. Messages are limited each day              |
| No domain of its own                                                 | The site uses a Vercel address, and emails come from a Gmail account and may land in spam  |
| The free Supabase plan has no backups and keeps logs for a day       | Mira keeps its own weekly copy of admin content. A full copy must be made by hand          |
| Chats are about health, which the PDPA calls sensitive personal data | Clear consent first, tables closed to browsers, and data kept only as long as it is needed |
| One maintainer                                                       | One server language, one set of shared types, and automatic checks on every pull request   |

## Assumptions

- People have a modern browser with JavaScript turned on.
- People answer honestly when they say that they are 18 or older.
- Cloudflare keeps offering the model and a free daily allowance.
- Helpline numbers are checked by an admin at least every three months. Mira reminds them.

## Glossary

| Word           | Meaning                                                                                         |
| -------------- | ----------------------------------------------------------------------------------------------- |
| Guest          | Someone who chats without an account                                                            |
| User           | Someone with an account who isn't an admin. The database calls this role `student`              |
| Admin          | Someone invited to help look after Mira. What they can open depends on their areas              |
| Area           | One part of the admin pages that can be given to an admin: users, feedback, resources or health |
| Super admin    | An admin who can open everything, invite admins and change the settings                         |
| Crisis reply   | The fixed message with 999 and helplines, shown when a message suggests danger                  |
| Support card   | A person's own short list for a hard day: what helps, what to avoid, who to call, and a note    |
| Saved reply    | A copy of one of Mira's replies that a person wants to keep                                     |
| Chat starter   | A short first message people can tap on Today                                                   |
| Seal           | A code that proves a reply in a guest chat was really written by Mira                           |
| Protected mode | One hour during an attack in which guest chat and new accounts are paused                       |
| Quick exit     | A button that leaves Mira at once and opens an ordinary page                                    |
| Pip            | Mira's small mascot. It can be turned off                                                       |
| Edge Function  | A small server program that runs on Supabase                                                    |
| RLS            | Row level security, the Postgres feature that closes tables to callers without a matching rule  |
| TOTP           | The 6-number code from a phone app that admins enter after their password                       |
| PDPA           | Malaysia's Personal Data Protection Act 2010                                                    |
