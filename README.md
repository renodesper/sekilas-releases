<h1 align="center">Sekilas</h1>

<p align="center">
  <b>Pomodoro, Keep Awake, your AI usage limits and your calendar, in the MacBook notch.</b><br>
  A small native Mac app with no Dock icon and no menu bar icon.
</p>

<p align="center">
  <a href="https://sekilas.halobosan.id">sekilas.halobosan.id</a>
</p>

<p align="center">
  <img src="docs/images/island-all-four.png" width="640" alt="The open island showing Pomodoro, Keep Awake, AI Usage and Calendar cards on one screen">
</p>

This repository holds the downloads and the widget templates for Sekilas. The app's source code is private.

## Download

1. [Download Sekilas](https://github.com/renodesper/sekilas-releases/releases/latest/download/Sekilas.dmg). The link always starts the newest image. Each release also has it as `Sekilas-<version>.dmg`, and the [release notes](https://github.com/renodesper/sekilas-releases/releases/latest) say what changed.
2. Open it and drag Sekilas onto Applications.
3. Open Sekilas. It has no Dock icon, so look at the notch, or right-click it. Settings open with ⌃⌥⌘, .

Sekilas needs macOS 14 or later and is meant for a Mac with a notch. A display without one gets a small pill at the
top instead.

> Releases are not notarized yet, because notarizing needs the Apple Developer Program. macOS warns that the developer
> cannot be verified. Open Sekilas once, then go to System Settings → Privacy & Security and press "Open Anyway". The
> signature changes with every build, so Calendar access is asked again after each update.

Sekilas itself uses the network only when you press "Check for Updates" in Settings → General. That sends one request
to this repository's latest release. Nothing is downloaded or installed for you.

## Widgets

A widget is a folder with a `widget.json` and a script that uses the `sekilas` command to push what its card, glyph
and peek show. Three templates are in [`Examples/Widgets`](Examples/Widgets), and each release attaches them as `.zip`
files:

| Template | Zip |
|---|---|
| Disk space (shell) | [disk-space.zip](https://github.com/renodesper/sekilas-releases/releases/latest/download/disk-space.zip) |
| CI status (Python) | [ci-status.zip](https://github.com/renodesper/sekilas-releases/releases/latest/download/ci-status.zip) |
| Release countdown (TypeScript) | [release-countdown.zip](https://github.com/renodesper/sekilas-releases/releases/latest/download/release-countdown.zip) |

To install one, open Settings → Widgets in Sekilas, choose "Install from URL…" and paste the zip's address. You can
also download the zip and choose "Install Widget…". Sekilas shows everything the widget can run, asks first, and leaves
it off until you turn it on.

- [Writing a widget](docs/WIDGETS_AUTHORING.md) covers the manifest, the templates and the `sekilas` command.
- [How widgets work](docs/WIDGETS.md) describes the platform.

## Renamed from Brow

Sekilas was called Brow until 1.6.0, because another app already uses that name. The bundle id is now
`id.halobosan.Sekilas`, so macOS asks for Calendar access again. On first launch your settings are copied over from
Brow, once. If Brow opened at login, turn "Open at login" on again in Sekilas's Settings. Widgets written for Brow need
`brow` changed to `sekilas`, `brow://` to `sekilas://`, `BROW_*` to `SEKILAS_*` and `minBrow` to `minSekilas`.

## License

The widget templates and documentation here are released under the [MIT license](LICENSE).
