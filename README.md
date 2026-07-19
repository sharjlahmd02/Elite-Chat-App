# Elite — Personal Chat App

A minimal, admin-moderated 1:1 and group chat app. Built from `specs.md` as a
full MERN stack implementation: Express + MongoDB/Mongoose + Socket.io on the
backend, React (Vite) + Tailwind CSS on the frontend.

Every feature in the spec is implemented: admin-gated signup/approval,
JWT auth, real-time messaging (text + images) over Socket.io with a REST
fallback, online/last-seen presence, admin-created groups, initials-based
avatars with deterministic colors, block/unblock with forced session
disconnect, light/dark theme, and a responsive WhatsApp-Web-style layout.

**Since the v1 spec, the following enhancements were added:**

- **Branding**: a swappable logo (`client/public/logo.svg`) used across the
  sidebar, login/signup screens, and admin panel. Drop in your real logo
  file at that path (svg, png, or jpg all work) and everything picks it up
  automatically — no code changes needed.
- **Professional login/signup screens**: split-panel layout with a branded
  panel on desktop, collapsing to a clean centered card on mobile.
- **WhatsApp-style message timestamps**: consecutive messages sent within
  10 minutes of each other don't repeat the printed time — hover a message
  to reveal it. A visible timestamp (and a date divider — "Today",
  "Yesterday", or the full date) prints automatically whenever there's a
  10+ minute gap or a new day.
- **Logout confirmation dialog** (both the main chat and admin panel).
- **Edit & delete messages**, WhatsApp-style: your own text messages can be
  edited (marked "(edited)"); any message can be "deleted for me", and your
  own messages can be "deleted for everyone" (with a confirmation prompt),
  leaving a "This message was deleted" placeholder for other participants.
- **Voice messages**: record and send voice notes (browser mic via
  MediaRecorder), with a custom play/pause + scrubbable progress player in
  the bubble. Deletable the same way as any other message.
- **Search chats & contacts**: the sidebar search bar filters existing
  conversations by name, and also surfaces matching approved contacts you
  haven't started a chat with yet — tap one to start a new conversation.

**Final polish pass added:**

- **Password visibility toggle** on every password field (login, signup),
  plus a **confirm password** field on signup with live match validation.
- **Unread message badges**: each conversation in the sidebar shows an
  accent-colored count badge for unread messages (capped at "99+"), and
  bolds the thread title/preview until it's opened. Read state is tracked
  server-side per message and synced in real time — opening a conversation
  (or receiving a message while it's open) marks it read instantly, on
  every device you're logged into.
- **In-app toast notifications** replace all native browser `alert()`
  calls (failed uploads, mic permission errors, failed edits/deletes) —
  no jarring OS-level popups anywhere in the app.
- **A genuine visual pass**: skeleton loaders while chats load, empty
  states with icons, iOS-style tap-to-scale on buttons, mobile safe-area
  insets (notch-aware), a 16px input font floor so iOS Safari doesn't
  auto-zoom on focus, smooth modal/message mount animations, and
  tap-to-reveal timestamps on mobile (since hover doesn't exist on touch).

## Project structure

```
elite-chat-app/
├── server/     # Express + MongoDB + Socket.io API
└── client/     # React (Vite) + Tailwind CSS frontend
```

## Prerequisites

- Node.js 18+
- A MongoDB instance — either:
  - Local: `mongod` running on `localhost:27017`, or
  - Free hosted: a [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (get a connection string)

## 1. Backend setup

```bash
cd server
npm install
cp .env.example .env
```

Open `.env` and set:
- `MONGO_URI` — your local or Atlas connection string
- `JWT_SECRET` — any long random string
- `SEED_ADMIN_USERNAME` / `SEED_ADMIN_PASSWORD` — credentials for your admin account

Create the seeded admin account (per spec 3.2 — there's no public admin signup):

```bash
npm run seed:admin
```

Start the API:

```bash
npm run dev      # with nodemon, auto-restarts on changes
# or
npm start
```

The API runs on `http://localhost:5000` by default. Uploaded images are
stored locally in `server/uploads/` and served at `/uploads/<filename>`
(no Cloudinary account required). If you'd rather use Cloudinary's CDN,
see the comments in `server/config/cloudinary.js`.

## 2. Frontend setup

In a new terminal:

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

The app runs on `http://localhost:5173` and expects the API at
`http://localhost:5000/api` (already set in `.env.example`).

## 3. Using the app

1. Go to `http://localhost:5173/signup` and create a regular user account —
   it will sit in `pending` status.
2. Log in as the seeded admin at `/login` with the credentials from step 1.
   You'll land in chat; click your name/avatar in the bottom-left of the
   sidebar to open the **Admin panel**.
3. In **Pending requests**, approve the new user.
4. Log the new user in — they can now start chats, and the admin can also
   create groups from **Admin → Groups**, picking members from the approved
   user list.
5. Open two browser sessions (e.g. one normal, one incognito) logged in as
   two different approved users to see real-time messaging, typing, and
   online/last-seen presence in action.

## Swapping in your real logo

Replace `client/public/logo.svg` with your actual logo file. If you use a
different filename or format (e.g. `logo.png`), update the single `src`
reference in `client/src/components/Logo.jsx` — that's the only place it's
referenced.

Note: `index.html` also points `apple-touch-icon` at `logo.svg` for the
"Add to Home Screen" icon on iOS. Older iOS versions don't rasterize SVG
touch icons reliably — once you have a real logo, it's worth also adding a
180×180 PNG (e.g. `logo-180.png`) and pointing `apple-touch-icon` at that
instead for guaranteed iOS support.

## Voice messages — browser requirements

Voice recording uses the browser's `MediaRecorder` + `getUserMedia` APIs,
which require either `localhost` or HTTPS in production (browsers block
mic access on plain HTTP for any other host). This works out of the box
for local development; when you deploy, make sure the frontend is served
over HTTPS.

## Notes on implementation choices

- **Image storage**: defaults to local disk (`multer` → `server/uploads`),
  matching the spec's "fully self-hosted/offline setup" fallback option so
  the whole thing runs with zero third-party accounts. Cloudinary is
  scaffolded but optional (see `server/config/cloudinary.js`).
- **Presence broadcast**: uses a simple global `io.emit`, which the spec
  explicitly allows for v1 given a small user base (section 3.6). Each
  authenticated socket also joins a `user:<id>` room so targeted events
  (new messages, force-disconnect on block) don't require a global
  broadcast.
- **Auth**: single JWT access token (7-day expiry by default), no refresh
  token — kept simple per the spec's "optional" note in section 5.1.
  Blocked users are also force-disconnected via Socket.io the moment an
  admin blocks them, and any further API call fails `checkStatus`
  middleware even if their existing token hasn't expired.
- **Out of scope** (explicitly, per spec section 7): voice/video calls,
  message reactions/replies, E2E encryption, multi-admin tiers,
  user-created groups. (Edit and delete, listed as out-of-scope in the
  original v1 spec, were added in a later revision — see below. Push
  notifications, also originally out of scope, were added — see
  "Push notifications" below.)

## Push notifications

Real Web Push notifications (VAPID/`web-push`, 100% free — no Firebase or
other paid service) fire for new personal messages and messages in any
group you belong to, and are delivered even when the app is closed or
minimized, as long as the browser/OS allows background push for the site
(strongest and most reliable once the app is installed via "Add to Home
Screen" / "Install app," same as WhatsApp Web).

**One-time setup:**
```bash
cd server
npm run generate:vapid
# copy the printed VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY into server/.env
```
No client-side env var is needed — the client fetches the public key from
`GET /api/push/vapid-public-key`.

**How it works:**
- `client/public/sw.js` is a service worker that (a) makes the app
  installable as a PWA and (b) listens for `push` events and shows a
  system notification, and handles `notificationclick` by focusing/opening
  the app to the right conversation or group.
- On login, `SocketContext` calls `enablePushNotifications()`
  (`client/src/utils/push.js`), which requests permission, subscribes via
  the browser's Push API, and saves the subscription (`endpoint` +
  encryption keys) on the user's account (`User.pushSubscriptions`).
  Safari/iOS require a direct user tap to grant permission, so there's
  also a manual bell button (`NotificationBell.jsx`) in the chat header as
  a fallback/retry.
- Whenever a message is created — via Socket.io (`server/sockets/index.js`)
  or the REST fallback (`chatController.sendMessageFallback`) — the server
  calls `notifyMessagePush()` (`server/utils/sendPush.js`), which pushes a
  notification (sender/group name as title, message preview as body) to
  every other participant's subscribed devices. Expired/revoked
  subscriptions (410/404 responses) are pruned automatically.
- The service worker suppresses the popup if the recipient already has
  that exact conversation open and focused in a tab — same as WhatsApp
  not popping a notification for a chat you're actively looking at.
- On logout, the current device's subscription is removed
  (`disablePushNotifications()`), so a shared/logged-out device stops
  receiving pushes for that account.

**Limitations:** iOS Safari only supports Web Push for a site that has
been installed to the home screen (iOS 16.4+); it won't work in a regular
Safari tab. Desktop Chrome/Firefox/Edge and Android Chrome support it in a
regular tab, no install required.

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 18, Vite, React Router, Tailwind CSS, socket.io-client, axios |
| Backend | Node.js, Express, Mongoose, Socket.io, JWT, bcrypt, multer |
| Database | MongoDB |
