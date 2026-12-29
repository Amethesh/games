#!/usr/bin/env bash
# One-time setup for the lesson video kit in a fresh container.
# Python packages, plus the speech models and the voice-cleaning model (kept outside the repo).
set -euo pipefail
MODELS="${LESSONKIT_MODELS:-/home/user/work/models}"
pip install -q numpy pillow "opencv-python-headless<5" sherpa-onnx soundfile scipy
mkdir -p "$MODELS"
cd "$MODELS"
for m in sherpa-onnx-zipformer-en-2023-06-26 sherpa-onnx-whisper-small.en; do
  if [ ! -d "$m" ]; then
    curl -sSfL -o "$m.tar.bz2" "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$m.tar.bz2"
    tar xjf "$m.tar.bz2" && rm "$m.tar.bz2" && rm -rf "$m/test_wavs"
  fi
done
[ -f std.rnnn ] || curl -sSfLO https://raw.githubusercontent.com/richardpl/arnndn-models/master/std.rnnn
echo "models in $MODELS"
