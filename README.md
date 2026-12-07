# google-chat-electron

![build](https://github.com/macskas/google-chat-electron/actions/workflows/node.js.yml/badge.svg)

An **unofficial** desktop client for Google Chat, built with Electron.

> This project is not affiliated with, endorsed by, or sponsored by Google.
> Google Chat and Google Meet are trademarks of Google LLC.

It runs Google Chat in its own window, apart from your browser, with a tray
icon that shows the unread count, notifications that can be rate limited and
muted, a loader page that retries while you are offline, and auto-update.

## Why

Google's answer for a desktop Chat is the installable web app (PWA). It works,
but it is tied to Chrome and cannot be adjusted:

- links from a chat open in Chrome, even when your default browser is
  something else; here they open in the system's default browser, and only
  Google Meet stays in its own window
- colleagues who send one message per line set off a notification and a sound
  for every line; here notifications are rate limited (by default one per
  10 seconds), and a mute silences the sounds as well
- there is nothing to hook into; here a new notification or other event can
  run your own command
- the chat window, its proxy and its theme cannot be configured apart from
  the browser; here they are settings of the app

## Status

This is a personal project with no warranty of any kind (see the
[license](LICENSE)). I have used it every day since 2023, so when something
breaks, I notice and fix it; issues are welcome.

I develop and test it on a Linux desktop. The macOS build is only checked by
the smoke test in GitHub Actions, the Windows build is only built there; I try
the Windows build now and then.

## Features

- Google Chat in its own window, on `mail.google.com/chat` or `chat.google.com`
- desktop notifications, with a rate limit and a mute that also silences the
  notification sounds
- unread count on the tray icon, the dock and the taskbar
- offline loader page that retries until the chat loads
- Google Meet opens in its own window, other links in your browser
- attachment downloads with progress
- optional HTTP proxy for the chat window
- external command on events (for example, a new notification)
- light, dark or system theme
- auto-update from GitHub releases

## Install

Download the build for your system from the
[releases page](https://github.com/macskas/google-chat-electron/releases):

| System  | File |
|---------|------|
| Linux   | `google-chat-electron-<version>.AppImage` |
| macOS   | `google-chat-electron-<version>-arm64.dmg` |
| Windows | `google-chat-electron-Setup-<version>.exe` (installer), `.msi`, or the portable `google-chat-electron-<version>.exe` |

**Linux:** make the AppImage executable and run it. On the first start it
writes a desktop entry to `~/.local/share/applications`, so the dock can show
the unread count. This can be turned off in Settings.

**macOS:** the build is ad-hoc signed, not notarized. On the first start,
open it with right click → Open. Notifications need to be allowed in
System Settings → Notifications.

**Windows:** auto-update works with the installer build; the portable build
does not update itself.

## Settings

Open Settings from the tray menu. The settings are stored in `default.json`
in the app's user data directory:

| System  | Directory |
|---------|-----------|
| Linux   | `~/.config/google-chat-electron` |
| macOS   | `~/Library/Application Support/google-chat-electron` |
| Windows | `%APPDATA%\google-chat-electron` |

The Logs page shows what the app did recently, the About page shows the
versions and checks for updates.

### Updates from a private repository

By default the app updates from the public releases. To update from a private
fork, set a fine-grained GitHub token (only that repository, Contents:
read-only) in Settings, or use environment variables:

| Variable | Meaning |
|----------|---------|
| `GCE_UPDATE_TOKEN` | GitHub token, takes precedence over the setting |
| `GCE_UPDATE_REPO`  | `owner/repo` to update from instead of this repository |

### Event script

When enabled in Settings, the app runs a command on events. It passes the
details in environment variables, for example:

```
GC_EVENT_NAME="notification.new"
GC_EV_TITLE="Firstname Lastname"
GC_EV_BODY="test message"
GC_APP_VERSION="1.1.5"
GC_NOTIFICATION_ENABLED="1"
GC_SELF_STATUS="Status: Active"
GC_IDLE_TIME="6"
```

The full list is shown on the Settings page.

## Development

Requires Node.js 22.

```sh
npm install
npx install-electron --no      # Electron 42+ no longer downloads at install
npm run compile-templates
APP_ENV=dev npm start          # devtools and verbose logging
```

| Command | What it does |
|---------|--------------|
| `npm test` | unit tests (`node --test`) |
| `npm run smoke` | starts the app and checks windows, notifications, badge, settings and theme |
| `npm run build` | builds the installers with electron-builder into `dist/` |

In dev mode the updater reads `dev-app-update.yml`, which points to a local
file server that serves `dist/`, so a local build can be used to test updates.

## License

[MIT](LICENSE)
