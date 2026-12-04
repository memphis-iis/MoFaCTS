#!/usr/bin/env bash
set -euo pipefail

# Metadata only. Never print container environment, command arguments or mounts.
filters=()
if [[ $# == 2 && "$1" == --project && "$2" =~ ^[a-z0-9_-]+$ ]]; then
  filters=(--filter "label=com.docker.compose.project=$2")
elif [[ $# != 0 ]]; then
  echo 'Expected no arguments or --project COMPOSE_PROJECT' >&2
  exit 1
fi
containers=$(docker ps --all --quiet "${filters[@]}")
[[ -n "$containers" ]] || { echo 'No deployed containers observed' >&2; exit 1; }
docker inspect $containers --format '{"project":{{json (index .Config.Labels "com.docker.compose.project")}},"service":{{json (index .Config.Labels "com.docker.compose.service")}},"engineImageReference":{{json .Image}}}' |
  jq -se '
    if all(.[]; (.project | type) == "string" and (.service | type) == "string")
    then map({service: (.project + "/" + .service), engineImageReference})
    else error("Container has no Compose owner") end'
