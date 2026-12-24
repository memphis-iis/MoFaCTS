# Deploy Docker Helpers

Scripts in this folder are copied into or used by the Docker-based MoFaCTS runtime.

Belongs here:

- Container entrypoint scripts.
- MongoDB connection and validation helpers.
- Build-time scripts used by the Dockerfile.

Does not belong here:

- Local-only developer convenience scripts. Put those under `deploy/` or `scripts/dev/`.
- Application source code.
- Secrets or environment-specific settings.

These scripts support the canonical root `deploy/` workflow. They should fail clearly when required environment variables or files are missing.

`harden-runtime-npm-dependencies.sh` owns the reviewed dependency replacements
in the pinned Meteor server bundle. It checks expected upstream versions,
installs replacements from `runtime-npm/package-lock.json`, and verifies that
they load before the bundle audit runs. The nested install keeps dependencies
with each replacement when it moves into the bundle. The
[Meteor email package](../../mofacts/packages/email/MOFACTS.md) pins
Nodemailer before compilation. Keep the hardener's version assertion and
message checks aligned with that package.

Update the manifest and its lockfile together in `runtime-npm/` with the
repository-pinned npm and
`npm install --package-lock-only --install-strategy=nested --ignore-scripts`.
The build uses `npm ci` and removes the build manifest before copying scripts
into the application image.

Meteor installs `css-select`, `css-what` and `domutils` beside `svgo`.
The runtime manifest pins those existing packages directly so the hardener
replaces the physical copies in the bundle. The SVGO override selects the
reviewed selector major outside SVGO 2's declared range. Keep one copy of
each selector package, verify resolution from the actual consumers, and
exercise both inline styles and a CSS-embedded SVG through cssnano on every
build. Recheck the override against upstream requirements when changing SVGO.
The [operator dependency checks](../security-audit/operator-security-checks.md#dependency-coverage)
audit this lock independently from the application lock and the server bundle.

Meteor 3.6.4 supplies WebSocket driver 0.8.3 to Faye and ships another
copy under SockJS. The hardener verifies both upstream versions, replaces
the 0.7.5 nested copy and checks module resolution from each consumer.
An upstream layout or version change stops the build for review.

The release supplies patched `cookie` and `tmp` in WebApp. The hardener checks
those upstream copies and keeps the bundle's three affected `semver` 7 copies
on the fixed `7.8.6` release. The server bundle install applies the pin to its
own dependency tree. The hardener updates the copies bundled by Meteor Modules
and React Fast Refresh.

`ostrio:files@3.0.1` depends only on `eventemitter3` through npm; its obsolete
`lodash` replacement was removed. Do not recreate that dependency or skip
required checks conditionally to accommodate a changed bundle.

The Meteor compiler binds the locked UUID dependency for DDP and inter-process
messaging during compilation. Meteor records the physical Node entry point in
its server loader. The image build verifies that both package owners ship the
version used for compilation.
