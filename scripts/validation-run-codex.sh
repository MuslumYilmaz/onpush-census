#!/bin/zsh
# Context-free reader through the Codex CLI (ChatGPT login, no API key), one item per `codex exec`, same prompt files as the Claude readers.
#   scripts/validation-run-codex.sh <pack dir> <reader name> [parallelism=3] [limit]
# Env: CODEX_BIN (default: codex on PATH), CODEX_MODEL (default gpt-6-luna), CODEX_EFFORT (default xhigh).
# Each item runs with the user config ignored, no session persisted, a read-only sandbox and an empty directory as working root,
# so the model sees nothing but the prompt. Already-answered items are skipped, so an interrupted run resumes.
set -u
PACK="${1:A}"; READER="$2"; PAR="${3:-3}"; LIMIT="${4:-100000}"
CODEX_BIN="${CODEX_BIN:-codex}"; CODEX_MODEL="${CODEX_MODEL:-gpt-6-luna}"; CODEX_EFFORT="${CODEX_EFFORT:-xhigh}"
OUT="$PACK/readers/$READER"; mkdir -p "$OUT"
EMPTY="$(mktemp -d)"
export PACK OUT CODEX_BIN CODEX_MODEL CODEX_EFFORT EMPTY
[[ -f "$OUT/README.md" ]] || { echo "reader: $READER"; echo "cli: $("$CODEX_BIN" --version 2>&1)"; echo "model: $CODEX_MODEL"; echo "reasoning_effort: $CODEX_EFFORT"; echo "flags: --ignore-user-config --ephemeral --skip-git-repo-check -s read-only -C <empty dir>"; echo "started: $(date -u +%FT%TZ)"; } > "$OUT/README.md"
run_one() {
  local item="$1"; local id="${item:t:r}"; local out="$OUT/$id.txt"
  [[ -s "$out" ]] && return 0
  "$CODEX_BIN" exec --ignore-user-config --ephemeral --skip-git-repo-check -s read-only -C "$EMPTY" -m "$CODEX_MODEL" -c "model_reasoning_effort=\"$CODEX_EFFORT\"" -o "$out.tmp" - < "$item" > /dev/null 2> "$out.err"
  if [[ $? -eq 0 && -s "$out.tmp" ]]; then mv "$out.tmp" "$out"; rm -f "$out.err"; else echo "FAIL $id: $(tail -c 300 "$out.err" 2>/dev/null)"; rm -f "$out.tmp"; fi
}
typeset -f run_one > "$PACK/.run_one_codex.zsh"
ls "$PACK"/items/*.md | head -n "$LIMIT" | xargs -P "$PAR" -I{} zsh -c "source '$PACK/.run_one_codex.zsh'; run_one '{}'"
rm -f "$PACK/.run_one_codex.zsh"; rmdir "$EMPTY" 2>/dev/null
echo "done: $(ls "$OUT" | grep -c '\.txt$') answers in $OUT"
