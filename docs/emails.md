# Email Setup Guide

Mira sends emails from its own free Gmail account, `supportmira5@gmail.com`, in two ways. The privacy notice and terms give the same address for questions, so check its inbox often.

- **Supabase** sends the sign-up and password emails.
- **Mira's functions** send admin invitations, reminders and the warning before an unused account is deleted.

Both sign in to Gmail with an app password. Never write that password in the code, a note or a chat.

## Setting it up

1. Make a Google account only for Mira. Turn on 2-Step Verification, then make an app password at [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords).
2. In Supabase, under Authentication, Emails, SMTP Settings, turn on custom SMTP:

   | Field        | Value                            |
   | ------------ | -------------------------------- |
   | Sender email | the Gmail address                |
   | Sender name  | `Mira`                           |
   | Host         | `smtp.gmail.com`                 |
   | Port         | `465`                            |
   | Username     | the Gmail address                |
   | Password     | the app password, without spaces |

3. Under Authentication, Emails, Templates, copy in `supabase/emails/confirm.html` and `supabase/emails/reset.html`. The subjects are in `supabase/config.toml`.
4. Under Authentication, URL Configuration, set the site's address, and add it with `/**` to the redirect addresses.
5. Under Edge Functions, Secrets, add `EMAIL_ADDRESS` and `EMAIL_PASSWORD` with the same address and app password.

The Health page signs in to the mailbox every half hour and says if that stops working.

## Limits

- Gmail sends to about 500 people a day. After that, nothing goes out until the next day.
- Supabase sends at most 30 emails an hour. Change it under Authentication, Rate Limits.
- Some emails may land in spam, because the address is not Mira's own domain.
- Changing the Google password also ends the app password. Make a new one and put it in both places.

## Moving to another service

Set `EMAIL_SERVER` to its address, such as `smtp.example.com:465`, and change the address and password in both places. Functions can't use ports 25 and 587. Then change the name in the privacy notice and run `npm run legal`.
