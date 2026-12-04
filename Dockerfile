# One owner for context inputs. No tools, tests or qualification checks run here.
FROM scratch AS source_inputs
COPY ./deploy/docker/ /deploy/docker/
COPY ./mofacts/ /mofacts/
COPY ./learning-components/ /learning-components/
COPY ./packages/ /packages/
COPY ./Dockerfile ./.dockerignore /

# Explicitly selected acquisition target; not an ordinary-build dependency.
FROM source_inputs AS source_capture

# Observe exact inputs before any npm/Meteor transformation. The existing pinned
# Node image is also used by dependency/runtime stages. No tests run here.
FROM node:26.13.1-alpine@sha256:6bd9ab43c0ec0190ca7b2d193906cb8b7edf6e7f4afa43ddeccd6452710bffb5 AS source_observation
ARG MOFACTS_SOURCE_SNAPSHOT_DIGEST_SHA256=
ARG MOFACTS_SOURCE_REVISION=unknown
ARG MOFACTS_SOURCE_INCLUDED_UNCOMMITTED_LOCAL_CHANGES=
COPY --from=source_inputs / /captured-source/
RUN node /captured-source/mofacts/scripts/security-audit/qualification/imageSourceObservation.mjs \
    /captured-source /source-observation.json "$MOFACTS_SOURCE_SNAPSHOT_DIGEST_SHA256" "$MOFACTS_SOURCE_REVISION" "$MOFACTS_SOURCE_INCLUDED_UNCOMMITTED_LOCAL_CHANGES"

# Build-only proof transfer, separate from the source snapshot it describes.
ARG MOFACTS_VERIFICATION_BUNDLE_SHA256=
RUN --mount=type=secret,id=mofacts_verification_bundle node /captured-source/mofacts/scripts/security-audit/qualification/imageVerificationBundle.mjs \
    /source-observation.json /captured-source/mofacts/.meteor/release /run/secrets/mofacts_verification_bundle \
    /verification-artifacts "$MOFACTS_VERIFICATION_BUNDLE_SHA256"

# Meteor records physical npm entry points while compiling server packages.
# Supply the locked UUID package at compilation so the emitted loader and
# the packaged module use the same entry point.
FROM node:26.13.1-alpine@sha256:6bd9ab43c0ec0190ca7b2d193906cb8b7edf6e7f4afa43ddeccd6452710bffb5 AS compiler_npm
WORKDIR /compiler-npm
COPY --from=source_observation /captured-source/deploy/docker/runtime-npm/ ./
RUN npm ci --install-strategy=nested --omit=dev --ignore-scripts --no-audit --no-fund

# This digest-pinned image bootstraps the Meteor CLI. From the application
# directory, the CLI springboards to the exact release in .meteor/release;
# assert that toolchain below rather than using the bootstrap release to build.
FROM geoffreybooth/meteor-base:3.6@sha256:e28bce299f859a5fa6f7ead6936e34f253c255c7b0131e3251ab9c79f9773d75 AS meteor_builder
ENV METEOR_ALLOW_SUPERUSER=1
ENV APP_SOURCE_FOLDER=/opt/mofacts

# Meteor's public uWebSockets.js dependency must use HTTPS even when npm emits
# an SSH-form URL. Keep the same repository/ref; no SSH client or credentials.
# This config belongs only to meteor_builder and is not copied into runtime.
RUN git config --global --add url.https://github.com/unetworking/uWebSockets.js.insteadOf ssh://git@github.com/unetworking/uWebSockets.js && \
    git config --global --add url.https://github.com/unetworking/uWebSockets.js.insteadOf git@github.com:unetworking/uWebSockets.js

# Use the repo-owned deploy scripts so deploy/ is the only source of truth.
COPY --from=source_observation /captured-source/deploy/docker/ $SCRIPTS_FOLDER/
RUN sed -i 's/\r$//' $SCRIPTS_FOLDER/*.sh && \
    chmod +x $SCRIPTS_FOLDER/*.sh

# Function: copy application source into container build context.
COPY --from=source_observation /captured-source/mofacts/ $APP_SOURCE_FOLDER/

# Function: copy root-level source roots used by the application.
# Relative imports from /opt/learning-components/... resolve the app as
# /opt/mofacts, matching the repository layout during local development.
COPY --from=source_observation /captured-source/learning-components/ /opt/learning-components/
COPY --from=source_observation /captured-source/packages/ /opt/packages/

# Function: clear Meteor cache so the image build compiles from a clean state.
RUN echo "[Function] Clean Meteor local cache" && \
    rm -rf $APP_SOURCE_FOLDER/.meteor/local

# Function: select the project's exact Meteor toolchain and expose its Node to
# dependency-installation scripts and Rspack child processes before either runs.
RUN cd $APP_SOURCE_FOLDER && \
    echo "[Function] Select project Meteor toolchain" && \
    sha256sum .meteor/release .meteor/packages .meteor/versions package.json package-lock.json > /tmp/mofacts-toolchain.sha256 && \
    test "$(tr -d '\r' < .meteor/release)" = "METEOR@3.6.2" && \
    test "$(meteor --version)" = "Meteor 3.6.2" && \
    test "$(meteor node --version)" = "v26.13.1" && \
    test "$(meteor npm --version)" = "11.20.0" && \
    test "$(meteor node -p 'process.versions.undici')" = "8.12.4" && \
    NODE_BIN="$(meteor node -p 'process.execPath')" && \
    echo "[Function] Link Meteor node binary for /usr/bin/env node" && \
    test "$("$NODE_BIN" --version)" = "v26.13.1" && \
    ln -sf "$NODE_BIN" /usr/local/bin/node

# Function: install app npm dependencies used by Meteor build.
RUN cd $APP_SOURCE_FOLDER && \
    echo "[Function] Install app dependencies" && \
    METEOR_ALLOW_SUPERUSER=1 meteor npm ci && \
    METEOR_ALLOW_SUPERUSER=1 meteor update --npm && \
    sha256sum --check /tmp/mofacts-toolchain.sha256

# Review the Meteor-owned versions if an upstream package layout changes.
RUN node -e 'for (const owner of ["ddp-server/3.6.2", "inter-process-messaging/0.1.4"]) { if (require("/root/.meteor/packages/" + owner + "/npm/node_modules/uuid/package.json").version !== "8.3.2") throw Error("Review Meteor UUID package " + owner) }'

# The read-only compiler inputs last only for this build instruction.
RUN --mount=type=bind,from=compiler_npm,source=/compiler-npm/node_modules/uuid,target=/root/.meteor/packages/ddp-server/3.6.2/npm/node_modules/uuid \
    --mount=type=bind,from=compiler_npm,source=/compiler-npm/node_modules/uuid,target=/root/.meteor/packages/inter-process-messaging/0.1.4/npm/node_modules/uuid \
    cd $APP_SOURCE_FOLDER && \
    mkdir -p $APP_BUNDLE_FOLDER && \
    BUILD_LOG=/tmp/meteor-build.log && \
    for i in 1 2 3; do \
      echo "Meteor build attempt $i"; \
      if NODE_PATH=$APP_SOURCE_FOLDER/node_modules:/root/.meteor/packages/node_modules \
        TOOL_NODE_FLAGS=--max-old-space-size=8000 \
        meteor build --allow-superuser --directory $APP_BUNDLE_FOLDER --server-only \
        >"$BUILD_LOG" 2>&1; then \
        sha256sum --check /tmp/mofacts-toolchain.sha256 || exit 1; \
        echo "Meteor build succeeded on attempt $i"; \
        awk 'tolower($0) ~ /warning/ { lines = 12 } lines > 0 { print; lines-- }' "$BUILD_LOG"; \
        exit 0; \
      fi; \
      echo "Meteor build failed on attempt $i. Key diagnostics:" >&2; \
      grep -aniE "error|failed|exception|syntaxerror|errors prevented|cannot find module|warn(ing)?" "$BUILD_LOG" | tail -n 200 >&2 || true; \
      echo "Last 120 lines from full build log:" >&2; \
      tail -n 120 "$BUILD_LOG" >&2 || true; \
      echo "Meteor build failed; retrying in 10s..." >&2; \
      sleep 10; \
    done; \
    echo "Meteor build failed after 3 attempts" >&2; \
    exit 1


# Use the exact Node release bundled by Meteor 3.6.2.
FROM node:26.13.1-alpine@sha256:6bd9ab43c0ec0190ca7b2d193906cb8b7edf6e7f4afa43ddeccd6452710bffb5 AS bundle_deps_builder

ENV APP_BUNDLE_FOLDER /opt/bundle
ENV SCRIPTS_FOLDER /docker
ARG ALPINE_PRIMARY_MIRROR=https://dl-cdn.alpinelinux.org/alpine
ARG ALPINE_FALLBACK_MIRROR=https://dl-2.alpinelinux.org/alpine

RUN test "$(node --version)" = "v26.13.1" && \
    test "$(npm --version)" = "11.20.0" && \
    test "$(node -p 'process.versions.undici')" = "8.12.4"

# Function: install OS build dependencies for native module compilation.
# These stay in this intermediate image and are excluded from final runtime image.
RUN set -eux; \
    ALPINE_BRANCH="v$(cut -d. -f1,2 /etc/alpine-release)"; \
    install_with_mirror() { \
      mirror="$1"; \
      printf '%s\n' \
        "${mirror}/${ALPINE_BRANCH}/main" \
        "${mirror}/${ALPINE_BRANCH}/community" > /etc/apk/repositories; \
      apk update && apk add --no-cache bash g++ make python3; \
    }; \
    install_with_mirror "$ALPINE_PRIMARY_MIRROR" || install_with_mirror "$ALPINE_FALLBACK_MIRROR"

# Function: copy startup scripts from Meteor builder stage.
COPY --from=meteor_builder $SCRIPTS_FOLDER $SCRIPTS_FOLDER/

# Function: copy compiled app bundle from Meteor builder stage.
COPY --from=meteor_builder $APP_BUNDLE_FOLDER/bundle $APP_BUNDLE_FOLDER/bundle/

# Keep the Meteor native rebuild tools in the build stage. The server's
# install script uses their executables before its production dependencies ship.
RUN cd $APP_BUNDLE_FOLDER/bundle/programs/server && \
    node -e 'const { dependencies: d } = require("./package.json"); if (d["node-gyp"] !== "10.2.0" || d["@mapbox/node-pre-gyp"] !== "2.0.3") throw Error("Review native rebuild dependency ownership")' && \
    npm pkg set "devDependencies.node-gyp=12.2.0" "devDependencies.@mapbox/node-pre-gyp=2.0.3" && \
    npm pkg delete "dependencies.node-gyp" "dependencies.@mapbox/node-pre-gyp" && \
    npm pkg set "dependencies.underscore=1.13.8"

# Function: install server npm deps and run high-severity npm audit.
# Do not force native modules to rebuild from source here; packages like argon2
# can use prebuilt binaries, while source rebuilds make the image build depend
# on external Node header downloads.
RUN bash $SCRIPTS_FOLDER/build-meteor-npm-dependencies.sh && \
    cd $APP_BUNDLE_FOLDER/bundle/programs/server && npm prune --omit=dev --ignore-scripts && \
    test ! -e node_modules/node-gyp && test ! -e node_modules/@mapbox/node-pre-gyp && \
    bash $SCRIPTS_FOLDER/harden-runtime-npm-dependencies.sh && \
    rm -rf "$SCRIPTS_FOLDER/runtime-npm" && \
    echo "[Function] Install bundle npm dependencies and audit" && \
    cd $APP_BUNDLE_FOLDER/bundle/programs/server && \
    npm audit --omit=dev --audit-level=high


# Start another Docker stage, so that the final image doesn't contain the layer with the build dependencies
# See previous FROM line; this must match
FROM node:26.13.1-alpine@sha256:6bd9ab43c0ec0190ca7b2d193906cb8b7edf6e7f4afa43ddeccd6452710bffb5 AS runtime

ARG MOFACTS_SOURCE_REVISION=unknown
LABEL org.opencontainers.image.revision=$MOFACTS_SOURCE_REVISION
COPY --from=source_observation /source-observation.json /opt/mofacts-source-observation.json
COPY --from=source_observation /verification-artifacts/ /opt/

ENV APP_BUNDLE_FOLDER /opt/bundle
ENV SCRIPTS_FOLDER /docker
ARG ALPINE_PRIMARY_MIRROR=https://dl-cdn.alpinelinux.org/alpine
ARG ALPINE_FALLBACK_MIRROR=https://dl-2.alpinelinux.org/alpine

# Function: install runtime OS dependencies only.
RUN set -eux; \
    ALPINE_BRANCH="v$(cut -d. -f1,2 /etc/alpine-release)"; \
    install_with_mirror() { \
      mirror="$1"; \
      printf '%s\n' \
        "${mirror}/${ALPINE_BRANCH}/main" \
        "${mirror}/${ALPINE_BRANCH}/community" > /etc/apk/repositories; \
      apk update && apk upgrade --no-cache && apk add --no-cache bash ca-certificates font-dejavu imagemagick; \
    }; \
    install_with_mirror "$ALPINE_PRIMARY_MIRROR" || install_with_mirror "$ALPINE_FALLBACK_MIRROR"

# Function: copy startup scripts and fully-built bundle from dependency builder stage.
COPY --from=bundle_deps_builder $SCRIPTS_FOLDER $SCRIPTS_FOLDER/

# Function: copy app bundle with built dependencies from dependency builder stage.
COPY --from=bundle_deps_builder $APP_BUNDLE_FOLDER/bundle $APP_BUNDLE_FOLDER/bundle/

# Function: verify the bundle/runtime toolchain before removing npm.
RUN test "$(cat "$APP_BUNDLE_FOLDER/bundle/.node_version.txt")" = "v26.13.1" && \
    test "$(node --version)" = "v26.13.1" && \
    test "$(npm --version)" = "11.20.0" && \
    test "$(node -p 'process.versions.undici')" = "8.12.4"

# Function: remove platform-specific binaries not needed in linux container runtime.
RUN rm -rf $APP_BUNDLE_FOLDER/bundle/programs/server/npm/node_modules/@swc/core-darwin* \
           $APP_BUNDLE_FOLDER/bundle/programs/server/npm/node_modules/@swc/core-linux-x64-gnu \
           $APP_BUNDLE_FOLDER/bundle/programs/server/npm/node_modules/@swc/core-win32* && \
    find $APP_BUNDLE_FOLDER/bundle/programs/server/npm/node_modules -type d -name "*darwin*" -exec rm -rf {} + 2>/dev/null || true; \
    rm -rf /docker/node_modules /docker/package.json /docker/package-lock.json; \
    rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx

# Start app
ENTRYPOINT ["/docker/entrypoint.sh"]

CMD ["node", "main.js"]
