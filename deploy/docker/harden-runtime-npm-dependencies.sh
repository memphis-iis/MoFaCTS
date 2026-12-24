#!/bin/bash

set -o errexit
set -o nounset
set -o pipefail

SERVER_NPM_ROOT="$APP_BUNDLE_FOLDER/bundle/programs/server/npm/node_modules/meteor"
ACCOUNTS_NPM_ROOT="$SERVER_NPM_ROOT/accounts-password/node_modules"
EMAIL_NPM_ROOT="$SERVER_NPM_ROOT/email/node_modules"
MINIFIER_CSS_NPM_ROOT="$SERVER_NPM_ROOT/minifier-css/node_modules"
MONGO_NPM_ROOT="$SERVER_NPM_ROOT/npm-mongo/node_modules"
WEBAPP_NPM_ROOT="$SERVER_NPM_ROOT/webapp/node_modules"
REPLACEMENT_MANIFEST="$(dirname -- "${BASH_SOURCE[0]}")/runtime-npm"
HARDENING_WORKDIR="$(mktemp -d)"

cleanup() {
  rm -rf "$HARDENING_WORKDIR"
}
trap cleanup EXIT

assert_package_version() {
  local package_json="$1"
  local expected_version="$2"
  node -e '
    const packageJson = require(process.argv[1]);
    if (packageJson.version !== process.argv[2]) {
      throw new Error("Expected " + packageJson.name + "@" + process.argv[2] + ", found " + packageJson.version);
    }
  ' "$package_json" "$expected_version"
}

replace_package() {
  local root="$1"
  local name="$2"
  local source="$HARDENING_WORKDIR/node_modules/$name"
  local destination="$root/$name"
  local version
  version="$(node -e 'process.stdout.write(require(process.argv[1]).dependencies[process.argv[2]])' \
    "$HARDENING_WORKDIR/package.json" "$name")"
  assert_package_version "$source/package.json" "$version"
  test -f "$destination/package.json"
  rm -rf -- "$destination"
  cp -a -- "$source" "$destination"
  assert_package_version "$destination/package.json" "$version"
}

echo '[Function] Verify the upstream Meteor accounts-password native dependencies'
assert_package_version "$ACCOUNTS_NPM_ROOT/bcrypt/package.json" '6.0.0'
assert_package_version "$ACCOUNTS_NPM_ROOT/argon2/package.json" '0.44.0'
assert_package_version "$ACCOUNTS_NPM_ROOT/node-gyp-build/package.json" '4.8.4'
node -e '
  const bcrypt = require(process.argv[1]);
  const argon2 = require(process.argv[2]);
  Promise.all([bcrypt.hash("runtime-load-check", 4), argon2.hash("runtime-load-check")])
    .catch((error) => { console.error(error); process.exit(1); });
' "$ACCOUNTS_NPM_ROOT/bcrypt" "$ACCOUNTS_NPM_ROOT/argon2"

echo '[Function] Verify Meteor bundle versions before replacing runtime packages'
assert_package_version "$EMAIL_NPM_ROOT/openpgp/package.json" '5.11.1'
assert_package_version "$EMAIL_NPM_ROOT/nodemailer/package.json" '10.6.1'
assert_package_version "$WEBAPP_NPM_ROOT/tmp/package.json" '0.2.7'
assert_package_version "$MINIFIER_CSS_NPM_ROOT/postcss/package.json" '8.5.1'
assert_package_version "$MINIFIER_CSS_NPM_ROOT/nanoid/package.json" '3.3.15'
assert_package_version "$MINIFIER_CSS_NPM_ROOT/source-map-js/package.json" '1.2.1'
assert_package_version "$MINIFIER_CSS_NPM_ROOT/svgo/package.json" '2.8.2'
assert_package_version "$MINIFIER_CSS_NPM_ROOT/css-select/package.json" '4.3.0'
assert_package_version "$MINIFIER_CSS_NPM_ROOT/css-what/package.json" '6.2.2'
assert_package_version "$MINIFIER_CSS_NPM_ROOT/domutils/package.json" '2.8.0'
assert_package_version "$MONGO_NPM_ROOT/mongodb/package.json" '6.16.0'
assert_package_version "$MINIFIER_CSS_NPM_ROOT/browserslist/package.json" '4.28.4'
DDP_NPM_ROOT="$SERVER_NPM_ROOT/ddp-server/node_modules"
SOCKJS_NPM_ROOT="$DDP_NPM_ROOT/sockjs/node_modules"
assert_package_version "$DDP_NPM_ROOT/sockjs/package.json" '0.3.24'
assert_package_version "$DDP_NPM_ROOT/websocket-driver/package.json" '0.8.3'
assert_package_version "$SOCKJS_NPM_ROOT/websocket-driver/package.json" '0.7.5'
assert_package_version "$ACCOUNTS_NPM_ROOT/cross-spawn/package.json" '7.1.2'
for owner in logging ecmascript ecmascript-runtime; do
  assert_package_version "$SERVER_NPM_ROOT/$owner/node_modules/@babel/runtime/package.json" '7.29.10'
done
assert_package_version "$DDP_NPM_ROOT/uuid/package.json" '11.1.1'
assert_package_version "$MINIFIER_CSS_NPM_ROOT/colord/package.json" '2.9.3'
assert_package_version "$MINIFIER_CSS_NPM_ROOT/postcss-selector-parser/package.json" '6.1.4'
assert_package_version "$WEBAPP_NPM_ROOT/cookie/package.json" '0.7.2'
assert_package_version "$SERVER_NPM_ROOT/react-fast-refresh/node_modules/semver/package.json" '7.5.4'
assert_package_version "$SERVER_NPM_ROOT/modules/node_modules/semver/package.json" '7.6.3'

echo '[Function] Install the locked runtime replacements with their own dependencies'
cp -- "$REPLACEMENT_MANIFEST/package.json" "$REPLACEMENT_MANIFEST/package-lock.json" "$HARDENING_WORKDIR/"
npm ci --prefix "$HARDENING_WORKDIR" --install-strategy=nested --omit=dev \
  --ignore-scripts --no-audit --no-fund

replace_package "$EMAIL_NPM_ROOT" openpgp
replace_package "$SOCKJS_NPM_ROOT" websocket-driver
replace_package "$MONGO_NPM_ROOT" mongodb
for owner in react-fast-refresh modules; do
  replace_package "$SERVER_NPM_ROOT/$owner/node_modules" semver
done
# Meteor installs the selector stack as siblings of SVGO. Replace those
# actual files as well as the consumer, leaving one shared patched version.
replace_package "$MINIFIER_CSS_NPM_ROOT" css-select
replace_package "$MINIFIER_CSS_NPM_ROOT" css-what
replace_package "$MINIFIER_CSS_NPM_ROOT" domutils
for owner in logging ecmascript ecmascript-runtime; do
  replace_package "$SERVER_NPM_ROOT/$owner/node_modules" @babel/runtime
done
for package in colord postcss-selector-parser; do
  replace_package "$MINIFIER_CSS_NPM_ROOT" "$package"
done
for package in postcss nanoid source-map-js svgo browserslist baseline-browser-mapping \
  caniuse-lite electron-to-chromium node-releases update-browserslist-db
do
  replace_package "$MINIFIER_CSS_NPM_ROOT" "$package"
done

node - "$DDP_NPM_ROOT" "$WEBAPP_NPM_ROOT" "$MINIFIER_CSS_NPM_ROOT" <<'NODE'
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const [ddp, webapp, minifier] = process.argv.slice(2);
const sockjs = createRequire(ddp + '/sockjs/package.json');
const faye = createRequire(sockjs.resolve('faye-websocket/package.json'));
for (const resolveFrom of [sockjs, faye]) {
  assert.equal(resolveFrom('websocket-driver/package.json').version, '0.8.3');
  assert.equal(typeof resolveFrom('websocket-driver').http, 'function');
}
assert.equal(typeof sockjs('faye-websocket').isWebSocket, 'function');
assert.equal(typeof require(ddp + '/sockjs').createServer().installHandlers, 'function');
assert.ok(sockjs('uuid').validate(sockjs('uuid').v4()));
assert.equal(require(webapp + '/cookie').parse('lesson=ready').lesson, 'ready');
assert.equal(require(minifier + '/colord').colord('#fff').toHex(), '#ffffff');
assert.equal(require(minifier + '/postcss-selector-parser')().processSync('.lesson'), '.lesson');
NODE

node - "$WEBAPP_NPM_ROOT" "$MINIFIER_CSS_NPM_ROOT" "$EMAIL_NPM_ROOT" "$MONGO_NPM_ROOT" <<'NODE'
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const [webappRoot, minifierRoot, emailRoot, mongoRoot] = process.argv.slice(2);
const tmp = require(webappRoot + '/tmp');
const postcss = require(minifierRoot + '/postcss');
const { nanoid } = require(minifierRoot + '/nanoid');
const { optimize } = require(minifierRoot + '/svgo');
const browserslist = require(minifierRoot + '/browserslist');
const nodemailer = require(emailRoot + '/nodemailer');
const emailRequire = createRequire(emailRoot + '/package.json');
const resolveFromSvgo = createRequire(minifierRoot + '/svgo/package.json');
const resolveFromCssSelect = createRequire(resolveFromSvgo.resolve('css-select'));
const resolveFromMinifier = createRequire(minifierRoot + '/postcss-svgo/package.json');
assert.equal(resolveFromMinifier.resolve('svgo'), require.resolve(minifierRoot + '/svgo'));
assert.equal(resolveFromSvgo.resolve('css-select'), resolveFromMinifier.resolve('css-select'));
assert.equal(resolveFromCssSelect.resolve('domutils'), resolveFromMinifier.resolve('domutils'));
assert.equal(resolveFromCssSelect.resolve('css-what'), resolveFromMinifier.resolve('css-what'));
assert.equal(resolveFromCssSelect('css-what/package.json').version, '8.1.0');
const { parse, stringify } = resolveFromCssSelect('css-what');
assert.equal(stringify(parse('svg > path[data-kind="line"]')), 'svg > path[data-kind="line"]');
const { MongoClient } = require(mongoRoot + '/mongodb');
const mongo = new MongoClient('mongodb://mongodb:27017/mofacts?replicaSet=rs0');
assert.equal(mongo.db().databaseName, 'mofacts');
assert.equal(mongo.options.replicaSet, 'rs0');
const temporaryFile = tmp.fileSync();
temporaryFile.removeCallback();
const css = postcss.parse('a{color:red}', { from: 'input.css' }).toResult({ map: { inline: false } });
if (css.root.nodes.length !== 1 || css.map.toJSON().sources.length !== 1) throw new Error('Patched PostCSS source map check failed');
if (nanoid(8).length !== 8) throw new Error('Patched nanoid failed its runtime load check');
const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20">' +
  '<style>g > path[data-kind="line"] {fill:red} .note {fill:blue}</style>' +
  '<g><path data-kind="line" d="M0 0L20 20"/><path class="note" d="M10 10L25 15"/></g></svg>';
const inlined = optimize(svg, { plugins: ['inlineStyles'] }).data;
assert.match(inlined, /<path [^>]*data-kind="line"[^>]*style="fill:red"/);
assert.match(inlined, /<path [^>]*style="fill:blue"/);
assert.doesNotMatch(inlined, /<style/);
const cssnano = require(minifierRoot + '/cssnano');
const input = '.lesson { background-image:url("data:image/svg+xml,' + encodeURIComponent(svg) + '") }';
postcss([cssnano()]).process(input, { from: undefined }).then(result => {
  assert.equal(result.warnings().length, 0);
  const output = decodeURIComponent(result.css);
  assert.match(output, /fill:red/);
  assert.match(output, /fill:#00f/);
  assert.doesNotMatch(output, /<style/);
}).catch(error => { console.error(error); process.exitCode = 1; });
if (!Array.isArray(browserslist('defaults')) || browserslist('defaults').length === 0) throw new Error('Patched browserslist failed its runtime load check');
if (emailRequire('nodemailer/lib/well-known')('gmail')?.host !== 'smtp.gmail.com') throw new Error('Nodemailer service lookup check failed');
const transport = nodemailer.createTransport({ jsonTransport: true });
transport.sendMail({ from: 'sender@example.invalid', to: 'recipient@example.invalid',
  subject: 'Runtime mail composition check', text: 'MoFaCTS runtime' }).then(result => {
  if (JSON.parse(result.message).text !== 'MoFaCTS runtime') throw new Error('Patched Nodemailer message check failed');
}).catch(error => { console.error(error); process.exitCode = 1; });
NODE
