# Heartbreak Hotel

React, TypeScript, Vite, Firebase Authentication and Firestore. Public Firebase web configuration for `heartbreakhotel-hbh` is bundled in `src/firebase.ts`; optional `VITE_FIREBASE_*` overrides are supported. These identifiers are public, not server credentials. Never include a service account in a browser build.

## Run and deploy

    npm install
    npm run build
    npm run dev

Enable Email/Password and Anonymous providers in Firebase Authentication. Authorize `heartbreakhotel.vercel.app` and `localhost`. Create Firestore in production mode. Deploy rules before the connected application:

    firebase deploy --only firestore:rules --project heartbreakhotel-hbh
    git push origin main

GitHub is connected to Vercel. No manual Vercel variables are required when using the bundled configuration. Environment overrides require a new Vercel build.

## Data model

- `stories`: public immutable story records, UID ownership, server creation timestamps, bounded text and allowed tags.
- `comments`: public immutable replies, UID ownership, optional parent comment restricted to the same story.
- `votes`: one document per UID and target (`uid_kind_targetId`), value -1, 0 or 1. Users can change only their own votes. Scores are assembled from validated vote documents, never from a client-editable counter.
- `profiles`: private to each UID; display name, avatar selection and saved IDs. Emails stay in Authentication and are never copied into public records.
- `reports`: authenticated submissions; readable only by an admin custom claim, to be assigned through a trusted Admin SDK workflow. No public admin assignment exists.

The feed subscribes to the newest 25 stories plus four bundled starter stories, their replies and votes (29 IDs, below the Firestore query limit of 30). Starter content has fictional author personas from `starter-authors.ts` with consistent bios and avatars. These personas are not Firebase Authentication accounts. Starter stories and two bundled replies use reserved IDs; visitors can post real comments, replies and votes against those IDs. Rules accept only the four known starter story IDs or an existing Firestore story. Clients cannot overwrite starter stories or bundled replies. Starter vote counts begin at zero and show real activity. Pagination and scalable server aggregation are future improvements. Profile tiers use Firestore count queries and Authentication account age; they are cosmetic, not authorization. Ghost registration links credentials to the same Firebase UID. Signing into a different existing account does not migrate ghost content. Password reset is supported.

## Rules integration checks

Use a disposable local demo emulator, never production:

    firebase emulators:exec --only firestore --project demo-heartbreakhotel "node tests/firestore-rules.mjs"

The test uses emulator-only unsigned identities and verifies unauthorized writes, score injection, vote hijacking, duplicate votes, toggling, valid replies, cross-story reply rejection, profile privacy and report privacy. It refuses to run without a loopback emulator host. Start with a clean emulator data set.

## Remaining launch work

Reports are stored, but a moderation dashboard and operational review process are not implemented. Add abuse/rate controls (including App Check), data export and a complete jurisdiction-appropriate privacy policy before a broad public community launch. Anonymous identities limit votes per account, not per human. The app does not promise Sybil resistance.

Lovometer is a self-reported reflection, not a scientific compatibility predictor. Its inputs never leave the browser. Shared-link previews use the static Open Graph card; Vercel Authentication must permit crawlers to access the page and image.

## Lovometer image downloads

`LoveResultCard.tsx` renders the entire visible result as one responsive, self-contained SVG (including nicknames, percentage, five ratings and descriptions, guidance, background and disclaimer). Download rasterizes that exact graphic to a PNG at 3× resolution, entirely in the browser. The Save button is outside the exported artwork. No inputs or images are uploaded. System fonts and explicit SVG attributes keep the browser view and downloaded image consistent without external font/image requests. Five dimensions and score guidance are shared in `lovometer-model.ts`.


## Online count

A small label beneath the hero buttons counts Firebase identities active in the previous 90 seconds. Anonymous visitors get a Firebase guest identity automatically. Visible tabs send a server-timestamp heartbeat every 30 seconds; background or closed tabs expire from the count. Multiple tabs sharing an identity count once. Counts include activity across all app sections, and no fabricated baseline is used. Cache-only/offline data is not displayed as a live count. Presence rules permit only self-owned heartbeats with a server timestamp; records contain no names or emails. Deploy the updated Firestore rules before publishing this feature. Old presence documents are excluded from queries; a scheduled cleanup or TTL policy can be added if retention becomes significant. This is an approximate active-account count, not a measure of unique human visitors.


## Profiles, links, and deletion

Registered users can edit their display name, bio (240 characters), and avatar. A private `profiles` document retains saved stories; the separate, strictly validated `publicProfiles` document contains only UID, name, bio, and avatar. Existing accounts publish these public fields when loaded. Public author metadata is subscribed to live, so edits appear on old stories and comments without rewriting their bodies. Display names are not unique; links use stable Firebase UIDs.

Profile URLs are `/profile/<uid>`. Story URLs are `/story/<storyId>` and comments use `?comment=<commentId>`. Vercel serves the existing SPA fallback. Direct story links subscribe to the requested document even when it is outside the newest 25 stories. Four starters and one focused story keep interaction queries at 30 IDs or fewer. Missing and deleted targets show unavailable states. Comment links expand their story, scroll once, and highlight the target. Native share sheets fall back to clipboard copy, then a selectable link. Link previews currently use the existing general HBH Open Graph image, not per-profile/story server-generated metadata.

Account deletion is an explicit password reauthentication and typed DELETE flow. It writes an owner-only durable deletion marker, blocks all new owned writes from other tabs, deletes the user's stories, comments, votes and reports in restartable batches, removes private/public profiles and presence, and only then deletes Firebase Authentication. If cleanup fails, the login remains so the user can retry. Interrupted deletion is offered again on sign-in. These are flat collections; no subcollections or user-uploaded storage objects currently exist. Other users' comments/votes/reports are retained (some may reference a removed story/comment); this feature does not delete others' contributions. A minimal UID/timestamp deletion marker remains to reject stale pre-deletion tokens. No real account is deleted by the unit tests.

Deploy the updated rules BEFORE publishing the frontend. The rules emulator suite covers private/public separation, field validation, owner-only edits/deletes, and the deletion write lock. Unit tests cover URL handling and deletion ordering/failure recovery.


## Error messages and voting feedback

User-facing failures go through `user-errors.ts`, which maps common authentication, network and service failures to plain-language messages. Raw SDK messages, internal paths and error codes are never displayed. Deliberately authored input-validation messages use `UserInputError` and remain specific. Diagnostics log only the action and sanitized code to the developer console, without raw request data, emails or passwords. New notices reset the previous timer so older notices cannot immediately dismiss a newer error.

Votes use transactions to toggle the saved value, with immediate visual feedback, duplicate-click protection and rollback on failure. A failed comments listener no longer stops an independent vote snapshot from updating the display. This client behavior still depends on the deployed ownership and starter-story rules; a denied backend write is reported as a friendly unavailable message rather than treated as success.

## Theme

The navigation sun/moon control switches light and dark palettes and persists an explicit choice in `hbh-theme`. Until a choice is made, the app follows the device theme, including live system changes. A small head initializer applies the preference before the app loads; storage failures do not prevent the toggle from working. Theme changes sync across tabs. The Lovometer's self-contained result SVG uses a matching palette, so its downloaded PNG matches the selected theme too.
