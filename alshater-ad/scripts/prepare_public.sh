#!/usr/bin/env bash
# Copies production assets into remotion/public (Remotion serves files from there).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
P="$ROOT/remotion/public"
mkdir -p "$P/img"
cp "$ROOT"/assets/images/* "$P/img/"
mkdir -p "$P/brand" && cp "$ROOT"/assets/brand/wordmark.png "$P/brand/"
mkdir -p "$P/balady" && cp "$ROOT"/assets/balady/presenter.png "$P/balady/"
mkdir -p "$P/trademark" && cp "$ROOT"/assets/trademark/certificate.jpg "$P/trademark/"
mkdir -p "$P/inspection" && cp "$ROOT"/assets/inspection/report_blurred.jpg "$P/inspection/"
mkdir -p "$P/linking" && cp "$ROOT"/assets/linking/s1_blurred.jpg "$ROOT"/assets/linking/s3_blurred.jpg "$P/linking/"
echo "public/ ready"
