#!/bin/sh
# Installs the pinned Blood compiler on Linux, for CI and the Docker image: install-blood.sh DIR
# On your own computer, use Blood's installer instead (see the README).
set -eu

# Keep in step with "toolchain" in server/package.blood. The checksums are in the release's SHA256SUMS.txt.
version=0.0.19
case "$(uname -m)" in
  x86_64) arch=x86_64 sha256=1ed9c1a22f26a5de04901a0cd2ac4e5dc86fc74dc1151231d30cc01f88a1b9c8 ;;
  aarch64) arch=arm64 sha256=248d179c4d42c238a05ab8508b5de2c9ee32782290532274e8056393e46d1e90 ;;
  *) echo "Blood has no Linux build for $(uname -m)" >&2; exit 1 ;;
esac

archive=$(mktemp)
trap 'rm -f "$archive"' EXIT
curl -fsSL --retry 3 -o "$archive" \
  "https://github.com/anomalyco/blood/releases/download/v$version/blood-$version-linux-$arch.tar.gz"
echo "$sha256  $archive" | sha256sum -c - >/dev/null
mkdir -p "$1"
tar -xzf "$archive" -C "$1"
