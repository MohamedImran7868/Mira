# Putting a new version live

## The first time, for the 2026 rebuild

The old site keeps working until step 4, and each step before that can be undone.

1. **Add the tables.** Done on 29 December 2026. Apply the three migrations that start with `20261229`. They add to what is there, so the old site doesn't notice. To undo them, run `supabase/rollback/revamp.sql`.
2. **Set the secrets** in Supabase, under Edge Functions, Secrets:

   | Name                                            | What it is                                                                         | Needed      |
   | ----------------------------------------------- | ---------------------------------------------------------------------------------- | ----------- |
   | `SITE_URL`                                      | The address people visit, without a slash at the end                               | Yes         |
   | `ALLOWED_ORIGINS`                               | `http://localhost:5173`, so that branches can be tested on your computer. Set once | For testing |
   | `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | The AI                                                                             | Already set |
   | `JOBS_SECRET`                                   | A long random text of your own                                                     | Yes         |
   | `EMAIL_ADDRESS`, `EMAIL_PASSWORD`               | Mira's Gmail address and its app password. See [Emails](emails.md)                 | For emails  |
   | `TURNSTILE_SECRET_KEY`                          | The robot check                                                                    | Recommended |

   Then add the same `JOBS_SECRET` to the database vault as `jobs_secret`, and the address of the `jobs` function as `jobs_url`. Until then, reminders and clean-up don't run.

3. **Deploy the functions.** Done on 29 December 2026. Each live function loads its code from this repository at one fixed commit, so a change needs a new deploy. To deploy, use `npx supabase functions deploy --project-ref <ref>`. Their names differ from the old ones, so both sets work side by side. In Supabase, under Authentication:
   - add the site's address and `/**` to the redirect addresses
   - copy the two emails from `supabase/emails`
   - set email links to stop working after 3,000 seconds
   - turn on the authenticator app (TOTP) as a second step

   Try everything on the preview site.

4. **Merge the pull request.** Vercel puts the new site online.
5. **Close the old ways in**, after a few days without problems. Run `supabase/after-launch/close_old_ways.sql` and delete the old functions. The old site stops working for good, so do this last.

Every admin then connects a code app at their next sign-in. Super admins should do it first and keep their backup codes somewhere safe.

## Every time after that

1. Open a pull request and wait for the checks.
2. Try the branch on your computer: run `npm run dev` and open http://localhost:5173. It uses the live server and database, so use a test account. Changes to functions or migrations only show there once they are live.
3. If it has a new migration, apply it before merging. Write migrations so that the site of today keeps working with them.
4. Deploy the functions that changed, then merge.

`npx supabase db push` doesn't know that the live project already has the first migration. Before its first use, run `npx supabase migration repair --status applied 20250401000000`.

If something breaks, choose the last good version in Vercel under Deployments and press Promote.

## Check now and then

- **Every month:** the Health page, waiting updates of the database in Supabase, and the phone numbers of the helplines. The Resources page reminds you.
- **Every three months:** make a copy of the database with `npx supabase db dump` and restore it on your computer. The free plan keeps no backups.
