# Nexa Core 2.0

**Nexa Core** is a web-based private messaging app built for simple, direct conversations. This repository contains the first web release, **v1.0.0**.

> Nexa Core is available as a web app and an Android APK. It is not currently published on the Google Play Store.

## Live app

**Open Nexa Core:** https://nareshkumarkushwaha382-hub.github.io/Nexa-Core-2/

## Download Android app

**[Open Android builds on GitHub Actions](https://github.com/nareshkumarkushwaha382-hub/Nexa-Core-2/actions/workflows/android-build.yml)** and select the latest successful run. In the run summary, download the `nexa-core-debug-apk` artifact and extract `app-debug.apk`.

> GitHub Actions artifacts are temporary and expire after the retention period. The APK is currently distributed as a debug build, not a Play Store release.

## Features

- Google sign-in through Supabase Auth
- Unique usernames and user profiles
- Search for other Nexa users
- Recent conversations list
- Separate, full-page chat view
- Private one-to-one text messaging
- Realtime message updates through Supabase Realtime
- Responsive dark interface

## Tech stack

- HTML, CSS and JavaScript modules
- [Supabase](https://supabase.com/) for authentication, database and realtime messaging
- [GitHub Pages](https://pages.github.com/) for web hosting

## Getting started

1. Open the live app using the link above.
2. Sign in with Google.
3. Choose a username if prompted.
4. Select **New chat** to search for another Nexa user.
5. Select a result to open the conversation.

Both people need to have signed in and created a Nexa profile before they can find each other.

## Project structure

```text
.
├── index.html
├── chat.html
├── nexa-logo.png
└── src/
    ├── app.js
    ├── auth.js
    ├── chat-page.js
    ├── chat.js
    ├── profile.js
    ├── search.js
    ├── styles.css
    ├── supabase.js
    └── users.js
```

## Backend configuration

The app uses a Supabase project. The browser client uses the project's publishable key, which is intended for public client-side use. Database access must be protected by correctly configured Row Level Security (RLS) policies.

The app expects the Supabase project to provide:

- A `profiles` table for user profiles
- A `chat_messages` table for private messages
- The `search_profiles`, `is_username_available`, and `get_recent_chats` RPC functions
- Supabase Realtime enabled for `chat_messages`
- Google OAuth configured with the deployed app URL as an allowed redirect URL

**Never put a Supabase service-role key or other secret key in frontend code.** Review RLS policies and OAuth redirect settings before deploying your own copy.

## Current release scope

Version **1.0.0** is the first web release and focuses on account sign-in, profile setup, user discovery, recent chats and one-to-one text messaging.

Group chats, media sharing, voice messages, push notifications and other advanced messaging features are not included yet. The Android APK is built separately from the v1.0.0 web release.

## Support and contributions

This is an evolving project. Bugs and suggestions can be reported through the repository's GitHub Issues.

---

**Nexa Core 2.0 · v1.0.0 · Web Release + Android APK**
