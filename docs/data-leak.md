# Data Breach Response Plan

Follow this when a key, an account or people's data may be in the wrong hands. Keep a list of what you did and when.

This is a working draft and not legal advice. The time limits come from Malaysia's Personal Data Protection Act, as changed in 2024. Check the Commissioner's current guideline at [pdp.gov.my](https://www.pdp.gov.my).

## In the first hour

1. **Stop it.**
   - An admin's account: remove them under Admins.
   - Many attempts from one address: block it on the Security page. For many addresses, press Protect the site.
   - A leaked key: make a new one in Supabase, Cloudflare or the Google account of the mailbox, put it in the function secrets, then switch the old one off.
   - If you can't tell yet: pause Mira in Settings. Get help now keeps working.
2. **Keep the evidence.** Save the Security page, the activity log and the Supabase logs. Free logs disappear after a day.
3. **Write down** when it began, when you noticed, which data, and about how many people.

## Within 72 hours

Tell the Personal Data Protection Commissioner if people may be harmed or if many people are affected. Chats, moods and journals are about health, so assume that they count. You can add missing details later.

## Within 7 days after telling the Commissioner

Tell the people affected, if they may be seriously harmed. Say in plain words:

- what happened and when
- which of their data it was
- what you have done
- what they can do, such as changing a password they also use elsewhere
- how to reach you

Don't write in the subject or the preview of the email that they use a mental health service. Someone else may see their screen.

## Afterwards

Find the cause, close it, add a test that would have caught it, and update this page.
