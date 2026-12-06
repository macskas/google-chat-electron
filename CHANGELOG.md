# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.5] - 2026-12-06

### Added
- The About page shows the update status from the first click: checking,
  download progress with size and speed, and the result or the error.
- Started, finished and failed updates are written to the log.

### Fixed
- Settings are loaded before any part of the app reads them, so `app.url`,
  the badge methods and the tray menu use the saved values.
- The tray showed the previous status instead of the current one.
- After a reload, the tray "show" item could open a chat window that had not
  loaded yet.
- The event script failed with an error when the script exited with a
  non-zero code or was not executable.
- A corrupt settings file is moved aside instead of being overwritten.
- Window sizes larger than 3000 pixels were not saved.

### Changed
- Fewer dependencies, shared window code, a smaller chat window module.

## [1.1.4] - 2026-12-06

### Fixed
- The tray menu and the About page showed the first version ever installed
  instead of the running one.

## [1.1.3] - 2026-12-06

### Added
- Theme setting: system (default), light or dark.
- Compact, coloured logs page.

### Changed
- The window follows the system theme by default instead of always dark.

### Security
- The update token is never written to the log.

## [1.1.2] - 2026-12-06

### Fixed
- Windows: the app did not start and the tray icon stayed grey.
- The chat load timeout now shows its error on the loader page.

## [1.1.1] - 2026-12-06

### Added
- GitHub token setting to update from a private repository.
- `GCE_UPDATE_TOKEN` and `GCE_UPDATE_REPO` environment overrides.
- The About page shows where updates come from.

## [1.1.0] - 2026-12-05

### Added
- Support for Google Chat running on `chat.google.com`.
- Linux AppImage writes a desktop entry, so the dock shows the unread count.
- Screen share, camera and microphone permissions.
- Download progress in the window and on the taskbar.
- Google Meet opens in its own window.
- External command on notification events.
- Basic Windows support.
- Notification sounds are muted when notifications are off or throttled.
- Unread count read from the chat roster.
- macOS: the dock icon bounces on new messages.

### Changed
- Electron 45 and current dependencies.

### Fixed
- Unread badge and online status after changes in Google Chat.
- Linux: restoring the window from the dock or the launcher.
- macOS notifications for the ad-hoc signed build.

## [1.0.0] - 2023-10-27

### Added
- Google Chat in its own window, with an offline loader page.
- Desktop notifications and an unread badge on the tray icon and the dock.
- Settings, About and Logs pages.
- Auto-update from GitHub releases.

[1.1.5]: https://github.com/macskas/google-chat-electron/compare/v1.1.4...v1.1.5
[1.1.4]: https://github.com/macskas/google-chat-electron/compare/v1.1.3...v1.1.4
[1.1.3]: https://github.com/macskas/google-chat-electron/compare/v1.1.2...v1.1.3
[1.1.2]: https://github.com/macskas/google-chat-electron/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/macskas/google-chat-electron/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/macskas/google-chat-electron/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/macskas/google-chat-electron/releases/tag/v1.0.0
