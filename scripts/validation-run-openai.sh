#!/bin/zsh
# Context-free reader through the OpenAI API, one item per request, same prompt files as the Claude readers.
#   scripts/validation-run-openai.sh <pack dir> <model> <reader name> [parallelism=4] [limit]
# The key is read from OPENAI_API_KEY or from ~/.config/onpush-census/openai.env (a line `OPENAI_API_KEY=...`); it is never printed.
set -u
PACK="${1:A}"; MODEL="$2"; READER="$3"; PAR="${4:-4}"; LIMIT="${5:-100000}"
if [[ -z "${OPENAI_API_KEY:-}" && -f "$HOME/.config/onpush-census/openai.env" ]]; then source "$HOME/.config/onpush-census/openai.env"; fi
[[ -z "${OPENAI_API_KEY:-}" ]] && { echo "OPENAI_API_KEY is not set (export it or put it in ~/.config/onpush-census/openai.env)"; exit 1; }
OUT="$PACK/readers/$READER"; mkdir -p "$OUT"
export PACK OUT MODEL OPENAI_API_KEY
run_one() {
  local item="$1"; local id="${item:t:r}"; local out="$OUT/$id.txt"
  [[ -s "$out" ]] && return 0
  node -e '
    const fs = require("fs");
    const prompt = fs.readFileSync(process.argv[1], "utf8");
    const body = { model: process.env.MODEL, input: [{ role: "system", content: "You are a senior Angular engineer reviewing one component. Follow the instructions in the message and answer only with the JSON object it asks for." }, { role: "user", content: prompt }] };
    fetch("https://api.openai.com/v1/responses", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: JSON.stringify(body) })
      .then(async (r) => { const j = await r.json(); if (!r.ok) { console.error(JSON.stringify(j).slice(0, 400)); process.exit(1); }
        const text = (j.output || []).flatMap((o) => o.content || []).filter((c) => c.type === "output_text").map((c) => c.text).join("\n") || j.output_text || "";
        if (!text.trim()) { console.error("empty answer"); process.exit(1); }
        fs.writeFileSync(process.argv[2], text); })
      .catch((e) => { console.error(String(e)); process.exit(1); });
  ' "$item" "$out.tmp" 2> "$out.err"
  if [[ $? -eq 0 && -s "$out.tmp" ]]; then mv "$out.tmp" "$out"; rm -f "$out.err"; else echo "FAIL $id: $(tail -c 300 "$out.err")"; rm -f "$out.tmp"; fi
}
typeset -f run_one > "$PACK/.run_one_openai.zsh"
ls "$PACK"/items/*.md | head -n "$LIMIT" | xargs -P "$PAR" -I{} zsh -c "source '$PACK/.run_one_openai.zsh'; run_one '{}'"
rm -f "$PACK/.run_one_openai.zsh"
echo "done: $(ls "$OUT" | grep -c '\.txt$') answers in $OUT"
