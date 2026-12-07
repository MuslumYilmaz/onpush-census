#!/usr/bin/env bash
# The "Read the workspace" step of action.yml. Inputs arrive as INPUT_* variables; results go to
# $GITHUB_OUTPUT and $GITHUB_STEP_SUMMARY. ONPUSH_CENSUS_BIN overrides the npx command (used by the tests).
set -uo pipefail

action_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
workspace="${INPUT_PATH:-.}"
sarif="${INPUT_SARIF_FILE:-onpush-census.sarif}"
version="${INPUT_VERSION:-0.2}"

args=("$workspace" --format sarif --out "$sarif")
if [ -n "${INPUT_FAIL_ON:-}" ]; then args+=(--fail-on "$INPUT_FAIL_ON"); fi
if [ -n "${INPUT_EXCLUDE:-}" ]; then
  while IFS= read -r line; do
    for dir in ${line//,/ }; do
      [ -n "$dir" ] && args+=(--exclude "$dir")
    done
  done <<< "$INPUT_EXCLUDE"
fi
if [ "${INPUT_INCLUDE_TESTS:-false}" = "true" ]; then args+=(--include-tests); fi
if [ -n "${INPUT_MAJOR:-}" ]; then args+=(--major "$INPUT_MAJOR"); fi

if [ -n "${ONPUSH_CENSUS_BIN:-}" ]; then
  # shellcheck disable=SC2086
  $ONPUSH_CENSUS_BIN "${args[@]}"
  code=$?
else
  # Install into a scratch prefix instead of npx: npx would match a local project that carries the
  # same package name (this repository's own checkout, for one) and then fail to find the bin.
  prefix="$(mktemp -d)"
  if ! npm install --prefix "$prefix" --no-audit --no-fund --no-package-lock --silent "onpush-census@$version"; then
    echo "::error title=onpush-census::npm could not install onpush-census@$version."
    exit 1
  fi
  node "$prefix/node_modules/onpush-census/bin/onpush-census.mjs" "${args[@]}"
  code=$?
fi

if [ "$code" -ne 0 ] && [ "$code" -ne 1 ]; then
  echo "::error title=onpush-census::onpush-census exited with code $code before producing a report."
  exit "$code"
fi
if [ ! -s "$sarif" ]; then
  echo "::error title=onpush-census::no SARIF report was written to $sarif."
  exit 1
fi

node "$action_dir/scripts/action/summarize.mjs" "$sarif" "$code"
