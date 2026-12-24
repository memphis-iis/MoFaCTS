# Official MongoDB binaries and entrypoint with maintained Wolfi runtime packages.
# Preserve the existing UID/GID, database layout and complete database tool set.
# MoFaCTS owns this container integration; see the complete-system release guide.
FROM golang:1.27.5-alpine@sha256:373193bcdbf03ded14f4fce730caddd5fd877bebf719d7829c50a75589e45c8d AS go
FROM node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS yaml
WORKDIR /yaml
RUN npm pack js-yaml@3.15.2 \
    && tar -xzf js-yaml-3.15.2.tgz

FROM mongo:8.0.40@sha256:c64925bc6136f6046740ea268a9d0e6a989121bbc4bb788c944520005c368fb6 AS runtime

FROM runtime AS utilities
COPY --from=go /usr/local/go /usr/local/go
ENV PATH="/usr/local/go/bin:${PATH}" GOMAXPROCS=2 GOFLAGS="-p=2"
RUN apt-get update \
    && apt-get install -y --no-install-recommends git gcc libc6-dev libsasl2-dev libkrb5-dev
ADD --checksum=sha256:2b70da8a5480fafedc16bb1fc91b572f064d03df736cbd91a616af2f1b66ab51 https://github.com/tianon/gosu/archive/29b939aa5bd4dc588af765b8248f6e39150d2565.tar.gz /tmp/gosu.tar.gz
RUN mkdir /gosu \
    && tar -xzf /tmp/gosu.tar.gz -C /gosu --strip-components=1 \
    && git clone --depth 1 --branch 100.20.1 https://github.com/mongodb/mongo-tools.git /tools \
    && test "$(git -C /tools rev-parse HEAD)" = 99fd6bc7140e31e0287a9b4ef7e03194d834c7f0
WORKDIR /gosu
RUN go get golang.org/x/sys@v0.44.0 \
    && CGO_ENABLED=0 go build -trimpath -o /out/gosu .
WORKDIR /tools
RUN go mod edit -require=golang.org/x/crypto@v0.59.0 -require=golang.org/x/net@v0.64.0 \
    && go mod tidy \
    && go mod vendor \
    && ./make build

FROM cgr.dev/chainguard/wolfi-base@sha256:0832f44406b8c9adac5783a829e2cae1daa7a7f32f56e61135f13151995385fc
# The official MongoDB binaries link OpenSSL 3. Wolfi also offers OpenSSL 4.
RUN apk update && apk upgrade && apk add --no-cache bash coreutils findutils jq curl libgcc numactl \
    openssl-3.6 openssl-3.6-libssl openssl-3.6-libcrypto dpkg procps \
    && mkdir -p /data/db /data/configdb /docker-entrypoint-initdb.d \
    && addgroup -g 999 mongodb && adduser -D -u 999 -G mongodb -h /data/db -s /bin/bash mongodb \
    && chown -R mongodb:mongodb /data/db /data/configdb
COPY --from=runtime /usr/bin/mongod /usr/bin/mongos /usr/bin/mongosh /usr/bin/
COPY --from=utilities /tools/bin/ /usr/bin/
COPY --from=utilities /out/gosu /usr/local/bin/gosu
COPY --from=runtime /usr/local/bin/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
COPY --from=runtime /js-yaml.js /js-yaml.js
COPY --from=yaml /yaml/package/ /opt/js-yaml/
ENV HOME=/data/db MONGO_VERSION=8.0.40
RUN gosu mongodb true \
    && mongod --version | grep -Fx "db version v$MONGO_VERSION" \
    && mongosh --version && mongodump --version && mongorestore --version
VOLUME /data/db /data/configdb
EXPOSE 27017
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["mongod"]
