# Heartbreak Hotel

React + TypeScript + Vite. Purple and peach community concept, custom SVG hotel, five original avatar variations, five tier badges, story lounge, relationship court, healing room, saved stories, comments with replies and votes, and a self-reported Lovometer with SVG chart export.

## Run

    npm install
    npm run dev
    npm run build

Copy `.env.example` to `.env.local` and add a new Firebase web app's public configuration. Enable email/password and anonymous authentication, create Firestore, and add your Vercel domain to Authentication's authorized domains. Never put service account credentials in VITE variables.

Without Firebase configuration this is explicitly a browser-local preview. Accounts do not pretend to work. All seeded stories are labelled examples. Votes, comments, stories and bookmarks persist locally. With Firebase enabled, stories synchronize and auth uses Firebase. Example stories become read-only.

## Remaining production work

Firestore rules deliberately deny community updates until server-validated voting and comment endpoints are implemented. The client currently attempts direct updates and will show an error when live rules reject them. Do not loosen these rules to make those actions work. Add transaction-based vote documents, separate comment documents, server-computed score/tier counters, spam controls and moderation tools before community launch. Reports are stored but no moderation dashboard is included yet. Add account recovery, account deletion, data export and a complete privacy policy before public launch. Ghost accounts can register separately; migration of ghost content is not implemented. Profile points displayed in this version are illustrative and derive from loaded stories and account age.

Lovometer is entertainment and reflection, uses five equally weighted self-reported answers, does not claim scientific compatibility, and never sends its inputs to Firebase.

## Deployment

    gh auth login
    gh repo create heartbreakhotel --private --source=. --remote=origin --push
    vercel login
    vercel link
    vercel --prod

Create a separate Firebase project (user authorized), register its web app, configure auth/Firestore and environment variables before deploying the live service. No domain is purchased by this project. Configure heartbreakhotel.com only after ownership is verified.
