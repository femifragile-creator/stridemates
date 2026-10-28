# Stridemates

Find your stride. Find your people.

A mobile app (iOS and Android, built with React Native and Expo) that connects people nearby for walking, running, cycling, hiking and other movement. Members use aliases and illustrated avatars, never photos or real names. Location is a neighbourhood, never GPS.

This first version covers the core journey from the product plan: sign up, build a Stride Profile, browse the feed, join a meetup, chat once confirmed, find each other on the day with a colour and symbol pair and a session code, check in, rate the experience, earn badges, and join or start a Stride Group.

## Try it now (demo mode, no setup)

With no Supabase keys, the app runs on built-in sample data for Bodija, Ibadan. Verification codes are not sent; any 6 digits work. Buttons marked "Demo only" let one person walk through the whole journey, for example approving their own join request or jumping to meetup time.

1. Install Node.js (version 20 or newer) from nodejs.org.
2. Install the free **Expo Go** app on your phone.
3. In this folder, run:
   ```
   npm install
   npx expo start
   ```
4. Scan the QR code with your phone camera (iPhone) or with Expo Go (Android).

To try it in a web browser instead, press `w` after `npx expo start`.

## Going live with Supabase

Supabase provides the database, sign-in, chat updates and storage. The free tier is enough for a beta.

1. Create a project at supabase.com. Pick the region closest to Nigeria that is offered.
2. Open **SQL Editor** and run, in order:
   - `supabase/migrations/0001_stridemates.sql` (tables, security rules, all server logic)
   - `supabase/seed.sql` (the launch neighbourhoods in Ibadan, Lagos and Abuja)
3. **Authentication, then Providers:**
   - Email: turn on. Under **Email Templates**, edit both "Confirm signup" and "Magic Link" so they send the 6-digit code: include `{{ .Token }}` in each message.
   - Phone: turn on and connect an SMS provider (Twilio, MessageBird, Vonage or Textlocal). This is the part that costs money per text.
   - Under **Authentication, then Settings**, keep "Confirm email" on.
4. Copy `.env.example` to `.env` and fill in the Project URL and the anon (public) key from **Project Settings, then API**.
5. Restart `npx expo start`. The Demo badge disappears and the app uses your real data.
6. **Group housekeeping:** under **Database, then Extensions**, enable `pg_cron`, then run this once in the SQL Editor so idle groups get their 90-day nudge and 120-day rest:
   ```sql
   select cron.schedule('stride-groups-daily', '0 3 * * *', 'select public.refresh_group_states()');
   ```
7. **Moderators:** to make someone a moderator, run
   `update profiles set is_moderator = true where alias = 'TheirAlias';`

## How the rules are enforced

The important rules live in the database, so they hold even if someone tampers with the app:

| Rule | Where |
| --- | --- |
| Email and phone both verified before a profile can exist | `profiles` insert policy |
| Email and phone never visible to other members | Kept only in Supabase Auth; profiles expose alias, avatar and stats only |
| New members hold one meetup at a time until their first completed meetup | `request_to_join` |
| Session code and colour pair only visible to confirmed members | `meetup_secrets` policy |
| Chat only readable and writable by confirmed members | `messages` policies |
| Check-in opens an hour before start | `check_in` |
| One experience rating per person, only after checking in | `rate_meetup` |
| A good rating counts for everyone who checked in, except the rater | `profile_badges` |
| Only members with a completed meetup can start a Stride Group | `create_group` |
| Groups: nudge at 90 idle days, archive at 120, any check-in wakes them | `refresh_group_states`, `group_check_in` |
| Urgent reports (sexual harassment, physical threat, theft) suspend at once | `file_report` |
| Upheld minor offences: warning, then 14-day suspension, then deletion | `resolve_report` |
| Deleted accounts: email and phone stored as one-way hashes and blocked from sign-up | `delete_account_and_ban`, `block_banned_identities` |
| You can only report people you have actually met through the app | `file_report` |

The same rules are mirrored in `src/lib/rules.ts` for the demo mode and for instant feedback in the app.

## Checks

- `npm test`: the business rules (feed ranking, limits, badges, offence ladder, contact detail filter).
- `npm run typecheck`: TypeScript.
- `supabase/tests/run-local.sh`: 14 end-to-end security checks against a real Postgres database (needs `psql`; set `PGHOST` and `PGPORT`).

## Project layout

```
src/app/            screens (Expo Router: each file is a screen)
  (tabs)/           Feed, Groups, Me
  meetup/[id]/      meetup detail, join, chat, meetup day, rate, report, done
src/components/     shared UI: buttons, pills, avatars, icons, meetup card
src/lib/            theme, rules, areas, formatting, session
src/lib/api/        demo.ts (sample data) and supabase.ts (live), same interface
supabase/           database migration, area seed, tests
```

## Neighbourhoods

The launch list is in `src/lib/areas.ts`. The coordinates are approximate neighbourhood centres, used only to rank meetups by distance between areas. Please check them before launch. After editing, regenerate the database list with `node scripts/gen-seed.ts` and run `supabase/seed.sql` again. Meetups within 15 km show in someone's feed; change `FEED_RADIUS_KM` in `src/lib/rules.ts` and the `15` in the `feed` function together.

## Not built yet

- Push notifications (the daily "Striders are moving today" reminder, join approvals). Needs `expo-notifications` and a development build.
- Stride Group chat screen and group join approvals for organisers (the database side is ready).
- Organiser tools to edit or cancel a meetup.
- A moderator screen for reviewing reports (moderators can use the SQL functions meanwhile).
- The gym and facilities directory.
- App Store and Google Play publishing (with EAS Build), app icon and splash artwork, privacy policy and terms. Nigeria's data protection law (NDPA) applies because phone numbers are stored.
