# System Design

How Mira is put together and why: the architecture, the site, the server, the database, every server function, and how people's data is protected.

## Architecture

![Mira's system architecture](diagrams/architecture.svg)

Mira has three parts of its own: a **site** that runs in the browser, a **server** made of 18 small functions, and a **database**. There is no server to rent or keep up to date. Each part runs on a free plan.

Three rules hold it together:

1. **One way in.** The site reads and changes data only through the server functions. Only staying signed in and the phone code go to Supabase Auth directly, and pictures are shown from storage.
2. **One contract.** The site and the server use the same file of types, limits and error codes, in [`_shared/contract`](../supabase/functions/_shared/contract). If one side changes, the other stops compiling.
3. **Help never depends on the rest.** Helplines are built into both the site and the server, so they show when the database is down. The crisis check runs before every limit.

### What it is made with

| Part        | Technology                                    | Why                                                                                          |
| ----------- | --------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Site        | React 19, TypeScript 6, Vite 8                | Kept from the first version, with types added                                                |
| Pages       | React Router 8                                | Each page is its own download                                                                |
| Server data | TanStack Query 5                              | Loading, caching, trying again and reading again after a change, in one place                |
| Languages   | i18next, react-i18next                        | Plurals, and a change of language without a reload                                           |
| Styling     | CSS Modules and CSS variables                 | No extra library. Colours and sizes live in one file                                         |
| Server      | Supabase Edge Functions (Deno, TypeScript)    | Same language as the site, next to the database                                              |
| Database    | Postgres 15 with pg_cron, pg_net and Vault    | Limits and jobs run inside the database, in one step                                         |
| AI          | `gemma-4-26b-a4b-it` on Cloudflare Workers AI | Free each day, speaks English and Malay, and Cloudflare says it doesn't train on the content |
| Email       | Nodemailer and Gmail                          | Free, without a domain                                                                       |
| Tests       | Vitest, Playwright, axe                       | See [Test Plan and Results](testing-and-operations.md#test-plan-and-results)                 |

## The Site

### Structure

The site follows [Feature-Sliced Design](https://feature-sliced.design). Code sits in four layers, and a layer may only use the ones below it. `npm run lint:structure` checks this.

```mermaid
flowchart TB
  accTitle: Layers of the site
  app[app<br>start, routes, layouts, access, festive effects] --> pages
  pages[pages<br>one folder for each page, most code lives here] --> features
  features[features<br>parts that several pages use] --> shared
  shared[shared<br>server calls, sign-in, languages, theme, buttons and forms]
  shared -.-> contract[contract<br>types shared with the server]
```

| Layer      | What is in it                                                                                                                                                               |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app`      | `routes` decides who may open which page. `layouts` has the header, menus, footer and quick exit. `festive` draws the festive effects                                       |
| `pages`    | 18 folders for the public and user pages, and `admin` with 11 more                                                                                                          |
| `features` | `chat-messages`, `companion` (Pip and the scenes), `console` (admin charts), `get-help`, `legal`, `ask-to-sign-up`, `mood-days`, `my-account`, `new-password`, `phone-code` |
| `shared`   | `api`, `auth`, `config`, `errors`, `i18n`, `lib`, `preferences`, `theme`, `ui`                                                                                              |

The entities and widgets layers of Feature-Sliced Design are left out on purpose. Mira's pages share little, so those layers would only add folders. A part moves from a page to `features` when a second page needs it.

### Pages

| Address                                                                | Page                                                       | Who                                   |
| ---------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------- |
| `/`                                                                    | Home, with the animated scene                              | Guests. Others go to their start page |
| `/about`                                                               | Why Mira exists, and the tour of the tree                  | Everyone                              |
| `/support`                                                             | Helplines, breathing, things to read, support card         | Everyone                              |
| `/privacy-and-terms`                                                   | Privacy notice and terms, with PDFs                        | Everyone                              |
| `/chat`                                                                | Guest chat                                                 | Guests                                |
| `/login`, `/register`, `/reset-password`                               | Sign in, sign up, forgotten password                       | Guests                                |
| `/new-password`                                                        | Choose a new password from the email link                  | Anyone with the link                  |
| `/today`                                                               | Start page: first message, mood, latest chats and the week | Users                                 |
| `/chats/:chatId?`                                                      | Chats                                                      | Users                                 |
| `/journal`, `/mood`, `/saved`                                          | Journal, mood calendar, saved replies                      | Users                                 |
| `/feedback`, `/profile`                                                | Feedback and answers, profile and all choices              | Users                                 |
| `/admin`                                                               | Dashboard                                                  | Admins                                |
| `/admin/users`, `/admin/feedback`, `/admin/resources`, `/admin/health` | One page for each area                                     | Admins with that area                 |
| `/admin/team`, `/admin/security`, `/admin/settings`                    | Admins, security and settings                              | Super admins                          |
| `/admin/account`                                                       | The admin's own account                                    | Admins                                |
| `/admin/code`                                                          | Connect a phone or enter the code                          | Admins who haven't yet                |
| `/admin/join`                                                          | Accept an invitation                                       | Anyone with the link                  |

[`access.tsx`](../src/app/routes/access.tsx) sends people to the right place: to sign in, to the consent page, or to the phone code. This only keeps pages from opening empty. The server checks every request again.

### Where things are remembered

| What                               | Where                                                               | How long                                       |
| ---------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------- |
| Data from the server               | TanStack Query, in memory                                           | Fresh for 30 seconds. Cleared at sign-out      |
| Settings, notice and helplines     | TanStack Query, in memory                                           | Fresh for 5 minutes. A built-in copy stands in |
| Sign-in                            | Browser storage (`localStorage`)                                    | Until sign-out                                 |
| Choices, such as look and language | Browser storage, and the account                                    | The account wins when someone signs in         |
| Guest chat                         | The tab (`sessionStorage`)                                          | Until the tab closes, or quick exit            |
| Small shared states                | [`store.ts`](../src/shared/lib/store.ts), a few lines of Mira's own | Until the page closes                          |

`public/look.js` runs before the page draws, so it never flashes in the wrong look or language.

### Languages

Each page keeps its English and Malay words together at the top of its own file with `defineTexts`. The type of the Malay words is made from the English ones, so a missing text stops the build. Errors travel as codes, and [`messages.ts`](../src/shared/errors/messages.ts) has one sentence for each code in each language.

### Look

All colours, sizes, corners and shadows are CSS variables in [`tokens.css`](../src/shared/theme/tokens.css), with one set for day, one for night and their own for the admin console. The style check refuses colours typed anywhere else. The rules for layout, motion and words are in [DESIGN.md](../DESIGN.md).

| Home by day                              | Home by night                                |
| ---------------------------------------- | -------------------------------------------- |
| ![Home by day](screenshots/home-day.jpg) | ![Home by night](screenshots/home-night.jpg) |

| Chat                          | Admin dashboard                                     |
| ----------------------------- | --------------------------------------------------- |
| ![Chat](screenshots/chat.jpg) | ![Admin dashboard](screenshots/admin-dashboard.jpg) |

| Today on a phone                                 | Support on a phone                                   | Journal on a phone                                   |
| ------------------------------------------------ | ---------------------------------------------------- | ---------------------------------------------------- |
| ![Today on a phone](screenshots/phone-today.jpg) | ![Support on a phone](screenshots/phone-support.jpg) | ![Journal on a phone](screenshots/phone-journal.jpg) |

## The Server

Each folder in `supabase/functions` is one function, and each function has a few named actions. Sixteen of them are built with `serveActions` in [`serve.ts`](../supabase/functions/_shared/serve.ts), so they all do the same things in the same order:

```mermaid
flowchart TD
  accTitle: What the server checks on every request
  request[Request] --> known{Known action?}
  known -->|no| refuse[Refuse with a code]
  known -->|yes| who[Find out who is asking<br>role read from the database]
  who --> blocked{Address blocked?}
  blocked -->|yes| refuse
  blocked -->|no| rate{Over 180 requests<br>a minute?}
  rate -->|yes| log1[Write in the attack log] --> refuse
  rate -->|no| access{Allowed, and phone code<br>entered if admin?}
  access -->|no| refuse
  access -->|yes| trick[Note typed code in the attack log<br>never for private writing]
  trick --> input{Input fits the contract?}
  input -->|no| refuse
  input -->|yes| run[Run the action] --> answer[Answer as JSON]
```

Two functions are different:

- `talk` answers with a stream, and looks for danger before anything else.
- `jobs` is called by the database on a schedule and checks a secret instead of a person.

Shared parts are in `supabase/functions/_shared`:

| File                        | Job                                                                          |
| --------------------------- | ---------------------------------------------------------------------------- |
| `serve.ts`                  | Who is asking, access, rate limits, answers and errors                       |
| `check.ts`                  | Checks every input. A wrong type, a long text or an unknown field is refused |
| `database.ts`               | The connection, pages of results, Malaysian dates, scrambled codes           |
| `crisis.ts`                 | Words that suggest danger, and the crisis reply                              |
| `reply.ts`, `ai.ts`         | The instructions for the AI, and reading its answer                          |
| `settings.ts`               | Settings, helplines with a built-in fallback, chat starters, festivals       |
| `sign-up-checks.ts`         | Password strength, leaked passwords, robot check                             |
| `attacks.ts`, `activity.ts` | The attack log and the activity log                                          |
| `emails.ts`                 | The emails Mira sends itself, in both languages                              |
| `words.ts`                  | Names that are refused, and strong words in feedback                         |
| `contract/`                 | Shared with the site                                                         |

## Main Flows

### A message from a user

```mermaid
sequenceDiagram
  accTitle: A message from a user
  actor P as Person
  participant S as Site
  participant T as talk
  participant D as Database
  participant A as AI

  P->>S: Writes a message
  S->>T: Message, chat and a number made for this message
  T->>T: Look for words that suggest danger
  T->>D: Who is this? Blocked? Too many requests?
  T->>D: Was this number sent before?
  T->>D: Take one from the day's messages
  T->>D: Save the message, in a new chat if needed
  T-->>S: The chat
  T->>D: Read the latest 12 messages
  T->>A: Instructions and those messages
  A-->>T: First line: the emotion. Then the reply, piece by piece
  T-->>S: Each piece of text
  S-->>P: The reply grows on the page
  T->>D: Save the reply, the emotion and, if allowed, the mood
  T-->>S: Done, and how many messages are left
```

- **The emotion and the reply come from one call.** The AI starts with a line such as `emotion: sadness`. The server reads and removes it before anything is shown. It costs one free reply, not two.
- **Sending again is safe.** The site gives each message a number. If the connection drops and the person tries again, the server finds the number and gives back the saved reply.
- **A failure leaves nothing behind.** If the AI fails or stops halfway, the server deletes the message, gives the turn back, and the site puts the words back in the box.
- **Closing the page is fine.** The server finishes and saves the reply anyway.

### When someone may be in danger

```mermaid
flowchart TD
  accTitle: When someone may be in danger
  message[A message arrives] --> list{Words that<br>suggest danger?}
  list -->|yes| skip[Skip blocks, limits and pause]
  skip --> reply[999 and helplines, in the language of the message]
  list -->|no| normal[Blocks, limits and pause]
  normal --> ai{The AI's first line<br>says crisis?}
  ai -->|yes| back[Give the turn back] --> reply
  ai -->|no| chat[Normal reply]
  reply --> save{Can it be saved?}
  save -->|yes| saved[Saved without a name from its words]
  save -->|no| builtin[Still shown, with built-in helplines if needed]
```

The list catches plain words in English and Malay at once, without waiting for the AI. The AI catches what a list can't. The reply itself is fixed text, so the AI can never word it badly. Sayings that only sound like danger, such as "nak mati ketawa", are taken out first.

No person is told. Mira says so in the privacy notice.

### A guest chat

```mermaid
sequenceDiagram
  accTitle: A message from a guest
  actor P as Guest
  participant S as Site
  participant T as talk
  participant R as Turnstile
  participant D as Database
  participant A as AI

  P->>S: Agrees to the notice and writes a message
  S->>T: Message, latest lines with their seals, robot check
  T->>T: Look for words that suggest danger
  T->>D: Blocked? Too many requests? Are guests allowed now?
  opt No earlier reply with a true seal, and the robot check is set up
    T->>R: Is this a person?
    R-->>T: Yes
  end
  T->>D: Take one from the guest's day and the shared pool
  T->>A: Instructions, latest lines and the message
  A-->>T: First line: the emotion. Then the reply, piece by piece
  T-->>S: Each piece of text
  T->>D: Add to the totals, without any text
  T-->>S: Done, messages left and a seal for the reply
  S-->>P: The chat stays in this tab only
```

The server keeps nothing a guest writes, so the site sends the latest lines along with each message. Each reply carries a **seal**, a code made from the reply and a server secret. The seal shows that a reply really came from Mira. It does two jobs: a guest who has already talked doesn't need a second robot check, and a guest chat can be brought into a new account without anyone putting words in Mira's mouth.

Guests are counted by a scrambled code made from their address and the date. It is deleted the next day.

### Creating an account

```mermaid
sequenceDiagram
  accTitle: Creating an account
  actor P as Person
  participant S as Site
  participant F as account
  participant H as Have I Been Pwned
  participant U as Supabase Auth
  participant D as Database
  participant G as Gmail

  P->>S: Name, email, password and consent
  S->>F: register
  F->>F: Consent given? Name allowed? Robot check if it is set up
  F->>H: First 5 characters of the scrambled password
  H-->>F: Leaked passwords that start the same
  F->>U: Sign up
  U->>G: Email with a link
  G-->>P: The email
  F->>D: create_profile: account, choices and consent in one step
  F-->>S: Done
  P->>U: Opens the link
  U-->>P: Email confirmed, back to the sign-in page
```

If the profile can't be made, the new sign-in is deleted again, so the email isn't taken by an account that doesn't work.

### Signing in

```mermaid
sequenceDiagram
  accTitle: Signing in
  actor P as Person
  participant S as Site
  participant F as account
  participant U as Supabase Auth

  P->>S: Email and password
  S->>F: signIn
  F->>F: Too many wrong passwords? Robot check if it is set up
  F->>U: Email and password
  U-->>F: A session, or wrong
  F-->>S: The session
  S->>U: Keep the session
  opt The person is an admin
    S->>P: Ask for the code from the phone
    P->>S: 6 numbers
    S->>U: Check the code
    U-->>S: A stronger session
  end
```

Sign-in goes through Mira's own function, so that guessing can be slowed and seen. Every admin action checks for the stronger session, so a stolen password alone opens nothing.

### Inviting an admin

```mermaid
sequenceDiagram
  accTitle: Inviting an admin
  actor A as Super admin
  participant S as Site
  participant T as admin-team
  participant D as Database
  participant G as Gmail
  actor N as New admin
  participant F as account

  A->>S: Email and areas
  S->>T: invite
  T->>D: Has an account? Already invited?
  T->>D: Save the invitation with a scrambled copy of the link
  T->>G: Email with the link
  T-->>S: The link, and whether the email was sent
  G-->>N: The email
  N->>S: Opens the link, gives a name and a password
  S->>F: acceptInvitation
  F->>D: Is the link still good?
  F->>D: Make the sign-in and the admin account
  F-->>S: A session
  S->>N: Connect your phone
```

```mermaid
stateDiagram-v2
  accTitle: States of an invitation
  [*] --> Waiting: a super admin makes the invitation
  Waiting --> Waiting: new link, the old one stops working
  Waiting --> Accepted: the person joins
  Waiting --> Expired: 24 hours pass
  Waiting --> Cancelled: a super admin cancels
  Expired --> Waiting: new link
  Cancelled --> Waiting: new link
  Accepted --> [*]
```

Only a scrambled copy of the link is stored. The link itself is shown once to the super admin, so inviting works even when email doesn't.

### How a scheduled job runs

```mermaid
sequenceDiagram
  accTitle: A scheduled job, with reminders as the example
  participant C as pg_cron
  participant D as Database
  participant J as jobs
  participant G as Gmail
  actor P as Person

  C->>D: run_job, every 15 minutes
  D->>D: Read the address and the secret from the vault
  D->>J: reminders, with the secret
  J->>J: Is the secret right?
  J->>D: due_reminders, which also marks them as sent
  D-->>J: Email, purpose and language
  loop Each person
    J->>G: Reminder email
    G-->>P: The email
  end
  J-->>D: Done
```

Postgres runs the schedule and calls the `jobs` function with a secret from its vault. The times are in [Database Design](#scheduled-jobs). Without the secret the jobs do nothing.

## Database Design

Postgres 15 on Supabase, in Singapore. Every change to it is a file in [`supabase/migrations`](../supabase/migrations), in order. This chapter explains the structure. The files are the exact truth.

### Words that may surprise you

- `user` holds everyone with an account, admins included. What belongs to a user account only, such as chats, points to its row in `user_accounts`.
- Some old columns have capitals, such as `"userID"` and `"user_Id"`, and need quotes in SQL. New ones don't.
- `resources` and `statistics_history` belong to the first version. Nothing uses them now, and the last step of [Releasing Mira](testing-and-operations.md#releasing-mira) removes them.

### Relationships

```mermaid
erDiagram
  accTitle: How the tables are linked
  auth_users ||--o| user : "is"
  user ||--o| user_accounts : "user account"
  user ||--o| admin : "admin account"
  user_accounts ||--o{ chatsession : "has"
  chatsession ||--o{ message : "holds"
  user_accounts ||--o{ feedback : "sends"
  user ||--o| preferences : "chooses"
  user ||--o{ consents : "gives"
  user ||--o{ moods : "one a day"
  user ||--o{ journal_pages : "writes"
  user ||--o{ saved_replies : "keeps"
  message |o--o{ saved_replies : "copied from"
  user ||--o| support_cards : "makes"
  user ||--o| reminders : "sets"
  user ||--o{ backup_codes : "admin keeps"
  auth_users ||--o{ chat_usage : "counted a day"
  auth_users |o--o{ invitations : "invites or joins"
  auth_users |o--o{ activities : "did"
  library_items ||--o{ library_opens : "opened a day"
```

Deleting a sign-in deletes everything below it, apart from what is kept on purpose: the activity log and invitations keep a name but lose the link to the person.

These tables stand alone, without a link to any person: `reply_reports`, `helplines`, `chat_starters`, `settings`, `festive_days`, `daily_totals`, `hourly_messages`, `guest_usage`, `rate_hits`, `health_checks`, `reply_times`, `security_events`, `blocked_addresses` and `content_copies`.

### Tables

#### People

```mermaid
erDiagram
  accTitle: Accounts and admins
  auth_users ||--o| user : "is"
  user ||--o| user_accounts : "user account"
  user ||--o| admin : "admin account"
  user ||--o{ backup_codes : "admin keeps"
  auth_users |o--o{ invitations : "invites or joins"
  user {
    uuid userID PK, FK
    varchar user_email
    user_role role
    timestamptz created_at
    timestamptz updated_at
    varchar user_image
    text user_name
    profile_set isProfile_set
    timestamptz unused_warned_at
  }
  user_accounts {
    uuid user_account_id PK
    account_status status
    uuid userID FK
    timestamptz created_at
    timestamptz updated_at
    text id
  }
  admin {
    uuid adminid PK
    uuid userID FK
    timestamptz created_at
    timestamptz updated_at
    text admin_contact
    super_admin super_admin
    text[] areas
  }
  invitations {
    uuid id PK
    varchar email
    varchar status
    uuid invited_by FK
    timestamptz sent_at
    timestamptz accepted_at
    timestamptz expires_at
    uuid user_id FK
    text invited_by_name
    text[] areas
    text token_hash
  }
  backup_codes {
    uuid user_id PK, FK
    text code_hash PK
    timestamptz used_at
  }
```

```mermaid
erDiagram
  accTitle: Choices and consent
  user ||--o| preferences : "chooses"
  user ||--o{ consents : "gives"
  preferences {
    uuid user_id PK, FK
    text look
    text language
    boolean pip
    boolean effects
    boolean scene_moving
    text reply_style
    text reply_length
    boolean guess_mood
    boolean count_me
    text quick_exit
    timestamptz updated_at
  }
  consents {
    bigint id PK
    uuid user_id FK
    text kind
    text version
    text language
    boolean agreed
    timestamptz created_at
  }
```

**`user`**: one row for each account

| Column                     | Type                 | Meaning                                                |
| -------------------------- | -------------------- | ------------------------------------------------------ |
| `userID`                   | uuid, key            | The same as in Supabase Auth                           |
| `user_name`                | text                 | The name Mira uses                                     |
| `user_email`               | varchar(254), unique | Copied from the sign-in                                |
| `user_image`               | varchar              | File name of the picture. `Default_pfp.jpg` means none |
| `role`                     | `admin` or `user`    | Which kind of account                                  |
| `isProfile_set`            | `set` or `not set`   | Left from the first version. Always `set` now          |
| `unused_warned_at`         | timestamptz          | When the warning about an unused account was sent      |
| `created_at`, `updated_at` | timestamptz          |                                                        |

**`user_accounts`**: what makes an account a user account

| Column            | Type                           | Meaning                                 |
| ----------------- | ------------------------------ | --------------------------------------- |
| `user_account_id` | uuid, key                      | Chats and feedback point here           |
| `userID`          | uuid to `user`                 |                                         |
| `id`              | text, may be empty             | A number from the first version. Unused |
| `status`          | `active`, `pending`, `deleted` | Always `active` for new accounts        |

**`admin`**: what makes an account an admin account

| Column          | Type                   | Meaning                                           |
| --------------- | ---------------------- | ------------------------------------------------- |
| `adminid`       | uuid, key              |                                                   |
| `userID`        | uuid to `user`, unique |                                                   |
| `admin_contact` | text                   | Phone or email that super admins see              |
| `super_admin`   | `yes` or `no`          |                                                   |
| `areas`         | text[]                 | Any of `users`, `feedback`, `resources`, `health` |

**`invitations`**: admin invitations

| Column                                 | Type         | Meaning                                                       |
| -------------------------------------- | ------------ | ------------------------------------------------------------- |
| `id`                                   | uuid, key    |                                                               |
| `email`                                | varchar(255) |                                                               |
| `areas`                                | text[]       | What the new admin will be able to open                       |
| `status`                               | varchar(20)  | `sent`, `registered`, `cancelled` or `expired`                |
| `token_hash`                           | text, unique | A scrambled copy of the link. Emptied once it no longer works |
| `invited_by`, `invited_by_name`        | uuid, text   | The name stays if the person leaves                           |
| `user_id`                              | uuid         | Who joined                                                    |
| `sent_at`, `expires_at`, `accepted_at` | timestamptz  |                                                               |

**`preferences`**: one row for each person

| Column         | Values                      | Start     | Meaning                                     |
| -------------- | --------------------------- | --------- | ------------------------------------------- |
| `user_id`      | uuid, key                   |           |                                             |
| `look`         | `day`, `night`, `device`    | `device`  |                                             |
| `language`     | `en`, `ms`                  | `en`      |                                             |
| `pip`          | boolean                     | true      | Show the mascot                             |
| `effects`      | boolean, may be empty       | empty     | Festive effects. Empty means not chosen yet |
| `scene_moving` | boolean                     | true      | Motion on the home page                     |
| `reply_style`  | `listen`, `ideas`           | `listen`  | How Mira replies                            |
| `reply_length` | `short`, `long`             | `short`   |                                             |
| `guess_mood`   | boolean                     | false     | Mira may guess moods from chats             |
| `count_me`     | boolean                     | true      | Be part of the nameless mood totals         |
| `quick_exit`   | `weather`, `news`, `search` | `weather` | Where quick exit goes                       |

**`consents`**: one row each time someone agrees or takes it back: `kind` (`terms`, `privacy` or `moods`), `version` of the text, `language`, `agreed` and `created_at`. Rows are added and never changed.

**`backup_codes`**: scrambled backup codes of admins, and when each was used.

#### Chats

```mermaid
erDiagram
  accTitle: Chats, messages and daily use
  user_accounts ||--o{ chatsession : "has"
  chatsession ||--o{ message : "holds"
  auth_users ||--o{ chat_usage : "counted a day"
  chatsession {
    uuid chatid PK
    timestamptz start_date
    timestamptz end_date
    interval chatduration
    uuid user_account_id FK
    timestamptz created_at
    timestamptz updated_at
    text chat_name
    timestamptz last_message_at
  }
  message {
    uuid messageid PK
    sender_type sender
    text message_content
    timestamptz message_timestamp
    uuid chatid FK
    timestamptz created_at
    text emotion
    uuid client_id
    smallint helpful
    boolean reported
  }
  chat_usage {
    uuid user_id PK, FK
    date day PK
    integer messages
  }
  guest_usage {
    text connection PK
    date day PK
    integer messages
  }
```

**`chatsession`**: one row for each chat of a user

| Column                                   | Type                    | Meaning                                  |
| ---------------------------------------- | ----------------------- | ---------------------------------------- |
| `chatid`                                 | uuid, key               |                                          |
| `user_account_id`                        | uuid to `user_accounts` | Whose chat it is                         |
| `chat_name`                              | text                    | Empty means that the site shows the date |
| `last_message_at`                        | timestamptz             | Sorts the list                           |
| `start_date`, `end_date`, `chatduration` |                         | Left from the first version              |

**`message`**: one row for each message

| Column              | Type                  | Meaning                                                                |
| ------------------- | --------------------- | ---------------------------------------------------------------------- |
| `messageid`         | uuid, key             |                                                                        |
| `chatid`            | uuid to `chatsession` |                                                                        |
| `sender`            | `human` or `bot`      |                                                                        |
| `message_content`   | text                  |                                                                        |
| `message_timestamp` | timestamptz           |                                                                        |
| `emotion`           | text                  | What the AI named, on replies only. Empty for a crisis reply           |
| `client_id`         | uuid                  | Made by the site. Unique in a chat, so a message is never stored twice |
| `helpful`           | 1, -1 or empty        | The person's mark                                                      |
| `reported`          | boolean               |                                                                        |

**`chat_usage`**: messages of each user a day. Deleting chats doesn't reset it.

**`guest_usage`**: messages of each guest connection a day, by a scrambled code.

#### Things people keep

```mermaid
erDiagram
  accTitle: Moods, journal and saved replies
  user ||--o{ moods : "one a day"
  user ||--o{ journal_pages : "writes"
  user ||--o{ saved_replies : "keeps"
  moods {
    uuid user_id PK, FK
    date day PK
    smallint mood
    text source
    timestamptz updated_at
  }
  journal_pages {
    uuid id PK
    uuid user_id FK
    date day
    smallint mood
    text body
    timestamptz created_at
  }
  saved_replies {
    uuid id PK
    uuid user_id FK
    uuid message_id FK
    text body
    text chat_name
    timestamptz created_at
  }
```

```mermaid
erDiagram
  accTitle: Support card and reminders
  user ||--o| support_cards : "makes"
  user ||--o| reminders : "sets"
  support_cards {
    uuid user_id PK, FK
    text[] helps
    text[] avoid
    text who
    text phone
    text note
    timestamptz updated_at
  }
  reminders {
    uuid user_id PK, FK
    boolean is_on
    time at
    smallint[] days
    text purpose
    date last_sent_on
    timestamptz updated_at
  }
```

| Table           | One row for        | Columns                                                                                                       |
| --------------- | ------------------ | ------------------------------------------------------------------------------------------------------------- |
| `moods`         | a person and a day | `mood` 1 to 5 (good, okay, low, worried, upset), `source` (`tap` or `guess`)                                  |
| `journal_pages` | a page             | `day`, `mood` (may be empty), `body` up to 5,000 characters                                                   |
| `saved_replies` | a saved reply      | `body` and `chat_name` are copies, so they stay when the chat is deleted. `message_id` is unique for a person |
| `support_cards` | a person           | `helps`, `avoid`, `who`, `phone`, `note`                                                                      |
| `reminders`     | a person           | `is_on`, `at`, `days` (1 is Monday), `purpose` (`mood`, `journal`, `breathe`), `last_sent_on`                 |

#### What admins look after

```mermaid
erDiagram
  accTitle: Feedback, reports and activity
  user_accounts ||--o{ feedback : "sends"
  auth_users |o--o{ activities : "did"
  feedback {
    uuid feedback_id PK
    text feedback_by
    feedback_type feedback_category
    text feedback_message
    timestamptz timestamp
    uuid user_Id FK
    timestamptz created_at
    varchar feedback_title
    smallint feedback_rating
    text[] topics
    text status
    boolean strong_words
    text reply
    text replied_by
    timestamptz replied_at
    timestamptz reply_seen_at
  }
  reply_reports {
    uuid id PK
    text reason
    text body
    timestamptz created_at
    timestamptz reviewed_at
    text reviewed_by
  }
  activities {
    integer id PK
    uuid user_id FK
    text action_type
    text entity_type
    text entity_id
    text entity_name
    text message
    timestamptz created_at
    text actor_name
  }
```

```mermaid
erDiagram
  accTitle: Support page
  library_items ||--o{ library_opens : "opened a day"
  library_items {
    uuid id PK
    text kind
    text[] topics
    text contact
    text title_en
    text body_en
    boolean live_en
    text title_ms
    text body_ms
    boolean live_ms
    text added_by
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at
    text deleted_by
  }
  library_opens {
    uuid item_id PK, FK
    date day PK
    integer opens
  }
  helplines {
    uuid id PK
    text name
    text about_en
    text about_ms
    text number
    text whatsapp
    smallint opens_minute
    smallint closes_minute
    smallint position
    date checked_on
    text checked_by
  }
```

```mermaid
erDiagram
  accTitle: Settings, chat starters and festivals
  settings {
    boolean only_row PK
    boolean guests_on
    integer guest_daily
    integer user_daily
    integer guest_pool
    boolean paused
    boolean festive_on
    text notice_en
    text notice_ms
    timestamptz protected_until
    timestamptz updated_at
  }
  chat_starters {
    uuid id PK
    text text_en
    text text_ms
    timestamptz created_at
  }
  festive_days {
    text kind PK
    date day PK
    timestamptz checked_at
  }
```

| Table           | What it holds                                                                                                                                                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `feedback`      | `feedback_rating`, `feedback_message`, `feedback_by`, `topics`, `status` (`new`, `read`, `done`), `strong_words`, and `reply`, `replied_by`, `replied_at`, `reply_seen_at`. The title and category columns are left from the first version |
| `reply_reports` | A reported reply: `reason` and a copy of the text. No account is stored, on purpose. `reviewed_at` and `reviewed_by` once it is handled                                                                                                    |
| `library_items` | Resources for the Support page: `kind`, `topics`, `contact`, and a title, text and live switch for each language. `deleted_at` keeps it for 30 days                                                                                        |
| `library_opens` | How often a resource was opened a day. Not by whom                                                                                                                                                                                         |
| `helplines`     | `name`, `about` in both languages, `number`, `whatsapp`, opening hours in minutes after midnight, `position`, and when and by whom it was checked                                                                                          |
| `chat_starters` | Up to six first messages in both languages                                                                                                                                                                                                 |
| `settings`      | Exactly one row: limits, switches, the notice in both languages and the end of protected mode                                                                                                                                              |
| `festive_days`  | The day of each festival                                                                                                                                                                                                                   |
| `activities`    | What admins did: `actor_name`, `action_type`, `entity_type`, `entity_name`, `created_at`                                                                                                                                                   |

#### Counts, health and security

```mermaid
erDiagram
  accTitle: Counts
  daily_totals {
    date day PK
    integer chats
    integer guest_chats
    integer helpful
    integer unhelpful
    integer crisis_replies
  }
  hourly_messages {
    date day PK
    smallint hour PK
    integer users
    integer guests
  }
  rate_hits {
    text key PK
    timestamptz window_start PK
    integer hits
  }
  reply_times {
    bigint id PK
    integer took_ms
    timestamptz created_at
  }
```

```mermaid
erDiagram
  accTitle: Health, security and copies
  health_checks {
    bigint id PK
    text part
    text status
    integer took_ms
    timestamptz checked_at
  }
  security_events {
    bigint id PK
    text kind
    text outcome
    text account_email
    text address
    text place
    integer hits
    timestamptz created_at
    timestamptz last_at
  }
  blocked_addresses {
    text address PK
    text blocked_by
    timestamptz blocked_until
  }
  content_copies {
    bigint id PK
    jsonb content
    timestamptz created_at
  }
```

| Table               | What it holds                                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------------------- |
| `daily_totals`      | Chats, guest chats, helpful and unhelpful marks, and crisis replies a day                                     |
| `hourly_messages`   | Messages of users and of guests in each hour                                                                  |
| `rate_hits`         | Requests in each window of time, by a scrambled key                                                           |
| `health_checks`     | Each check of the website, sign-in, database, AI and email, with status and time taken                        |
| `reply_times`       | Milliseconds until the first words of a reply                                                                 |
| `security_events`   | The attack log: kind, outcome, address, account if known, which function, and how often. Never what was typed |
| `blocked_addresses` | Blocked addresses, by whom and until when                                                                     |
| `content_copies`    | A weekly copy of resources, helplines, chat starters and settings                                             |

#### Files

Profile pictures are in the storage bucket `profile-picture`. Anyone who knows the address of a picture can see it, and the names are random. The server makes each name itself.

### Who can reach the tables

Every table has row level security turned on. The tables added for version 2 have no rules for browsers at all, so only the server functions can reach them. The tables of the first version keep their old rules until the last step of [Releasing Mira](testing-and-operations.md#releasing-mira) removes them.

### Database functions

Work that must be counted exactly or finish as a whole runs inside the database. Only the server may call these.

| Function                                                                         | What it does                                                                               |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `malaysia_day`                                                                   | Today's date in Malaysia                                                                   |
| `use_chat_turn`, `take_guest_turn`, `give_turn_back`                             | Count a message if the limit allows, or give it back                                       |
| `allow_hit`                                                                      | Count a request in a window of time. False once over the limit                             |
| `create_profile`                                                                 | Everything a new user account needs, in one step                                           |
| `accept_invitation`                                                              | Turn an invitation into an admin account                                                   |
| `change_super_admin`, `remove_admin`                                             | One at a time, so that one super admin always stays                                        |
| `delete_auth_user`                                                               | Delete a sign-in with everything below it                                                  |
| `save_mood`                                                                      | A mood a person chose always wins. A guess only moves the day towards the heaviest feeling |
| `delete_all_chats`, `search_chats`                                               | For one person. Deleting all chats keeps moods, journal and saved replies                  |
| `count_message`, `count_total`, `count_open`                                     | Add to the totals                                                                          |
| `dashboard_numbers`, `weekly_numbers`, `mood_totals`, `crisis_replies_this_week` | Numbers for admins. The last two are empty below 10                                        |
| `log_attack`                                                                     | The same attempt from the same place within an hour is one line with a count               |
| `due_reminders`                                                                  | Who gets a reminder now. Marks it as sent at the same time                                 |
| `unused_accounts`                                                                | Accounts unused for two years                                                              |
| `tidy_up`, `copy_content`                                                        | Daily clean-up and weekly copy                                                             |
| `run_job`                                                                        | Calls the `jobs` function with the secret from the vault                                   |

### Scheduled jobs

| Job              | When, in Malaysia | What it does                                                                       |
| ---------------- | ----------------- | ---------------------------------------------------------------------------------- |
| `mira-health`    | Every 5 minutes   | Checks the website, sign-in, database and AI. The mailbox every half hour          |
| `mira-reminders` | Every 15 minutes  | Sends reminders that became due in the last 45 minutes, once a day for each person |
| `mira-daily`     | 12:10am           | Deletes old data and corrects the festival dates                                   |
| `mira-weekly`    | 12:30am on Monday | Copies admin content                                                               |
| `mira-monthly`   | 1am on the 2nd    | Deletes accounts that were warned 30 days ago, then warns other unused accounts    |

The schedule itself is written in UTC. Two older jobs, `update-daily-stats` and an hourly one for invitations, belong to the first version and go with the last step of [Releasing Mira](testing-and-operations.md#releasing-mira).

### How long data is kept

| What                                                        | How long                                                                   |
| ----------------------------------------------------------- | -------------------------------------------------------------------------- |
| Chats, moods, journal, saved replies, support card, choices | Until the person deletes them or the account                               |
| Accounts                                                    | Until deleted. Unused for two years: a warning, then deleted after 30 days |
| Feedback, reported replies, activity log, totals            | 2 years                                                                    |
| Copies of admin content                                     | 90 days                                                                    |
| Deleted resources, attack log                               | 30 days                                                                    |
| Health checks and reply times                               | 7 days                                                                     |
| Blocked addresses                                           | 7 days                                                                     |
| Request counts                                              | 2 days                                                                     |
| Guest counts                                                | Until the next day                                                         |

### Changing the database

1. Make a file with `npx supabase migration new <name>`. Never edit an old one.
2. Write it so that the site of today keeps working.
3. Turn on row level security for a new table, and take the rights away from `anon` and `authenticated`, as in [`revamp_tables.sql`](../supabase/migrations/20261229012816_revamp_tables.sql).
4. Run the server tests against the local database.
5. Update this chapter, and `everything.ts` if the table holds something about a person, so that it is in their download.

## Server API Reference

The server functions that the site calls. The exact types are in [`api.ts`](../supabase/functions/_shared/contract/api.ts). If this chapter and that file differ, the file is right.

### How a call works

Every call is a `POST` to `https://<project>.supabase.co/functions/v1/<function>` with a JSON body. `action` says what to do, and the other fields are its input.

```http
POST /functions/v1/moods
Content-Type: application/json
apikey: <publishable key>
Authorization: Bearer <access token, or the publishable key for a guest>

{ "action": "save", "day": "2027-01-01", "mood": 2 }
```

```json
{ "ok": true }
```

- Only the site's own address may call from a browser. `ALLOWED_ORIGINS` adds others for testing.
- A field the action doesn't know is refused, and so is a wrong type or a text that is too long.
- Lists with pages have 10 entries a page: `{ items, total, page, pageSize }`.
- Days look like `2027-01-01` and are counted in Malaysia. Times are ISO 8601 in UTC.
- Texts in both languages are `{ "en": "...", "ms": "..." }`.

### Who may call

| Level         | Who                                                     |
| ------------- | ------------------------------------------------------- |
| `anyone`      | Everyone, signed in or not                              |
| `signed-in`   | Users and admins                                        |
| `user`        | Users only. Admins are refused                          |
| `admin`       | Any admin who entered the code from their phone         |
| An area       | Admins with that area, and super admins, after the code |
| `super-admin` | Super admins, after the code                            |

### Functions

#### `site` (anyone)

| Action   | Input      | Gives back                                                                             |
| -------- | ---------- | -------------------------------------------------------------------------------------- |
| `state`  |            | Limits, switches, notice, festivals, helplines and chat starters that every page needs |
| `reads`  | `language` | The live resources in that language                                                    |
| `opened` | `id`       | Adds one to the count of a resource                                                    |

#### `account` (anyone)

| Action             | Input                                                                                                                  | Gives back                     |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `signIn`           | `email`, `password`, `robotToken?`                                                                                     | `accessToken`, `refreshToken`  |
| `register`         | `name`, `email`, `password`, `language`, `agreed`, `guessMood`, `look`, `pip`, `effects`, `sceneMoving`, `robotToken?` | `ok`. An email is on its way   |
| `resend`           | `email`                                                                                                                | `ok`, whether or not it exists |
| `reset`            | `email`, `robotToken?`                                                                                                 | `ok`, whether or not it exists |
| `invitation`       | `token`                                                                                                                | `invitedBy`                    |
| `acceptInvitation` | `token`, `name`, `password`, `contact`                                                                                 | `accessToken`, `refreshToken`  |
| `useBackupCode`    | `code`. Needs a sign-in                                                                                                | `ok`. The old phone is removed |

#### `me` (signed in)

| Action            | Input                           | Gives back                                                                 |
| ----------------- | ------------------------------- | -------------------------------------------------------------------------- |
| `get`             |                                 | Name, email, picture, role, areas, choices, reminder, consent, new answers |
| `save`            | `name`, `contact?`              | `ok`. Only admins have a contact                                           |
| `savePreferences` | Any of the choices              | `ok`                                                                       |
| `saveReminder`    | `isOn`, `at`, `days`, `purpose` | `ok`                                                                       |
| `savePicture`     | `webp` in base64                | `picture`                                                                  |
| `removePicture`   |                                 | `ok`                                                                       |
| `changePassword`  | `password`                      | `ok`. Admins need the phone code first                                     |
| `agree`           | `language`, `guessMood`         | `ok`                                                                       |
| `makeBackupCodes` |                                 | Eight `codes`. The old ones stop working. Admins only                      |
| `download`        |                                 | `file` with the person's data                                              |
| `deleteAccount`   |                                 | `ok`. Admins need the phone code first                                     |

#### `chats` (users)

| Action           | Input                                                               | Gives back                                           |
| ---------------- | ------------------------------------------------------------------- | ---------------------------------------------------- |
| `list`           |                                                                     | Up to 500 chats, newest first                        |
| `read`           | `chatId`                                                            | Up to 1,000 messages                                 |
| `rename`         | `chatId`, `name`                                                    | `ok`                                                 |
| `remove`         | `chatId`                                                            | `ok`                                                 |
| `removeAll`      |                                                                     | `ok`                                                 |
| `search`         | `words`                                                             | Up to 50 chats, each with the message that was found |
| `mark`           | `messageId`, `helpful` (1, -1 or null)                              | `ok`                                                 |
| `report`         | `messageId`, `reason` (`harmful`, `wrong`, `misunderstood`, `cold`) | `ok`                                                 |
| `bringGuestChat` | `lines` with their seals                                            | `chatId`                                             |

#### `talk` (guests and users)

Input: `clientId`, `message`, `language`, `chatId?`, and for a guest `guest` with `history`, `agreed` and `robotToken?`. There is no `action`.

The answer is a stream with one JSON object on each line:

| `type`  | Fields                                 | When                                                   |
| ------- | -------------------------------------- | ------------------------------------------------------ |
| `chat`  | `chat`                                 | First, for users                                       |
| `text`  | `text`                                 | For each piece of the reply                            |
| `done`  | `messageId`, `crisis`, `left`, `seal?` | At the end. `left` is how many messages are left today |
| `error` | `code`                                 | Instead of `done`. The message wasn't counted          |

```json
{"type":"chat","chat":{"id":"6b0c...","name":"Bad day at work","lastMessageAt":"2027-01-01T02:00:00Z"}}
{"type":"text","text":"That sounds "}
{"type":"text","text":"heavy. What happened?"}
{"type":"done","messageId":"0f3a...","crisis":false,"left":39}
```

Use a new `clientId` for each message, and the same one when trying the same message again.

#### `moods`, `journal`, `keepsakes` and `feedback` (users)

| Function    | Action     | Input                                    | Gives back                          |
| ----------- | ---------- | ---------------------------------------- | ----------------------------------- |
| `moods`     | `list`     | `from`, `to`, at most 400 days apart     | `day`, `mood`, `source` for each    |
|             | `save`     | `day` up to today, `mood` 1 to 5         | `ok`                                |
| `journal`   | `list`     | `page`                                   | A page of journal pages             |
|             | `save`     | `body`, `mood` or null                   | `ok`                                |
|             | `remove`   | `id`                                     | `ok`                                |
| `keepsakes` | `saved`    |                                          | Saved replies, up to 500            |
|             | `save`     | `messageId`                              | `id`                                |
|             | `remove`   | `id`                                     | `ok`                                |
|             | `card`     |                                          | The support card                    |
|             | `saveCard` | `helps`, `avoid`, `who`, `phone`, `note` | `ok`                                |
| `feedback`  | `send`     | `rating` 1 to 5, `text`, `topics`        | `ok`                                |
|             | `answers`  |                                          | Answers from admins, marked as seen |

#### Admin functions

| Function          | Needs         | Actions                                                                                                                            |
| ----------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `admin-dashboard` | `admin`       | `numbers` (`days` 7, 30 or 90), `weekly`, and `sheet` (`days`, `kind`) for super admins only                                       |
| `admin-users`     | `users`       | `list` (`page`, `search`), `remove` (`id`)                                                                                         |
| `admin-feedback`  | `feedback`    | `list` (`page`, `search`, `status?`), `setStatus` (`id`, `status`, `was`), `reply` (`id`, `text`), `remove`, `reports`, `review`   |
| `admin-resources` | `resources`   | `list`, `save`, `remove`, `deleted`, `restore`, `opens`, `helplines`, `saveHelpline`, `markChecked`, `addStarter`, `removeStarter` |
| `admin-health`    | `health`      | `get`                                                                                                                              |
| `admin-team`      | `super-admin` | `list`, `invite` (`email`, `areas`), `renewLink`, `cancelInvite`, `saveAreas`, `setSuper`, `remove`, `activity`                    |
| `admin-security`  | `super-admin` | `list`, `yesterday`, `block` (`address`), `unblock`, `protect` (`on`)                                                              |
| `admin-settings`  | `super-admin` | `get`, `save`                                                                                                                      |

Changes that two admins could make at once send along what the admin saw, as `updatedAt` or `was`. If it has changed since, the answer is `changed_meanwhile` and nothing is saved.

#### `jobs` (the database only)

Needs the header `x-jobs-secret`. `action` is `health`, `reminders`, `daily`, `weekly` or `monthly`. See [Scheduled jobs](#scheduled-jobs).

### Limits

| What                                         | How often                  | Code when passed |
| -------------------------------------------- | -------------------------- | ---------------- |
| Any request, for one person or connection    | 180 a minute               | `too_many_tries` |
| Wrong passwords, for one account and address | 8 in 15 minutes            | `too_many_tries` |
| Sign-up and password emails, for one address | 3 an hour                  | `too_many_tries` |
| Backup codes                                 | 5 an hour                  | `too_many_tries` |
| Feedback                                     | 5 an hour                  | `too_many_tries` |
| Download of one's own data                   | 3 a day                    | `too_many_tries` |
| Messages of a user                           | 40 a day, set in Settings  | `daily_limit`    |
| Messages of a guest                          | 10 a day, set in Settings  | `guest_limit`    |
| Messages of all guests                       | 200 a day, set in Settings | `mira_busy`      |

A window starts at a fixed time, not at the first request. Two bursts on either side of it can briefly pass more.

### Errors

A failed call answers with a status and a code. `field` names the box on the form, if there is one.

```json
{ "code": "email_taken", "field": "email" }
```

| Status | Codes                                                                                       |
| ------ | ------------------------------------------------------------------------------------------- |
| 400    | Every code that isn't below, such as `required`, `too_long`, `not_valid` or `weak_password` |
| 401    | `sign_in_needed`, `wrong_login`                                                             |
| 403    | `no_access`, `code_needed`, `guests_off`, `sign_ups_paused`, `robot_check_failed`           |
| 404    | `not_found`                                                                                 |
| 409    | `changed_meanwhile`                                                                         |
| 429    | `too_many_tries`, `daily_limit`, `guest_limit`                                              |
| 500    | `unknown`                                                                                   |
| 502    | `email_not_sent`                                                                            |
| 503    | `mira_busy`, `paused`                                                                       |

`talk` starts its stream before it knows whether the reply will work, so most of its failures arrive as an `error` line with status 200.

All codes are in [`error-codes.ts`](../supabase/functions/_shared/contract/error-codes.ts), and the sentences people see in [`messages.ts`](../src/shared/errors/messages.ts). `offline`, `timed_out` and `not_the_same` are made by the site itself.

### Adding an action

1. Add its input and output to `api.ts`.
2. Add it to its function with a check for each field. The types refuse a missing one.
3. Call it in the site with `useServer` to read or `useChange` to change.
4. Add a row to `tests/server/access.test.ts`, so that every kind of person is tried.
5. If it can fail in a new way, add a code and a sentence in both languages.

## Security and Privacy

What Mira protects, from whom, and how. What to do when something does go wrong is in the [Data Breach Response Plan](testing-and-operations.md#data-breach-response-plan).

### What needs protecting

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

### Who can do what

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

### Threats and controls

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

### Secrets

| Secret                                                              | Where it is kept                   |
| ------------------------------------------------------------------- | ---------------------------------- |
| Supabase secret key                                                 | Given to the functions by Supabase |
| Cloudflare token, mailbox password, jobs secret, robot check secret | Supabase function secrets          |
| Jobs secret, for the schedule                                       | The database vault as well         |
| Supabase publishable key                                            | The site. It is meant to be public |

Never put a secret in the code, a document, a pull request or a chat. If one gets out, make a new one and switch the old one off. See [Data Breach Response Plan](testing-and-operations.md#data-breach-response-plan).

### Privacy by design

- **Only what is needed.** A name, an email and a password. No phone number, birthday or place.
- **Consent first.** The terms and the privacy notice, in both languages, before an account or a guest chat. Mood guesses are a separate choice and start switched off. When the text changes, people are asked again.
- **Little leaves Mira.** The AI gets the latest messages and the reply style, without the name or email of the account. People may still type names themselves.
- **Totals, not people.** Admins see counts. Mood totals need 10 people, and anyone can leave them.
- **Logs without words.** Names of errors and codes only.
- **An end date.** See [How long data is kept](#how-long-data-is-kept).

### What the PDPA asks for

| The PDPA asks for                | Where it is in Mira                                                                                                                     |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| A notice in Malay and English    | [`legal/content`](../src/features/legal/content), on the site and as PDFs                                                               |
| Clear consent for sensitive data | Before sign-up and before the first guest message, recorded with version and date                                                       |
| Data given only to those named   | Supabase, Cloudflare, Vercel and Google are named in the notice, with the transfer outside Malaysia                                     |
| Security                         | This chapter                                                                                                                            |
| Kept no longer than needed       | Clean-up every day                                                                                                                      |
| Correct data                     | People change their own name and picture, and write to the address in the notice for the rest                                           |
| Access to one's own data         | Download in Profile, and by email within 21 days                                                                                        |
| Report of a leak                 | [Data Breach Response Plan](testing-and-operations.md#data-breach-response-plan): 72 hours for the Commissioner, then 7 days for people |

This is a reading by the makers of Mira, not legal advice. The notice, the terms and this list still need a check by someone who knows the law.

### Reporting a weakness

Write to supportmira5@gmail.com. Please don't open a public issue, and don't look at other people's data to prove it.

### Privacy risk assessment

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

If something does go wrong, follow [Data Breach Response Plan](testing-and-operations.md#data-breach-response-plan).

## Design Decisions

| Decision                                               | Why                                                                                                                                    | What it costs                                                  |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| All data goes through server functions                 | One place checks access, limits and input. In the first version, browsers reached tables directly and every rule had to be right twice | One more step on each request                                  |
| A hosted AI model instead of Mira's own                | The first models ran on one computer and needed a paid server to be online. Cloudflare has a free daily amount                         | A daily limit, and messages leave Mira                         |
| One AI call for emotion and reply                      | Half the calls. Works in Malay too. The first version used a separate model for emotions in English                                    | The emotion is as good as the model's guess                    |
| A word list before the AI, and the AI as a second look | The list is instant and works when the AI is down. The AI understands meaning                                                          | The list needs care, mainly the Malay part                     |
| Admins can't open chats                                | Trust. Nothing an admin does needs it. Reported replies come one at a time                                                             | Problems can only be found through reports and totals          |
| Guests aren't saved, not even as hidden accounts       | The most private choice, and nothing to clean up                                                                                       | The site has to carry the chat                                 |
| Errors are codes                                       | The same failure reads well in both languages, and nothing technical reaches people                                                    | A new failure needs a code and two sentences                   |
| Soft limits by free allowance, set in Settings         | Super admins can react without a release                                                                                               | The estimate of 600 replies a day has to be kept right by hand |
| Gmail instead of an email service                      | Free, and works without a domain                                                                                                       | About 500 emails a day, and some land in spam                  |
