# web

The frontend of Course Catalog. It uses Next.js 16 (App Router), React 19 and
TypeScript in strict mode, with Tailwind CSS and shadcn/ui for styling.

The project normally runs with Docker Compose from the repository root (see the
[main README](../README.md)). This page is for working on the frontend directly.

## How it works

- **Server Components first.** Pages load their data on the server. `"use client"`
  appears only where the browser is required: the catalog filter, forms, the like
  and enroll buttons, the video player, file selection and the live counters.
- **Session.** After sign-in a Server Action stores the API's JWT in an httpOnly,
  Secure, SameSite=Lax cookie (`lib/session.ts`). Browser JavaScript never sees the
  token and nothing is kept in localStorage.
- **Access control.** The data access layer (`lib/dal.ts`, `verifySession()`)
  checks the session and the role on every protected page and in every Server
  Action.
- **`proxy.ts`** only redirects early, which by itself does not protect anything.
  It also sets the security headers:
  - a Content-Security-Policy with a fresh nonce for every request;
  - `X-Content-Type-Options: nosniff` and `Referrer-Policy`;
  - HSTS when the site is served over https.
- **Video and files.** Route Handlers stream lesson videos and certificate PDFs
  from the API, passing the `Range` header on for seeking. They also stream video
  uploads to the API, so the API address and the token stay on the server.
  State-changing handlers compare the `Origin` header with the site's address.
- **Live updates.** The course page gets a one-time ticket through the server and
  opens a WebSocket to the API. If the connection drops, it reconnects with a
  growing delay.
- **Safe redirects.** After sign-in the `next` parameter accepts only a path inside
  the site (`lib/next-path.ts`).
- **Errors.** API errors arrive as Problem Details. `lib/api.ts` turns them into
  messages shown next to the form fields.

## Running without Docker

You need Node.js 24. Create `web/.env.local`:

```bash
API_URL=http://localhost:8000              # the API, for the Next.js server
NEXT_PUBLIC_API_URL=http://localhost:8000  # the API, for the browser
NEXT_PUBLIC_WS_URL=ws://localhost:8000/ws  # the WebSocket for live updates
FRONTEND_ORIGIN=http://localhost:3000      # the Origin check; HSTS when https
MAX_VIDEO_MB=50                            # the same upload limit as the API
```

Then run:

```bash
npm ci
npm run dev        # http://localhost:3000
```

If `API_URL` is missing, the server stops at start with a clear message instead of
failing on the first request. `NEXT_PUBLIC_*` values are built into the browser
bundle, which is why Docker passes them as build arguments.

## Before a commit

```bash
npm run lint
npm run build      # also checks the types
```
