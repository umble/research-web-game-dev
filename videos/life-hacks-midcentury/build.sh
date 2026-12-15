#!/bin/sh
# Rebuild "Five Little Fixes": sh build.sh [en|id]   (id = Bahasa Indonesia, needs network for edge-tts; needs the Lemo-Opuscar library with `setup.sh deps voice`, and ffmpeg 7+ for mux)
set -e
FL=${1:-en}; [ "$FL" = en ] && S= || S=_$FL
LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
P=$(cd "$(dirname "$0")" && pwd); PY=$LIB/.venv/bin/python
sh "$P/tools/fonts.sh"                                                              # fonts (OFL) -> fonts/
$PY "$LIB/core/audio/sampler.py" --need vibraphone vibraphone_hard flute flute_stac jazz_bass glockenspiel hihat sus_cymbal woodblock
cd "$LIB"
if [ "$FL" = en ]; then $PY core/tts/tts.py "$P/lines.json" "$P/voices"           # 1. voice: Kokoro af_sarah
else $PY "$P/tools/tts_id.py" "$P/lines_$FL.json" "$P/voices_$FL"; fi             #    or edge-tts id-ID-GadisNeural
[ "$FL" = en ] && $PY core/tts/asr_check.py "$P/lines.json" "$P/voices" || echo "speech check skipped (needs huggingface.co)"
$PY "$P/music/score.py"                                                             # 2. original score -> music/score.wav + hits.json
node core/render/events.mjs "$P" --size 1080x1920 --q lang=$FL --out "$P/events$S.json"                                  # 3. picture events -> events.json
[ "$FL" = en ] && $PY "$P/tools/cuecheck.py" || true                                                          # 4. picture hits vs grid + score
LANG_FILM=$FL $PY "$P/mix.py"                                                                  # 5. foley + voice + ducking + silences -> mix.wav
node core/render/readcheck.mjs "$P" --size 1080x1920 --q lang=$FL                               # 6. every on-screen text holds long enough
mkdir -p "$P/out"; node "$P/tools/cues.mjs" $FL > "$P/out/cues$S.json" && $PY core/render/srt.py "$P/out/cues$S.json" "$P/subtitles_$FL.srt"
node core/render/video.mjs "$P" --size 1080x1920 --fps 24 --workers 3 --q lang=$FL --out "$P/out/video24$S.mp4"
sh core/render/mux.sh "$P/out/video24$S.mp4" "$P/mix$S.wav" "$P/life-hacks-midcentury$S.mp4" 24 2   # -14 LUFS, light grain
node core/render/still.mjs "$P" 44 --q "nosubs=1&lang=$FL" --size 1080x1920 --prefix poster${S}_ --out "$P/out" && cp "$P/out/poster${S}_44.jpg" "$P/poster$S.jpg"
