# Project Requirements

What Mira is for, who it is for, what it must do and how far it has come. It includes the software requirements specification of version 2.0.

## Project Overview

### What Mira is

Mira is a web chatbot for anyone aged 18 or older who wants to talk something through without being judged. It listens and answers in English or Bahasa Melayu, points to real people who can help, and keeps a private mood calendar and journal.

Mira is not a counsellor, and never calls itself one. In an emergency in Malaysia, people should call 999.

The live site is [mira-eta-seven.vercel.app](https://mira-eta-seven.vercel.app).

### The problem

Talking about a hard feeling is often the first step, and it is the one people put off. They may fear being judged, not know who to ask, or need someone at 2am when nobody is awake. Mira is built for that moment: it answers at once, watches for signs of danger, knows Malaysian helplines and keeps the conversation private.

Mira began as a final-year project for university students. It is now open to any adult, so the rest of the documentation says "people" or "users".

### Goals

| Number | Goal                                                                                                   |
| ------ | ------------------------------------------------------------------------------------------------------ |
| G1     | Let people talk about how they feel at any hour, in English or Bahasa Melayu, without being judged     |
| G2     | Get someone in danger to real help at once, whatever else is broken or limited                         |
| G3     | Keep what people write private, including from Mira's own admins                                       |
| G4     | Help people see how they have been feeling over time                                                   |
| G5     | Be easy to use on any device, at any zoom level, by day or night                                       |
| G6     | Give a small team what it needs to run Mira safely: feedback, resources, health, security and settings |
| G7     | Run on free services, and be simple enough for one person to maintain                                  |

#### From the first version's objectives

| Objective of the first version         | Where it is now                                                                     |
| -------------------------------------- | ----------------------------------------------------------------------------------- |
| An accessible, easy interface          | G5. Every page is checked for accessibility, sideways scrolling and zoom            |
| A chat that takes emotion into account | G1 and G4. One AI model now names the emotion and writes the reply in the same call |
| Privacy and security                   | G3. Admins can no longer open chats                                                 |
| Feedback from users                    | G6. Feedback can now be answered, and single replies reported                       |
| A working architecture end to end      | G7. See [System Design](system-design.md)                                           |

### Scope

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

### People involved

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

### Constraints

| Constraint                                                           | What it means for the design                                                               |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Free plans only                                                      | About 600 AI replies a day, shared by everyone. Messages are limited each day              |
| No domain of its own                                                 | The site uses a Vercel address, and emails come from a Gmail account and may land in spam  |
| The free Supabase plan has no backups and keeps logs for a day       | Mira keeps its own weekly copy of admin content. A full copy must be made by hand          |
| Chats are about health, which the PDPA calls sensitive personal data | Clear consent first, tables closed to browsers, and data kept only as long as it is needed |
| One maintainer                                                       | One server language, one set of shared types, and automatic checks on every pull request   |

### Assumptions

- People have a modern browser with JavaScript turned on.
- People answer honestly when they say that they are 18 or older.
- Cloudflare keeps offering the model and a free daily allowance.
- Helpline numbers are checked by an admin at least every three months. Mira reminds them.

## About the Requirements

### Where the requirements come from

- The objectives of the first version, a final-year project
- The review of that version in December 2026, which found faults in privacy, security and upkeep
- Decisions made while planning and reviewing the rebuild, with a clickable prototype
- Malaysia's Personal Data Protection Act (PDPA)
- What the services Mira runs on allow for free

The requirements were written down after the rebuild, from those decisions and the finished code. They describe version 2.0 as it is. Anything wanted but not built is under [Project Status and History](#project-status-and-history).

### How to read a requirement

Each has a number that never changes. The priority says how much Mira depends on it:

- **Must:** Mira can't be offered without it.
- **Should:** important, but Mira would still be useful without it.
- **Could:** makes Mira nicer.

The last column says how it is checked. `server/talk`, `browser/chat` and `unit/crisis` are test files under [tests](../tests). "By hand" means that no automatic test covers it. See [Test Plan and Results](testing-and-operations.md#test-plan-and-results).

## Users and Use Cases

### Who uses Mira

| Kind of user | Signs in with                  | Can open                                                                  |
| ------------ | ------------------------------ | ------------------------------------------------------------------------- |
| Guest        | Nothing                        | Home, About, guest chat, Support, privacy and terms                       |
| User         | Email and password             | Everything a person keeps: Today, Chats, Journal, Mood, Profile and so on |
| Admin        | Email, password and phone code | The dashboard and the areas they were given                               |
| Super admin  | Email, password and phone code | Every admin page, including Admins, Security and Settings                 |

An admin account can't chat, and a user account can't open admin pages. Someone who wants both needs two accounts with different emails.

### Use cases

![Mira's use cases](diagrams/use-cases.svg)

A super admin can also do everything an admin can.

#### UC1 Chat as a guest

|               |                                                                                                                                                             |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Who           | Guest                                                                                                                                                       |
| Before        | Guest chat is on, and Mira isn't paused or in protected mode                                                                                                |
| Main steps    | 1. Opens Chat. 2. States that they are 18 or older and agrees to the terms and the privacy notice. 3. Writes a message. 4. Reads the reply as it is written |
| After         | The chat is only in that browser tab. The server keeps a count, never the words                                                                             |
| Other endings | The daily limit is reached: Mira offers a free account. All guests together used their share: Mira says it is busy. Danger: see UC3                         |

#### UC2 Chat with an account

|               |                                                                                                                                                           |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Who           | User                                                                                                                                                      |
| Before        | Signed in, and agreed to the current privacy notice and terms                                                                                             |
| Main steps    | 1. Writes on Today or in a chat. 2. Mira creates and names a chat if there is none. 3. The reply appears as it is written. 4. Both messages are saved     |
| After         | The chat is in the list, and the message is counted for the day                                                                                           |
| Other endings | The reply is cut off: the message goes back into the box, isn't counted and can be sent again. The daily limit is reached: Mira says when it starts again |

#### UC3 Someone may be in danger

|               |                                                                                                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Who           | Guest or user                                                                                                                                                                        |
| Before        | Nothing. No limit, pause or block stands in the way                                                                                                                                  |
| Main steps    | 1. Writes something that suggests danger. 2. Mira notices it with its own list of words, before the AI is asked. 3. Mira shows 999 and the helplines, in the language of the message |
| After         | The message isn't counted against the daily limit. No one is asked to make an account. The chat isn't named after the message                                                        |
| Other endings | The list misses it: the AI is told to flag danger, and the same crisis reply follows. The database is down: built-in helplines are shown                                             |

#### UC4 Create an account

|               |                                                                                                                                                                               |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Who           | Guest                                                                                                                                                                         |
| Main steps    | 1. Gives a name, an email and a password. 2. Agrees to the terms and the privacy notice. 3. Chooses whether Mira may guess moods. 4. Opens the link in the email. 5. Signs in |
| After         | The account exists, with a dated record of each consent. A guest chat in the same tab can be brought along                                                                    |
| Other endings | The email is taken, the password is weak or has leaked, or the link is too old: Mira says which, and what to do                                                               |

#### UC5 Answer feedback

|               |                                                                                                                              |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Who           | Admin with the Feedback area                                                                                                 |
| Main steps    | 1. Opens Feedback and filters by New. 2. Reads an entry. 3. Writes an answer. 4. The writer sees a note and reads the answer |
| After         | The entry is Done. The answer can't be changed or sent twice                                                                 |
| Other endings | Another admin answered first: Mira says that it changed and asks for a reload                                                |

#### UC6 Invite an admin

|               |                                                                                                                                                                                              |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Who           | Super admin, then the invited person                                                                                                                                                         |
| Main steps    | 1. Gives an email and chooses areas. 2. Mira emails a link and also shows it once. 3. The person opens it and sets a name and password. 4. They connect a code app and keep the backup codes |
| After         | The new admin sees only their areas. The activity log has both steps                                                                                                                         |
| Other endings | The link is more than 24 hours old, used or cancelled: a new link is needed                                                                                                                  |

#### UC7 React to an attack

|            |                                                                                                                                               |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Who        | Super admin                                                                                                                                   |
| Main steps | 1. Opens Security and sees what was tried, from where and the result. 2. Blocks an address for 7 days, or turns on protected mode for an hour |
| After      | Blocked addresses are refused, and both steps are in the activity log. Crisis replies still work from a blocked address                       |

#### UC8 Leave with everything

|            |                                                                                                  |
| ---------- | ------------------------------------------------------------------------------------------------ |
| Who        | User                                                                                             |
| Main steps | 1. Downloads one file with everything Mira holds about them. 2. Deletes the account and confirms |
| After      | The account and everything that belongs to it is gone and can't be brought back                  |

## Functional Requirements

### Accounts

| Number | Requirement                                                                                                                                                   | Priority | Checked by                            |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------- |
| ACC-1  | A person can create an account with a name, an email and a password, after stating that they are 18 or older and agreeing to the terms and the privacy notice | Must     | `server/accounts`, `browser/account`  |
| ACC-2  | The account works only after the link in the email is opened. The link can be sent again                                                                      | Must     | `server/accounts`, `browser/account`  |
| ACC-3  | A person can sign in and out. Signing in returns them to the page they wanted                                                                                 | Must     | `browser/account`                     |
| ACC-4  | A forgotten password can be replaced once with a link by email, which works for 50 minutes                                                                    | Must     | `browser/account`. Time limit by hand |
| ACC-5  | Passwords that are too short or known from a leak are refused                                                                                                 | Must     | `server/accounts`. Leak list by hand  |
| ACC-6  | Asking for a link by email gives the same answer whether or not the email has an account                                                                      | Should   | By hand                               |
| ACC-7  | Changing the password keeps the person signed in on this device and signs them out everywhere else                                                            | Should   | `server/accounts`                     |
| ACC-8  | When the privacy notice or the terms change, the site asks people to agree again before they go on                                                            | Must     | `server/accounts`                     |
| ACC-9  | Names with slurs are refused                                                                                                                                  | Should   | `unit/words`, `server/accounts`       |

### Guest chat

| Number | Requirement                                                                                                   | Priority | Checked by                    |
| ------ | ------------------------------------------------------------------------------------------------------------- | -------- | ----------------------------- |
| GST-1  | Anyone can chat without an account after agreeing to the terms and the privacy notice                         | Must     | `server/talk`, `browser/chat` |
| GST-2  | What a guest writes, and the reply, is never saved on the server. It goes when the tab closes                 | Must     | `server/talk`                 |
| GST-3  | Each guest has a daily limit, and all guests together have a share of the free replies                        | Must     | `server/talk`                 |
| GST-4  | A new user can bring the guest chat from the same tab into their account. Changed replies are refused         | Could    | `server/talk`, `browser/chat` |
| GST-5  | A guest is asked to make an account only when it is needed for what they want, and never after a crisis reply | Should   | `browser/chat`                |

### Chat

| Number | Requirement                                                                                          | Priority | Checked by                                 |
| ------ | ---------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------ |
| CHT-1  | The reply appears as it is written                                                                   | Should   | `unit/talk`, `browser/chat`                |
| CHT-2  | Mira remembers the latest 12 messages of the chat when it replies                                    | Must     | By hand                                    |
| CHT-3  | Both sides of a user's chat are saved, and the chat is named after its first words                   | Must     | `server/talk`                              |
| CHT-4  | The same message sent twice is saved and counted once, and gets the same reply                       | Must     | `server/talk`, `browser/chat`              |
| CHT-5  | If a reply fails or is cut off, the message goes back into the box and isn't counted                 | Must     | `server/talk`, `unit/talk`, `browser/chat` |
| CHT-6  | A user can search, rename and delete a chat, and delete all chats                                    | Must     | `browser/chat` in part                     |
| CHT-7  | A user can mark a reply as helpful or not. Admins see only the totals                                | Should   | `server/accounts` in part                  |
| CHT-8  | A user can report a reply with a reason. Admins see that one reply, without a name                   | Should   | `browser/chat`                             |
| CHT-9  | A user can choose whether Mira mostly listens or offers ideas, and whether replies are short or long | Should   | By hand                                    |
| CHT-10 | Mira replies in the language the person writes in                                                    | Must     | By hand                                    |
| CHT-11 | Mira judges what a person means, and never refuses to listen because of a single word                | Must     | By hand                                    |
| CHT-12 | Mira doesn't diagnose, give medical advice, or call itself a counsellor                              | Must     | By hand                                    |

### Crisis help

| Number | Requirement                                                                                                           | Priority | Checked by                                   |
| ------ | --------------------------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------- |
| CRS-1  | A message that suggests suicide, self-harm or immediate danger gets 999 and the helplines, without waiting for the AI | Must     | `unit/crisis`, `server/talk`, `browser/chat` |
| CRS-2  | If only the AI notices the danger, the same crisis reply is shown                                                     | Must     | `server/talk`                                |
| CRS-3  | The crisis reply works past every daily limit, pause, block and protected mode                                        | Must     | `server/talk` in part                        |
| CRS-4  | The crisis reply works even when the database can't be reached                                                        | Must     | By hand                                      |
| CRS-5  | The crisis reply is in the language of the message                                                                    | Must     | `unit/crisis`, `server/talk`                 |
| CRS-6  | Get help now is on every page for guests and users, and shows 999, helplines and the person's support card            | Must     | `browser/account`, `browser/chat` in part    |
| CRS-7  | A chat that begins with such a message is listed by its date and never by its words                                   | Must     | `server/talk`                                |

### Mood, journal and things to keep

| Number | Requirement                                                                                                           | Priority | Checked by                            |
| ------ | --------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------- |
| MOD-1  | A user can note one of five moods for any day up to today, and change it                                              | Must     | `browser/everyday`                    |
| MOD-2  | If the user agrees, Mira guesses the mood of the day from their chats. A mood they chose is never replaced by a guess | Should   | `server/talk`                         |
| MOD-3  | The mood page shows a month. From five noted days it says what stands out                                             | Should   | `unit/mood`                           |
| JRN-1  | A user can write, read and delete journal pages. They are never sent to the AI and never shown to admins              | Must     | `server/accounts`, `browser/everyday` |
| KEP-1  | A user can save a reply. The copy stays when the chat is deleted                                                      | Should   | `server/accounts`, `browser/chat`     |
| KEP-2  | A user can make a support card with what helps, what to avoid, who to call and a note                                 | Should   | `server/accounts`                     |
| REM-1  | A user can get a reminder by email on chosen days and at a chosen time. It never says what Mira is for                | Could    | `server/jobs` in part, then by hand   |

### Support page

| Number | Requirement                                                                          | Priority | Checked by                         |
| ------ | ------------------------------------------------------------------------------------ | -------- | ---------------------------------- |
| SUP-1  | Anyone can see 999 and the helplines, with their hours and whether they are open now | Must     | `unit/time`, `browser/every-page`  |
| SUP-2  | Anyone can do a breathing exercise                                                   | Should   | `browser/everyday`                 |
| SUP-3  | Anyone can read what admins have put live in their language, and filter it by topic  | Should   | `server/admin`, `browser/everyday` |

### Profile and own data

| Number | Requirement                                                                                                 | Priority | Checked by                                   |
| ------ | ----------------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------- |
| PRF-1  | A user can change their name and picture. Hidden details in a photo, such as the place, are removed         | Should   | `browser/account`, `server/accounts` in part |
| PRF-2  | Choices of look, language, mascot, effects and reply style are saved with the account and follow the person | Should   | `server/accounts` in part                    |
| PRF-3  | A user can download everything Mira holds about them in one file                                            | Must     | `server/accounts`, `browser/account`         |
| PRF-4  | A user can delete the account with everything in it                                                         | Must     | `server/accounts`, `browser/account`         |
| PRF-5  | A user can turn mood guesses off and leave the mood totals                                                  | Must     | By hand                                      |
| FBK-1  | A user can send a rating, a comment and topics                                                              | Must     | `browser/everyday`                           |
| FBK-2  | A user sees when an admin has answered, and can read the answer                                             | Should   | `server/admin`, `browser/everyday`           |

### Every page

| Number | Requirement                                                                                                   | Priority | Checked by                                     |
| ------ | ------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------- |
| UI-1   | Everything is in English and Bahasa Melayu, and the language can be changed at any time                       | Must     | The build, `unit/errors`, `browser/every-page` |
| UI-2   | There is a day look, a night look and one that follows the device                                             | Should   | `browser/every-page`                           |
| UI-3   | Quick exit hides Mira at once and opens another site. The back button doesn't bring Mira back                 | Must     | `browser/everyday`                             |
| UI-4   | Festive effects show for 20 days around five Malaysian festivals. A person or a super admin can turn them off | Could    | `unit/time`                                    |
| UI-5   | Pip, the mascot, can be turned off, and stays still after a crisis reply                                      | Could    | `browser/everyday` in part                     |
| UI-6   | Every error says what happened and what to do next                                                            | Must     | `unit/errors`                                  |
| UI-7   | Old addresses from the first version lead to the right page                                                   | Should   | `browser/everyday`                             |

### Admin pages

| Number | Requirement                                                                                                             | Priority | Checked by                            |
| ------ | ----------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------- |
| ADM-1  | An admin must enter a code from their phone at each sign-in before any admin page opens                                 | Must     | `server/access`, `browser/admin`      |
| ADM-2  | An admin gets 8 backup codes. Each works once and lets them connect a new phone                                         | Must     | `server/accounts`                     |
| ADM-3  | An admin sees only the areas they were given                                                                            | Must     | `server/access`, `browser/admin`      |
| ADM-4  | The dashboard shows users, chats, ratings, busy hours and use of the free AI for 7, 30 or 90 days, without names        | Should   | `unit/admin-numbers`, `browser/admin` |
| ADM-5  | Mood totals stay hidden until at least 10 people are counted. So does the number of crisis replies until there are 10   | Must     | By hand                               |
| ADM-6  | A super admin can download totals as spreadsheets, without names, emails or anything people wrote                       | Could    | `unit/forms` in part                  |
| ADM-7  | No admin can open chats, moods, journals or support cards                                                               | Must     | `server/access`                       |
| USR-1  | An admin can list and search users, and delete an account after confirming                                              | Must     | `server/admin`, `browser/admin`       |
| FBA-1  | An admin can list, search and filter feedback, change its status, delete it and answer it once                          | Must     | `server/admin`, `browser/admin`       |
| FBA-2  | Strong words in feedback stay hidden until the admin chooses to see them                                                | Could    | `unit/words` in part                  |
| FBA-3  | An admin can see reported replies and mark them as reviewed                                                             | Must     | By hand                               |
| RES-1  | An admin can write a resource in either language, keep it as a draft or put it live                                     | Must     | `server/admin`, `browser/admin`       |
| RES-2  | A deleted resource can be brought back for 30 days                                                                      | Should   | `server/admin`, `browser/admin`       |
| RES-3  | An admin can change helplines. The change reaches Get help now, Support and the crisis reply                            | Must     | `server/admin`                        |
| RES-4  | Mira asks for each helpline to be checked again after about three months                                                | Should   | By hand                               |
| RES-5  | An admin can keep up to six chat starters                                                                               | Could    | `server/admin`                        |
| TEM-1  | A super admin can invite an admin with a link that works once within 24 hours, renew it and cancel it                   | Must     | `server/admin`, `browser/admin`       |
| TEM-2  | A super admin can change areas, make or undo a super admin, and remove an admin                                         | Must     | `server/admin`, `browser/admin`       |
| TEM-3  | There is always at least one super admin                                                                                | Must     | `server/admin`                        |
| TEM-4  | Admin actions are written in an activity log that stays when the admin leaves                                           | Must     | `server/admin`                        |
| SET-1  | A super admin can turn guest chat on or off, set the daily limits, pause Mira, switch festive effects and show a notice | Must     | `server/admin`, `browser/admin`       |
| SET-2  | Two people who change the same thing at once don't overwrite each other without knowing                                 | Should   | `server/admin`                        |
| HLT-1  | The health page shows whether the website, sign-in, database, AI and email work, over the last 24 hours                 | Should   | `server/jobs`                         |
| SEC-1  | A super admin can see attempts to attack Mira: what, when, from where and the result. Chat messages are never shown     | Must     | `server/access`, `server/admin`       |
| SEC-2  | A super admin can block an address for 7 days and unblock it                                                            | Must     | `server/admin`                        |
| SEC-3  | A super admin can turn on protected mode for an hour                                                                    | Must     | `server/admin`                        |

### What Mira does by itself

| Number | Requirement                                                                                                 | Priority | Checked by            |
| ------ | ----------------------------------------------------------------------------------------------------------- | -------- | --------------------- |
| JOB-1  | Mira checks its own health every five minutes, and its mailbox every half hour                              | Should   | `server/jobs`         |
| JOB-2  | Mira deletes old data every day, by the rules in [Database Design](system-design.md#how-long-data-is-kept)  | Must     | `server/jobs` in part |
| JOB-3  | Mira corrects the dates of festivals from a public calendar every day                                       | Could    | `server/jobs` in part |
| JOB-4  | An account unused for two years is deleted 30 days after a warning by email, and never without that warning | Must     | `server/jobs` in part |
| JOB-5  | Mira keeps a weekly copy of resources, helplines, chat starters and settings for 90 days                    | Should   | `server/jobs` in part |

"In part" means that a test covers some of the requirement and the rest is checked by hand.

## Non-functional Requirements

| Number | Kind            | Requirement                                                                                                                                                                                                   | Checked by                                |
| ------ | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| NFR-1  | Security        | The site reaches data only through server functions that check who is asking. Tables are closed to browsers, the older ones after the last step of [Releasing Mira](testing-and-operations.md#releasing-mira) | `server/access`, the database rules       |
| NFR-2  | Security        | Every input is checked for type, length and unknown fields before it is used                                                                                                                                  | `server/access`                           |
| NFR-3  | Security        | One person or connection can send at most 180 requests a minute                                                                                                                                               | `server/access`                           |
| NFR-4  | Security        | The site allows scripts only from itself and Cloudflare's robot check, and can't be shown inside another site                                                                                                 | `browser/every-page`                      |
| NFR-5  | Security        | No dependency with a known high or critical fault                                                                                                                                                             | `npm audit`, each pull request and weekly |
| NFR-6  | Privacy         | What people type is never written to a log. Logs hold names of errors and codes only                                                                                                                          | Code review                               |
| NFR-7  | Privacy         | The AI service gets the messages of the chat and the reply style, never a name or an email from the account                                                                                                   | Code review                               |
| NFR-8  | Privacy         | Consent is recorded with its kind, version, language and time. Mood guesses have their own consent                                                                                                            | `server/accounts`                         |
| NFR-9  | Accessibility   | Every page passes the automatic WCAG 2.2 A and AA checks, on a computer by day in English and on a phone at night in Bahasa Melayu                                                                            | `browser/every-page`                      |
| NFR-10 | Accessibility   | No page scrolls sideways or hides its menu from 50% to 400% browser zoom                                                                                                                                      | `browser/zoom`                            |
| NFR-11 | Accessibility   | Motion stops when the device asks for less motion                                                                                                                                                             | By hand                                   |
| NFR-12 | Responsiveness  | Every page works from 360 pixels wide                                                                                                                                                                         | `browser/every-page`                      |
| NFR-13 | Performance     | Each page is its own download. Likely next pages are fetched while the browser is idle                                                                                                                        | Code review                               |
| NFR-14 | Performance     | Nothing waits for ever: 20 seconds for a request and 45 seconds of silence in a reply, then a clear message                                                                                                   | `unit/talk` in part                       |
| NFR-15 | Reliability     | Get help now and the crisis reply work without the database, with built-in helplines                                                                                                                          | By hand                                   |
| NFR-16 | Reliability     | A reply is finished and saved even if the person closes the page                                                                                                                                              | By hand                                   |
| NFR-17 | Correctness     | Days, limits and reminders follow Malaysian time                                                                                                                                                              | `unit/time`                               |
| NFR-18 | Maintainability | The site and the server share one set of types, limits and error codes. A text missing in one language stops the build                                                                                        | Type check                                |
| NFR-19 | Maintainability | Code style, structure, types and all tests pass before a change is merged                                                                                                                                     | GitHub Actions                            |
| NFR-20 | Cost            | Mira runs on the free plans of Vercel, Supabase, Cloudflare and Gmail                                                                                                                                         | Operations                                |
| NFR-21 | Compliance      | Mira follows the PDPA: notice in both languages, consent, access, correction, deletion and steps after a leak                                                                                                 | Needs a legal check                       |

Mira has never been load tested, so there is no promise of how many people can use it at once. The daily AI allowance is reached first.

## Rules, Services and Traceability

### Business rules

These are the values of today. Super admins can change the ones marked with a star in Settings.

| Rule                                             | Value                                                           |
| ------------------------------------------------ | --------------------------------------------------------------- |
| Youngest age                                     | 18, by the person's own statement                               |
| Messages a day for a user \*                     | 40, from 1 to 200                                               |
| Messages a day for a guest \*                    | 10, from 1 to 100                                               |
| AI replies a day kept for all guests together \* | 200, from 0 to 600                                              |
| Free AI replies a day                            | About 600. An estimate used for planning, not a limit Mira sets |
| A new day starts                                 | At midnight in Malaysia                                         |
| Length of a message                              | 2,000 characters                                                |
| Messages Mira remembers                          | 12                                                              |
| Name and chat name                               | 60 characters each                                              |
| Password                                         | 8 to 72 characters                                              |
| Journal page                                     | 5,000 characters                                                |
| Feedback, and the answer to it                   | 500 characters each                                             |
| Feedback in an hour                              | 5                                                               |
| Support card                                     | 5 lines of 60 characters in each list, and a note of 160        |
| Picture                                          | 1 MB, WebP. The site makes it 384 by 384 pixels first           |
| Resource                                         | Title 80 and text 4,000 characters                              |
| Chat starters                                    | 6, of 40 characters                                             |
| Wrong passwords for one account from one address | 8 in 15 minutes                                                 |
| Emails to one address for sign-up and passwords  | 3 an hour                                                       |
| Downloads of one's own data                      | 3 a day                                                         |
| Tries with a backup code                         | 5 an hour                                                       |
| Admin invitation                                 | Works once, within 24 hours                                     |
| Blocked address                                  | 7 days                                                          |
| Protected mode                                   | 1 hour                                                          |
| Fewest people for mood totals to show            | 10                                                              |
| Festive effects                                  | From 10 days before the day to 9 days after                     |

Most of them are in [limits.ts](../supabase/functions/_shared/contract/limits.ts), and the starred ones in the `settings` table.

### Outside services

| Service                                 | What Mira uses it for                         | If it fails                                                                     |
| --------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------- |
| Vercel                                  | Delivers the site                             | Mira can't be opened                                                            |
| Supabase                                | Database, sign-in, pictures, server functions | Only what is already on the page works, with built-in helplines                 |
| Cloudflare Workers AI                   | Writes the replies                            | Mira says that it is busy. The crisis reply from the list of words still works  |
| Cloudflare Turnstile                    | Robot check, once its keys are set            | Guest chat, sign-in and sign-up are refused while it is turned on               |
| Gmail                                   | Sends emails                                  | Sign-up and password links don't arrive. Invitation links can be copied by hand |
| Have I Been Pwned                       | List of leaked passwords                      | The check is skipped                                                            |
| Google's calendar of Malaysian holidays | Dates of festivals                            | The saved dates stay                                                            |

### From goals to requirements

| Goal                                       | Requirements                                                                                                             |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| G1 Talk at any hour                        | GST-1 to GST-5, CHT-1 to CHT-12, UI-1                                                                                    |
| G2 Real help at once                       | CRS-1 to CRS-7, SUP-1, RES-3, RES-4, NFR-15                                                                              |
| G3 Private                                 | ACC-1 to ACC-9, GST-2, JRN-1, PRF-3 to PRF-5, ADM-5, ADM-7, UI-3, JOB-2, JOB-4, NFR-1 to NFR-8, NFR-21                   |
| G4 See how they have been feeling          | MOD-1 to MOD-3, JRN-1, KEP-1, KEP-2, REM-1                                                                               |
| G5 Easy to use on any device               | UI-1 to UI-7, PRF-1, PRF-2, SUP-2, SUP-3, NFR-9 to NFR-14, NFR-17                                                        |
| G6 What a small team needs                 | ADM-1 to ADM-7, USR-1, FBK-1, FBK-2, FBA-1 to FBA-3, RES-1 to RES-5, TEM-1 to TEM-4, SET-1, SET-2, HLT-1, SEC-1 to SEC-3 |
| G7 Free, and simple for one person to keep | JOB-1 to JOB-5, NFR-16, NFR-18 to NFR-20                                                                                 |

## Project Status and History

Where Mira stands on 2 January 2027. Update this chapter when something in it is done.

### History

| When             | What happened                                                                                                                                              |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2025             | First version, as a final-year project for two people. React site, Supabase, and an AI on its own server: DistilRoBERTa for emotions and LLaMA for replies |
| 2026             | The free domain ran out and the AI server was switched off, so Mira stopped working                                                                        |
| 27 December 2026 | Mira is back: access to data closed down, and a new chat on Cloudflare Workers AI                                                                          |
| 29 December 2026 | Version 2.0: new site, server functions, database, design, Bahasa Melayu, guest chat, journal, mood calendar and admin tools                               |
| 30 December 2026 | Emails through Gmail                                                                                                                                       |
| 1 January 2027   | An email address for questions, and the scheduled jobs are switched on                                                                                     |
| 2 January 2027   | The daily job ran for the first time and fetched the dates of the festivals. The database calls accounts users instead of students                         |

#### What changed from the first version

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
| Code             | JavaScript                       | TypeScript, with 275 automatic tests                        |

### Still open

| What                                                                                                                    | Why it matters                                                     |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Last step of [Releasing Mira](testing-and-operations.md#releasing-mira): remove the first version's functions and rules | Less to look after, and one way in to the data                     |
| Update Postgres in Supabase, after a full copy                                                                          | Security updates are waiting                                       |
| A fluent speaker checks the Malay texts, mainly the words that suggest danger                                           | A missed message matters most there                                |
| A legal check of the privacy notice, terms and [Privacy Risk Assessment](system-design.md#privacy-risk-assessment)      | They are drafts                                                    |
| Keys for the robot check (Cloudflare Turnstile)                                                                         | Without them, only the limits slow robots down                     |
| Resources for the Support page                                                                                          | The ones from the first version were lost, and the page needs some |

### Known differences

Found while writing this documentation, by comparing the code with what Mira tells people. They need a decision or a fix.

| What                                                                                                                                              | Where                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| A person can change a mood but not delete it, except by deleting the account. The privacy notice says moods stay "until you delete them"          | `moods`, `privacy.en.md`, `privacy.ms.md` |
| The download leaves out a few small things: the picture, the emotion the AI named for each reply, the topics of feedback and daily message counts | `everything.ts`                           |
| Users are asked to agree to a changed privacy notice by the site only. The server doesn't check it before it answers a chat. For guests it does   | `access.tsx`, `talk`                      |

### Known limits

- Until the last step of [Releasing Mira](testing-and-operations.md#releasing-mira) is done, the first version's functions and database rules are still in place beside the new ones. The new site doesn't use them. Only after that step is the server the one way in to every table, for admins too.
- About 600 AI replies a day for everyone together. Only the guests' share is enforced, so users could use up the rest.
- Emails may land in spam until Mira has its own domain.
- Nobody is told when a part of Mira goes down. Someone has to look at the Health page.
- No automatic backup of chats and accounts.
- The AI can be wrong, and its replies have no planned quality test. See [What isn't tested](testing-and-operations.md#what-isnt-tested).
- Age is the person's own statement.

### Ideas for later

These aren't planned or promised.

- A set of example conversations in both languages, to score the AI's replies before changing the model or its instructions
- A test with real users, and one with a screen reader
- A message to the maintainer when Health sees a part go down
- An automatic, encrypted backup
- A domain of its own, for emails that arrive

## Glossary

| Word           | Meaning                                                                                         |
| -------------- | ----------------------------------------------------------------------------------------------- |
| Guest          | Someone who chats without an account                                                            |
| User           | Someone with an account who isn't an admin                                                      |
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
