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