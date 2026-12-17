# Turning on accounts (sign-in, member codes, admin panel)

The app works without this: everything stays on the device. Once these steps are
done, people sign in with email or Google, each gets a member code (like
`DP-7KQ2MX`), their data is the same on the website and the phone, and you see
everyone in the admin panel at `/admin`.

Supabase's free plan is enough for this.

## 1. Create the project

1. Go to supabase.com, sign up, and choose **New project**. Pick the Mumbai (ap-south-1) region.
2. When it's ready, open **SQL Editor → New query**, paste all of `supabase/schema.sql`, and choose **Run**.

## 2. Connect the apps

In Supabase, open **Project Settings → API** (or **Connect**). Copy the **Project URL** and the
**publishable** key (on older projects it's called the **anon public** key).
Never use the `service_role` or secret key in the apps.

- Web: open `.env.local` in Notepad and add:
  ```
  NEXT_PUBLIC_SUPABASE_URL=...
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
  ```
- Phone: create `mobile/.env.local` with the same two values:
  ```
  EXPO_PUBLIC_SUPABASE_URL=...
  EXPO_PUBLIC_SUPABASE_KEY=...
  ```

Restart both dev servers (`npm run dev`, and `npx expo start` in `mobile`).

## 3. Sign-in settings

In **Authentication**:

- **Sign In / Providers → Email**: for testing, turn off **Confirm email**. Supabase's built-in
  mailer only sends a few emails an hour. Before a public launch, turn it back on and add your own
  SMTP (Brevo, Resend and others have free tiers).
- **URL Configuration**:
  - Site URL: `http://localhost:3000` (later, your real web address).
  - Redirect URLs: add `http://localhost:3000/**` and `exp://**` (the second is for Expo Go on the phone).

## 4. Google sign-in (optional)

1. Go to console.cloud.google.com → **APIs & Services → OAuth consent screen**. Set it up as
   **External** with the app name and your email.
2. **Credentials → Create credentials → OAuth client ID → Web application**.
   Under **Authorized redirect URIs**, add the callback URL that Supabase shows under
   **Authentication → Sign In / Providers → Google** (it looks like `https://<project>.supabase.co/auth/v1/callback`).
3. Paste the Google **Client ID** and **Client secret** into that Supabase Google provider and turn it on.

Until this is done, the Google button says Google sign-in isn't switched on yet.

## 5. Make yourself the admin

Sign up in the app first. Then run this in the SQL Editor, with your own email:

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'your-email@example.com';
```

Reload the app. **My account** now shows **Admin panel**, which opens `/admin`. There you can:

- search by member code, name or email
- see each person's sign-ins, setup and last 14 days
- download a CSV

## Privacy

People agree to a clear notice before anything is saved: they're 18+, their health details and
logs are stored, and the admin can see them. India's Digital Personal Data Protection Act 2023
expects this consent, data used only for the stated purpose, and deletion on request. To delete
someone, open **Authentication → Users** in Supabase and delete the user. Their profile, data and
sign-ins are removed with them.
