# Clipper Native

A clipboard manager for Linux and macOS, built on [Native Shell](https://nsh.dev):
clipboard history, notes, bookmarks and tags in one small native app, with a global
shortcut that raises the widget from anywhere.

<p align="center"><img src="assets/icon.png" width="320" alt="Clipper Native icon"></p>

## Features

- **Clipboard history** with a configurable depth, search across entries, and
  regex filters that keep chosen entries out of the history
- **Notes and bookmarks** beside the clipboard, in the same manager window
- **Tags** in six colours: the tagging dialog keeps the tags attached to an item
  in one row and the ones you could attach in another, so there is never a doubt
  which is which
- **Global shortcut** to toggle the widget from anywhere (through the XDG desktop
  portal)
- **Run at login**, and a tray menu (Show/Hide, Manager, About, Quit)
- **Four colour palettes** × light, dark or system lighting
- **Manager window** for browsing, searching, editing tags and bulk deletion
- A QR viewer for URL entries

## Install

Releases carry a Debian package and an AppImage for Linux x86_64 (Ubuntu 24.04 or
newer; the Linux runtime needs GTK 4.14+) and an ad-hoc-signed app bundle for
macOS on Apple silicon.

### Debian and Ubuntu

Download `clipper_<version>_amd64.deb` from the
[releases page](../../releases) and install it:

```sh
sudo apt install ./clipper_1.0.0_amd64.deb
```

### AppImage

Download `Clipper-x86_64.AppImage`, make it executable and run it:

```sh
chmod +x Clipper-x86_64.AppImage
./Clipper-x86_64.AppImage
```

The AppImage carries the app and its runtime, but not GTK 4 — the system's own
provides it.

### macOS (Apple silicon)

Download `Clipper-macos-arm64.zip`, unzip it and move `Clipper.app` to
`/Applications`. The bundle is ad-hoc signed, so Gatekeeper blocks the first
launch: right-click (or control-click) the app, choose **Open**, and confirm in
the dialog. A Developer ID-signed, notarized bundle would open like any other
app; that needs signing certificates, so the release workflow does not do it yet.

### From source

See [Building from source](#building-from-source) below.

## Building from source

Requirements: the [nsh toolchain](https://nsh.dev/docs/installation) (0.11 or
newer), a Rust toolchain (the app's own crate lives in `ext/`), and on Linux
`libgtk-4-dev` and `clang`; on macOS the Xcode command line tools. Building the
AppImage also needs [appimagetool](https://github.com/AppImage/appimagetool) on
your `PATH`.

```sh
git clone <this repository> && cd clipper-nsh
nsh package --target linux --format deb       # .nsh/out/clipper_<version>_amd64.deb
nsh package --target linux --format appimage  # .nsh/out/Clipper-x86_64.AppImage
nsh package --target macos --sign -            # .nsh/out/Clipper.app + Clipper-macos.map
```

`nsh package --target linux` without a `--format` writes the same app as a
directory and a `.tar.gz`.

## Development

```sh
nsh run        # run on this machine, with hot updates on every save
nsh check      # type-check the app
nsh test       # the headless tests
```

The port notes, the engine quirks this app works around, and the component
contracts are in [DEVELOPMENT.md](DEVELOPMENT.md).

## License

Clipper Native is free software: you can redistribute it and/or modify it under
the terms of the GNU General Public License as published by the Free Software
Foundation, either version 3 of the License. See [LICENSE](LICENSE).