# Putting the website online

Work through these in order. Steps 1 to 4 cost nothing and give you a working site. Step 5 is the only paid part apart from a domain.

## 1. The database (done)

The live project is **shiksha-classes** in Supabase, on the free plan in Mumbai. Its tables, access rules and the `send-sms` function were set up on 23 December 2026. It has no demo students.

Its [dashboard](https://supabase.com/dashboard/project/vdgkymdzgwenqhpxoobp) is where the steps below happen. When a later version adds a file to `supabase/migrations`, apply it from your computer:

```sh
npx supabase login
npx supabase link --project-ref vdgkymdzgwenqhpxoobp
npx supabase db push
```

**Do not run `supabase config push`.** The local config has demo phone numbers with a fixed login code, which must never reach the live site.

## 2. Set up login

In the Supabase dashboard, under **Authentication**:

1. **Sign In / Providers:** switch Email off and Phone on. If it asks for an SMS provider, type any placeholder values: step 5 replaces it.
2. **Hooks:** add a **Before User Created** hook of the Postgres type, and choose the function `hook_before_user_created`. It refuses unknown numbers before any SMS is paid for.
3. In the phone settings, set the code to 6 digits and its expiry to 600 seconds.

Then add the admin in the **SQL Editor**, with the real number, starting with 91:

```sql
insert into public.admins (phone, name) values ('91XXXXXXXXXX', 'Name');
```

Only the numbers in `admins` can manage the site. The website itself cannot add one.

To try the site before buying SMS, add your own number under the phone provider's **test phone numbers**, with a code you choose. Remove it before you add real students.

## 3. Put the website online

1. In [Cloudflare](https://dash.cloudflare.com), go to **Workers & Pages**, create an application and connect this GitHub repository.
2. Build command: `npm run build`. Deploy command: `npx wrangler deploy`.

The database address and publishable key are already in `.env.production`, so there are no variables to add.

After this, every merge into `main` updates the site. In Supabase, set **Authentication, URL Configuration, Site URL** to the website's address.

## 4. Fill it in

Log in as the admin, then:

1. **Batches and timings:** add the six batches with their monthly fees.
2. **Settings:** write the public page's text and contact details.
3. **Students, Import from Excel:** download the empty sheet, fill it in and paste it back.
4. **Fees, Create monthly fees:** add the first month.

## 5. Turn on SMS codes

1. Create a [2Factor](https://2factor.in) account and add a small balance. Its site lists SMS OTP at ₹0.16 each (checked 22 December 2026). Ask whether your account can use its default OTP template, or whether you need your own DLT registration first, and what that costs.
2. In Supabase, under **Authentication, Hooks**, add a **Send SMS** hook of the HTTPS type with the URL `https://vdgkymdzgwenqhpxoobp.supabase.co/functions/v1/send-sms`, and copy the secret it generates.
3. Then:

   ```sh
   npx supabase secrets set SEND_SMS_HOOK_SECRET='v1,whsec_...' TWOFACTOR_API_KEY='...'
   ```

   If 2Factor gives you a named template, also set `TWOFACTOR_TEMPLATE`.
4. Under **Authentication, Rate Limits**, raise the SMS limit before inviting parents. The local default is 30 an hour, which would block most of 300 parents on the first day. Inviting one batch at a time also helps.
5. Log in with a real parent's number to check that the SMS arrives.

## 6. Domain (optional)

Buy the name anywhere, then add it to the Worker in Cloudflare under **Settings, Domains & Routes**.

## Looking after it

- **Backup every week** from **Settings and backup**. The free plan has no automatic backups. To restore into an empty database, see the top of [`scripts/restore.mjs`](../scripts/restore.mjs). Keep your own copies of uploaded files.
- **A free Supabase project pauses after a week without use.** Daily use keeps it awake. After a long holiday, open the Supabase dashboard and resume it.
- **Space:** the free plan has 500 MB for records and 1 GB for files. In a test with 300 students, two years of daily attendance and fees took about 53 MB. Files fill up first, so use links for big books.
- **A parent changes number:** edit the student. The old number loses access at once.
