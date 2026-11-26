#!/bin/zsh
# Runs fresh adjudicator sessions over <pack>/adjudication/items; same recipe as validation-run.sh.
#   scripts/validation-adjudicate-run.sh <pack dir> <model id> <name> [parallelism=4]
set -u
PACK="${1:A}"; MODEL="$2"; READER="$3"; PAR="${4:-4}"
ADJ="${ADJ_DIR:-adjudication}"
OUT="$PACK/$ADJ/readers/$READER"; mkdir -p "$OUT"
NEUTRAL="$HOME/Desktop/onpush-census-readers"; mkdir -p "$NEUTRAL"
SYSTEM="You are a senior Angular engineer adjudicating a disagreement about one component. Follow the instructions in the message and answer only with the JSON object it asks for."
export PACK OUT MODEL SYSTEM NEUTRAL
run_one() {
  local item="$1"; local id="${item:t:r}"; local out="$OUT/$id.txt"
  [[ -s "$out" ]] && return 0
  cd "$NEUTRAL" || return 1
  env -i HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" SHELL=/bin/zsh PATH="/usr/bin:/bin:/usr/sbin:/sbin:$HOME/.local/bin" LANG=en_US.UTF-8 TERM=dumb \
    claude -p --model "$MODEL" --system-prompt "$SYSTEM" --tools "" --setting-sources project --strict-mcp-config --no-chrome --no-session-persistence \
    < "$item" > "$out.tmp" 2> "$out.err"
  if [[ $? -eq 0 && -s "$out.tmp" ]]; then mv "$out.tmp" "$out"; rm -f "$out.err"; else echo "FAIL $id: $(tail -c 400 "$out.err")"; rm -f "$out.tmp"; fi
}
typeset -f run_one > "$NEUTRAL/.run_adj.zsh"
ls "$PACK"/$ADJ/items/*.md | xargs -P "$PAR" -I{} zsh -c "source '$NEUTRAL/.run_adj.zsh'; run_one '{}'"
echo "done: $(ls "$OUT" | grep -c '\.txt$') answers in $OUT"
