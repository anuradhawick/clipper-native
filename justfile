# The codebase's formatting: rustfmt for the native extension, prettier for
# the TypeScript. Both are the standard formatters for their language:
# prettier has no Rust support, so the Rust side is rustfmt via cargo fmt.

default: fmt

# Format everything.
fmt: fmt-rust fmt-ts

# rustfmt over the Rust extension.
fmt-rust:
	cargo fmt --manifest-path ext/clipper-native/Cargo.toml

# prettier over the TypeScript sources.
fmt-ts:
	npx --no-install prettier --write "src/**/*.ts" "src/**/*.tsx" App.tsx

# The install pair. install builds the deb from the current tree and installs
# it with apt — the desktop entry, the icon and the /usr/bin/Clipper launcher
# come with the package, and apt resolves its Depends (libgtk-4-1). The deb
# path is `./`-prefixed: apt reads an argument as a local file only when it
# starts with `/`, `./` or `../`; a bare relative path is parsed as a package
# name. The app's data (clipboard history, notes, files) lives in the user's
# config/data dirs,
# shared with any dev run of the same app id; uninstall removes the package
# and leaves that data alone.

# Install the app the way an end user would: build the deb, install it.
install:
	nsh package --target linux --format deb
	sudo apt-get install -y ./.nsh/out/clipper_*.deb

# Remove the installed package.
uninstall:
	sudo apt-get remove -y clipper