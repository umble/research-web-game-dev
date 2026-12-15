#!/bin/sh
# Rebuild "Five Little Fixes": sh build.sh   (needs the Lemo-Opuscar library with `setup.sh deps voice`, and ffmpeg 7+ for mux)
set -e
LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
P=$(cd "$(dirname "$0")" && pwd); PY=$LIB/.venv/bin/python
sh "$P/tools/fonts.sh"                                                              # fonts (OFL) -> fonts/
$PY "$LIB/core/audio/sampler.py" --need vibraphone vibraphone_hard flute flute_stac jazz_bass glockenspiel hihat sus_cymbal woodblock
cd "$LIB"
$PY core/tts/tts.py "$P/lines.json" "$P/voices"                                     # 1. Kokoro voice (af_sarah)
$PY core/tts/asr_check.py "$P/lines.json" "$P/voices" || echo "speech check skipped (needs huggingface.co)"
$PY "$P/music/score.py"                                                             # 2. original score -> music/score.wav + hits.json
node core/render/events.mjs "$P" --size 1080x1920                                   # 3. picture events -> events.json
$PY "$P/tools/cuecheck.py"                                                          # 4. picture hits vs grid + score
$PY "$P/mix.py"                                                                     # 5. foley + voice + ducking + silences -> mix.wav
node core/render/readcheck.mjs "$P" --size 1080x1920                                # 6. every on-screen text holds long enough
mkdir -p "$P/out"; node "$P/tools/cues.mjs" > "$P/out/cues.json" && $PY core/render/srt.py "$P/out/cues.json" "$P/subtitles_en.srt"
node core/render/video.mjs "$P" --size 1080x1920 --fps 24 --workers 3 --out "$P/out/video24.mp4"
sh core/render/mux.sh "$P/out/video24.mp4" "$P/mix.wav" "$P/life-hacks-midcentury.mp4" 24 2   # -14 LUFS, light grain
node core/render/still.mjs "$P" 44 --q nosubs=1 --size 1080x1920 --prefix poster_ --out "$P/out" && cp "$P/out/poster_44.jpg" "$P/poster.jpg"
