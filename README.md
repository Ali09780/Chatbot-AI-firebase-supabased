This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Use Node.js 26.x. The Firebase dependency tree requires a recent Node runtime;
`package.json` pins the deployment major to Vercel's supported 26.x runtime.

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Google sign-in

Enable the Google provider in Firebase Console under **Authentication >
Sign-in method** and add the application domain to Firebase Authentication's
authorized domains. Set `NEXT_PUBLIC_FIREBASE_API_KEY`,
`NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, and
`NEXT_PUBLIC_FIREBASE_APP_ID` from the existing Firebase web app configuration.
They should match `FIREBASE_WEB_API_KEY`, `FIREBASE_AUTH_DOMAIN`,
`FIREBASE_PROJECT_ID`, and `FIREBASE_APP_ID`, respectively.
These values are public Firebase client configuration, not Admin credentials.
Keep `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and
`FIREBASE_PRIVATE_KEY` server-only for Firebase Admin.

Google sign-in opens Firebase's Google popup, sends the resulting Firebase ID
token to the existing NextAuth credentials provider, and verifies it with
<<<<<<< HEAD
Firebase Admin before creating the NextAuth session. User roles are read from
the selected server-side database; new Google profiles receive the `user`
role, while existing roles and permissions are preserved. The dashboard checks
the active server-side session before rendering and chooses the appropriate
view from that role.
=======
Firebase Admin before creating the NextAuth session. Firestore roles are read
server-side; new Google profiles receive the `user` role, while existing roles
and permissions are preserved. The dashboard checks the active server-side
session before rendering and chooses the appropriate view from that role.
>>>>>>> publish-firestore-supabase
Unauthenticated visitors are redirected to `/login`.

Email/password signup creates the Firebase account and then signs the new user
in through NextAuth before redirecting to the dashboard. Existing users can sign
in from `/login`; if credentials are rejected, the page directs new users to
sign up.

To test Google sign-in locally, start the app with `npm run dev`, open
`http://localhost:3000/login`, and select **Continue with Google**. Test with
both a new Google account and an account that already has a Firestore profile
with a non-default role. A successful sign-in should survive a page refresh;
use the dashboard sign-out action to end the session.

<<<<<<< HEAD
## Chat history

After signing in, create chats from the dashboard. Conversations and messages
are stored by the selected database provider. Chat APIs require an active
sign-in session and only return chats owned by that user. User, admin, and
superadmin accounts can use the chatbot.
=======
## Firestore to Supabase migration

The migration script scans every top-level Firestore collection and recursively
scans subcollections, then upserts each document into the
`public.firestore_documents` JSONB table using its Firestore path as the key.
Firestore timestamps become ISO strings, GeoPoints become latitude/longitude
objects, references become path objects, and byte values are base64 encoded.

First run `supabase/migrations/20270101120000_create_firestore_documents.sql`
in the Supabase SQL Editor. Ensure `.env` has the existing Firebase Admin
credentials plus `NEXT_PUBLIC_SUPABASE_URL` and the server-only
`SUPABASE_SECRET_KEY`. Never commit `.env` or the Supabase secret key.

Run a read-only scan first:

```bash
npm run migrate:firestore-to-supabase -- --dry-run
```

After reviewing the counts, run the import explicitly:

```bash
npm run migrate:firestore-to-supabase -- --apply
```

The script uses idempotent upserts and does not delete source Firestore data or
remove existing Supabase rows. Verify the imported document counts in Supabase:

```sql
SELECT collection_name, COUNT(*) AS total_documents
FROM public.firestore_documents
GROUP BY collection_name;
```

## Chat history

After signing in, create chats from the dashboard. Conversations are stored in
Firestore in the `chats` collection, with messages in each chat's `messages`
subcollection. Chat APIs require an active sign-in session and only return chats
owned by that user. User, admin, and superadmin accounts can use the chatbot.
>>>>>>> publish-firestore-supabase
Set `GEMINI_API_KEY` in the server environment to enable the Gemini API. Chat
requests are sent to `/api/chat` and generated with the stable
[`gemini-3.5-flash-lite`](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite)
model, which currently includes free-tier text input and output; the API key is
never sent to the browser. Gemini is instructed to answer in English using
concise bullet points.

<<<<<<< HEAD
## Database providers

The application supports Firebase Firestore and Supabase PostgreSQL through a
shared server-side database contract. Set `DATABASE_PROVIDER` to `firebase` or
`supabase`; it defaults to `supabase` to preserve the current migration setup.
Repositories and application routes use the selected provider without changing
business logic.

Firebase Authentication and NextAuth remain enabled for both database
providers. Changing `DATABASE_PROVIDER` does not migrate or synchronize data;
ensure the selected database contains the needed profiles and chats before
switching, then restart the application. Firebase uses the existing `users`
and `chats` collections, with messages in each chat's `messages` subcollection.

For Supabase, set `NEXT_PUBLIC_SUPABASE_URL` and the server-only
`SUPABASE_SECRET_KEY` in the deployment environment. Never use the secret key
in browser code. Before selecting Supabase, apply
[`supabase/migrations/20270101155907_create_application_tables.sql`](./supabase/migrations/20270101155907_create_application_tables.sql)
to the existing Supabase project's SQL editor. The migration creates the
`users`, `chats`, and `messages` tables, enables row-level security, restricts
direct client access, and grants access only to the server service role.

To copy existing Firestore data into Supabase, the importer is dry-run by
default. Configure the existing Firebase Admin service-account variables and
Supabase server variables, then run:

```bash
npm run migrate:firestore
```

Review the reported counts and ensure the SQL migration has been applied before
writing. Back up both databases, then explicitly run `npm run migrate:firestore
-- --apply` once to import Firestore profiles, chats, and nested messages. The
importer does not run automatically during build or deployment. After
verification, set `DATABASE_PROVIDER=supabase` to use the imported data.

=======
>>>>>>> publish-firestore-supabase
You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
