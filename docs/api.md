# Server API Reference

The server functions that the site calls. The exact types are in [`api.ts`](../supabase/functions/_shared/contract/api.ts). If this page and that file differ, the file is right.

## How a call works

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

## Who may call

| Level         | Who                                                     |
| ------------- | ------------------------------------------------------- |
| `anyone`      | Everyone, signed in or not                              |
| `signed-in`   | Users and admins                                        |
| `user`        | Users only. Admins are refused                          |
| `admin`       | Any admin who entered the code from their phone         |
| An area       | Admins with that area, and super admins, after the code |
| `super-admin` | Super admins, after the code                            |

## Functions

### `site` (anyone)

| Action   | Input      | Gives back                                                                             |
| -------- | ---------- | -------------------------------------------------------------------------------------- |
| `state`  |            | Limits, switches, notice, festivals, helplines and chat starters that every page needs |
| `reads`  | `language` | The live resources in that language                                                    |
| `opened` | `id`       | Adds one to the count of a resource                                                    |

### `account` (anyone)

| Action             | Input                                                                                                                  | Gives back                     |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `signIn`           | `email`, `password`, `robotToken?`                                                                                     | `accessToken`, `refreshToken`  |
| `register`         | `name`, `email`, `password`, `language`, `agreed`, `guessMood`, `look`, `pip`, `effects`, `sceneMoving`, `robotToken?` | `ok`. An email is on its way   |
| `resend`           | `email`                                                                                                                | `ok`, whether or not it exists |
| `reset`            | `email`, `robotToken?`                                                                                                 | `ok`, whether or not it exists |
| `invitation`       | `token`                                                                                                                | `invitedBy`                    |
| `acceptInvitation` | `token`, `name`, `password`, `contact`                                                                                 | `accessToken`, `refreshToken`  |
| `useBackupCode`    | `code`. Needs a sign-in                                                                                                | `ok`. The old phone is removed |

### `me` (signed in)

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

### `chats` (users)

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

### `talk` (guests and users)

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

### `moods`, `journal`, `keepsakes` and `feedback` (users)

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

### Admin functions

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

### `jobs` (the database only)

Needs the header `x-jobs-secret`. `action` is `health`, `reminders`, `daily`, `weekly` or `monthly`. See [Scheduled jobs](database.md#scheduled-jobs).

## Limits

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

## Errors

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

## Adding an action

1. Add its input and output to `api.ts`.
2. Add it to its function with a check for each field. The types refuse a missing one.
3. Call it in the site with `useServer` to read or `useChange` to change.
4. Add a row to `tests/server/access.test.ts`, so that every kind of person is tried.
5. If it can fail in a new way, add a code and a sentence in both languages.
