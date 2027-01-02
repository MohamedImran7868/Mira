# Database Design

Postgres 15 on Supabase, in Singapore. Every change to it is a file in [`supabase/migrations`](../supabase/migrations), in order. This page explains the structure. The files are the exact truth.

## Words that may surprise you

- A user account has the role `student`, and its chats belong to a row in `students`. The word is left from the first version. People never see it.
- Some old columns have capitals, such as `"userID"` and `"user_Id"`, and need quotes in SQL. New ones don't.
- `resources` and `statistics_history` belong to the first version. Nothing uses them now, and the last step of [Release Guide](going-live.md) removes them.

## Relationships

```mermaid
erDiagram
  accTitle: How the tables are linked
  auth_users ||--o| user : "is"
  user ||--o| students : "user account"
  user ||--o| admin : "admin account"
  students ||--o{ chatsession : "has"
  chatsession ||--o{ message : "holds"
  students ||--o{ feedback : "sends"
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

## Tables

### People

```mermaid
erDiagram
  accTitle: Accounts and admins
  auth_users ||--o| user : "is"
  user ||--o| students : "user account"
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
  students {
    uuid studentid PK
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
| `role`                     | `admin` or `student` | Which kind of account                                  |
| `isProfile_set`            | `set` or `not set`   | Left from the first version. Always `set` now          |
| `unused_warned_at`         | timestamptz          | When the warning about an unused account was sent      |
| `created_at`, `updated_at` | timestamptz          |                                                        |

**`students`**: what makes an account a user account

| Column      | Type                           | Meaning                                       |
| ----------- | ------------------------------ | --------------------------------------------- |
| `studentid` | uuid, key                      | Chats and feedback point here                 |
| `userID`    | uuid to `user`                 |                                               |
| `id`        | text, may be empty             | A student number in the first version. Unused |
| `status`    | `active`, `pending`, `deleted` | Always `active` for new accounts              |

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

### Chats

```mermaid
erDiagram
  accTitle: Chats, messages and daily use
  students ||--o{ chatsession : "has"
  chatsession ||--o{ message : "holds"
  auth_users ||--o{ chat_usage : "counted a day"
  chatsession {
    uuid chatid PK
    timestamptz start_date
    timestamptz end_date
    interval chatduration
    uuid studentid FK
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

| Column                                   | Type               | Meaning                                  |
| ---------------------------------------- | ------------------ | ---------------------------------------- |
| `chatid`                                 | uuid, key          |                                          |
| `studentid`                              | uuid to `students` | Whose chat it is                         |
| `chat_name`                              | text               | Empty means that the site shows the date |
| `last_message_at`                        | timestamptz        | Sorts the list                           |
| `start_date`, `end_date`, `chatduration` |                    | Left from the first version              |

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

### Things people keep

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

### What admins look after

```mermaid
erDiagram
  accTitle: Feedback, reports and activity
  students ||--o{ feedback : "sends"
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

### Counts, health and security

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

### Files

Profile pictures are in the storage bucket `profile-picture`. Anyone who knows the address of a picture can see it, and the names are random. The server makes each name itself.

## Who can reach the tables

Every table has row level security turned on. The tables added for version 2 have no rules for browsers at all, so only the server functions can reach them. The tables of the first version keep their old rules until the last step of [Release Guide](going-live.md) removes them.

## Database functions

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

## Scheduled jobs

| Job              | When, in Malaysia | What it does                                                                       |
| ---------------- | ----------------- | ---------------------------------------------------------------------------------- |
| `mira-health`    | Every 5 minutes   | Checks the website, sign-in, database and AI. The mailbox every half hour          |
| `mira-reminders` | Every 15 minutes  | Sends reminders that became due in the last 45 minutes, once a day for each person |
| `mira-daily`     | 12:10am           | Deletes old data and corrects the festival dates                                   |
| `mira-weekly`    | 12:30am on Monday | Copies admin content                                                               |
| `mira-monthly`   | 1am on the 2nd    | Deletes accounts that were warned 30 days ago, then warns other unused accounts    |

The schedule itself is written in UTC. Two older jobs, `update-daily-stats` and an hourly one for invitations, belong to the first version and go with the last step of [Release Guide](going-live.md).

## How long data is kept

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

## Changing the database

1. Make a file with `npx supabase migration new <name>`. Never edit an old one.
2. Write it so that the site of today keeps working.
3. Turn on row level security for a new table, and take the rights away from `anon` and `authenticated`, as in [`revamp_tables.sql`](../supabase/migrations/20261229012816_revamp_tables.sql).
4. Run the server tests against the local database.
5. Update this page, and `everything.ts` if the table holds something about a person, so that it is in their download.
