#!/bin/bash
# Installed on the manager as the forced command for the repository deploy key.
set -euo pipefail
cd "$HOME/.svitlonu31"
read -r GIT_COMMIT_SHA
read -r actor
[[ "$GIT_COMMIT_SHA" =~ ^[0-9a-f]{40}$ && "$actor" =~ ^[a-zA-Z0-9_.-]+$ ]] || exit 1
export GIT_COMMIT_SHA
export DOCKER_CONFIG
DOCKER_CONFIG=$(mktemp -d)
trap 'rm -rf "$DOCKER_CONFIG"' EXIT
docker login ghcr.io -u "$actor" --password-stdin
docker stack deploy --with-registry-auth --detach=false -c docker-stack.yml svitlonu31
image=$(docker service inspect -f '{{.Spec.TaskTemplate.ContainerSpec.Image}}' svitlonu31_app)
test "${image%@*}" = "ghcr.io/nu31hackerspace/svitlonu31:$GIT_COMMIT_SHA"
