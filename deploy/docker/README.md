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

Meteor 3.6.2 supplies WebSocket driver 0.8.3 to Faye and ships another
copy under SockJS. The hardener verifies both upstream versions, replaces
the 0.7.5 nested copy and checks module resolution from each consumer.
An upstream layout or version change stops the build for review.

`ostrio:files@3.0.1` depends only on `eventemitter3` through npm; its obsolete
`lodash` replacement was removed. Do not recreate that dependency or skip
required checks conditionally to accommodate a changed bundle.

The Meteor compiler binds the locked UUID dependency for DDP and inter-process
messaging during compilation. Meteor records the physical Node entry point in
its server loader. The image build verifies that both package owners ship the
version used for compilation.
