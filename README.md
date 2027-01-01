This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Use Node.js 24.12 or newer. The Firebase dependency tree requires this runtime;
`package.json` declares the minimum so compatible deployment runtimes are
selected.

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
Firebase Admin before creating the NextAuth session. Firestore roles are read
server-side; new Google profiles receive the `user` role, while existing roles
and permissions are preserved. The dashboard checks the active server-side
session before rendering and chooses the appropriate view from that role.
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

## Chat history

After signing in, create chats from the dashboard. Conversations are stored in
Firestore in the `chats` collection, with messages in each chat's `messages`
subcollection. Chat APIs require an active sign-in session and only return chats
owned by that user. User, admin, and superadmin accounts can use the chatbot.
Set `GEMINI_API_KEY` in the server environment to enable the Gemini API. Chat
requests are sent to `/api/chat` and generated with the stable
[`gemini-3.5-flash-lite`](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite)
model, which currently includes free-tier text input and output; the API key is
never sent to the browser. Gemini is instructed to answer in English using
concise bullet points.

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
