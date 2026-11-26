#!/bin/zsh
# Runs context-free readers over a reading pack: one fresh `claude -p` session per item, no tools, no project
# context, from a neutral folder outside any repository. The reader sees only the prompt file.
#   scripts/validation-run.sh <pack dir> <model id> <reader name> [parallelism=4] [limit]
set -u
PACK="${1:A}"; MODEL="$2"; READER="$3"; PAR="${4:-4}"; LIMIT="${5:-100000}"
echo "pack=$PACK model=$MODEL reader=$READER parallel=$PAR limit=$LIMIT"
OUT="$PACK/readers/$READER"; mkdir -p "$OUT"
NEUTRAL="$HOME/Desktop/onpush-census-readers"; mkdir -p "$NEUTRAL"
SYSTEM="You are a senior Angular engineer reviewing one component. Follow the instructions in the message and answer only with the JSON object it asks for."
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
# zsh: export the function to xargs workers through a sub-shell
typeset -f run_one > "$NEUTRAL/.run_one.zsh"
ls "$PACK"/items/*.md | head -n "$LIMIT" | xargs -P "$PAR" -I{} zsh -c "source '$NEUTRAL/.run_one.zsh'; run_one '{}'"
echo "done: $(ls "$OUT" | grep -c '\.txt$') answers in $OUT"
