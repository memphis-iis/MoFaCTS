# Official MongoDB binaries and entrypoint with maintained Wolfi runtime packages.
# Preserve the existing UID/GID, database layout and complete database tool set.
# MoFaCTS owns this container integration; see the complete-system release guide.
FROM golang:1.27.4-alpine@sha256:70bd7ddea8b6cbe5d6943cde279d6b67feb10cc924fb9100d1d8757c1575b280 AS go
FROM node:26.13.1-alpine@sha256:6bd9ab43c0ec0190ca7b2d193906cb8b7edf6e7f4afa43ddeccd6452710bffb5 AS yaml
WORKDIR /yaml
RUN npm pack js-yaml@3.15.2 \
    && tar -xzf js-yaml-3.15.2.tgz

FROM mongo:8.0.38@sha256:9441accde1ef1963cd2c03f8b375d0e68fd0eec1ee087fb5735a4a688023e4f4 AS runtime

RUN apt-get update \
    && apt-get upgrade -y \
    && rm -rf /var/lib/apt/lists/*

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
RUN go mod edit -require=golang.org/x/crypto@v0.59.0 -require=golang.org/x/net@v0.62.0 \
    && go mod tidy \
    && go mod vendor \
    && ./make build

FROM cgr.dev/chainguard/wolfi-base@sha256:2e22ccbdda930c47e6b315a6a41a7480c595fc0a0ddfadda0fad58b1edb86e54
RUN apk update && apk upgrade && apk add --no-cache bash coreutils findutils jq curl libgcc numactl openssl dpkg procps \
    && mkdir -p /data/db /data/configdb /docker-entrypoint-initdb.d \
    && addgroup -g 999 mongodb && adduser -D -u 999 -G mongodb -h /data/db -s /bin/bash mongodb \
    && chown -R mongodb:mongodb /data/db /data/configdb
COPY --from=runtime /usr/bin/mongod /usr/bin/mongos /usr/bin/mongosh /usr/bin/
COPY --from=utilities /tools/bin/ /usr/bin/
COPY --from=utilities /out/gosu /usr/local/bin/gosu
COPY --from=runtime /usr/local/bin/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
COPY --from=runtime /js-yaml.js /js-yaml.js
COPY --from=yaml /yaml/package/ /opt/js-yaml/
ENV HOME=/data/db MONGO_VERSION=8.0.38
RUN gosu mongodb true && mongod --version && mongosh --version && mongodump --version && mongorestore --version
VOLUME /data/db /data/configdb
EXPOSE 27017
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["mongod"]
