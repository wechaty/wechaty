#!/usr/bin/env bash
#
# Packs scopelet and checks that the tarball works as a consumer sees it:
# installs it in a temporary project with only its own dependency (gerror),
# type-checks a smoke test against the published types, and runs it.
#
set -euo pipefail

PACKAGE_DIR=$(pwd)
TMPDIR="/tmp/npm-pack-testing.$$"
mkdir "$TMPDIR"
# generate-version.sh rewrites src/version.ts; put back exactly what was there,
# including uncommitted edits, instead of the committed copy.
cp src/version.ts "$TMPDIR/version.ts.orig"
cp package.json "$TMPDIR/package.json.orig"
trap 'cp "$TMPDIR/version.ts.orig" "$PACKAGE_DIR/src/version.ts"; cp "$TMPDIR/package.json.orig" "$PACKAGE_DIR/package.json"; rm -rf "$TMPDIR"' EXIT

./scripts/generate-version.sh
npm run dist
npm pack --pack-destination "$TMPDIR"
cp tests/fixtures/smoke-testing.ts "$TMPDIR"

cd "$TMPDIR"
npm init -y > /dev/null
npm pkg set type=module
npm install ./scopelet-*.tgz \
  @types/node \
  @typescript/native@npm:typescript@^7.0.2

# scopelet's only dependency, gerror core, does not pull in Node's types for the smoke test.
npx tsc \
  --types node \
  --target esnext \
  --module nodenext \
  --moduleResolution nodenext \
  --verbatimModuleSyntax \
  --lib esnext \
  --noEmitOnError \
  --noImplicitAny \
  --skipLibCheck \
  smoke-testing.ts

echo
echo "ES Module: pack testing..."
node smoke-testing.js
