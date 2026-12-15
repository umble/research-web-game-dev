#!/bin/sh
# Rebuild "The Living Book · 1 — Why Is the Sky Blue?": sh build.sh
# Needs the Lemo-Opuscar library (setup.sh deps voice music) and ffmpeg 7+ on PATH for mux.
set -e
LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
P=$(cd "$(dirname "$0")" && pwd); PY=$LIB/.venv/bin/python
$PY "$LIB/core/audio/sampler.py" --need glockenspiel violins_pizz cellos_pizz clarinet clarinet_stac sus_cymbal
cd "$LIB"
$PY core/tts/tts.py "$P/lines.json" "$P/voices"                                   # 1. narrator: Kokoro bf_emma
$PY core/tts/asr_check.py "$P/lines.json" "$P/voices" || echo "speech check skipped (needs huggingface.co)"
$PY "$P/music/score.py"                                                            # 2. score -> music/score.wav + hits.json
node core/render/events.mjs "$P" --size 1080x1920 --out "$P/events.json"          # 3. picture events
$PY "$P/mix.py"                                                                    # 4. foley + voice + ducking + hush -> mix.wav
node core/render/readcheck.mjs "$P" --size 1080x1920 --q textonly=1                              # 5. on-screen text holds long enough
mkdir -p "$P/out"; node "$P/tools/cues.mjs" > "$P/out/cues.json" && $PY core/render/srt.py "$P/out/cues.json" "$P/subtitles_en.srt"
node core/render/video.mjs "$P" --size 1080x1920 --fps 30 --workers 3 --out "$P/out/video30.mp4"
sh core/render/mux.sh "$P/out/video30.mp4" "$P/mix.wav" "$P/living-book-sky-blue.mp4" 30 2   # -14 LUFS, light grain
node core/render/still.mjs "$P" 47.5 --q nosubs=1 --size 1080x1920 --prefix poster_ --out "$P/out" && cp "$P/out/poster_47.5.jpg" "$P/poster.jpg"
