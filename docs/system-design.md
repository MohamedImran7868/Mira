# System Design

How Mira is put together and why. For details of one part, see [Database Design](database.md), [Server API Reference](api.md) and [Security and Privacy](security.md).

## The whole system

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
| Tests       | Vitest, Playwright, axe                       | See [Test Plan and Results](testing.md)                                                      |

## The site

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

## The server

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

## Main flows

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

### Scheduled jobs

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

Postgres runs the schedule and calls the `jobs` function with a secret from its vault. The times are in [Database Design](database.md#scheduled-jobs). Without the secret the jobs do nothing.

## Design decisions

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
| `student` stays in the database                        | Renaming would have broken the old site while both ran side by side                                                                    | A word to explain, once, in [Database Design](database.md)     |
| Gmail instead of an email service                      | Free, and works without a domain                                                                                                       | About 500 emails a day, and some land in spam                  |
