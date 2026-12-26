#!/usr/bin/env bash
set -euo pipefail

scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT
destination="$PWD/public/runtime"
mkdir -p "$destination/onnx" "$destination/mp4"

npm pack onnxruntime-web@1.22.0 --pack-destination "$scratch" --silent >/dev/null
tar -xzf "$scratch/onnxruntime-web-1.22.0.tgz" -C "$scratch" \
  package/dist/ort.wasm.min.mjs package/dist/ort-wasm-simd-threaded.mjs \
  package/dist/ort-wasm-simd-threaded.wasm
cp "$scratch"/package/dist/*.mjs "$scratch"/package/dist/*.wasm "$destination/onnx/"
curl --fail --silent --show-error --location --retry 2 \
  https://raw.githubusercontent.com/microsoft/onnxruntime/v1.22.0/LICENSE \
  -o "$destination/onnx/LICENSE"

npm pack mp4-muxer@5.2.2 --pack-destination "$scratch" --silent >/dev/null
tar -xzf "$scratch/mp4-muxer-5.2.2.tgz" -C "$scratch" package/build/mp4-muxer.mjs package/LICENSE
cp "$scratch/package/build/mp4-muxer.mjs" "$scratch/package/LICENSE" "$destination/mp4/"

mkdir -p "$destination/iris"
npm pack @mediapipe/tasks-vision@0.10.21 --pack-destination "$scratch" --silent >/dev/null
tar -xzf "$scratch/mediapipe-tasks-vision-0.10.21.tgz" -C "$scratch" package/vision_bundle.mjs package/wasm
cp "$scratch/package/vision_bundle.mjs" "$destination/iris/"
cp -R "$scratch/package/wasm" "$destination/iris/"
curl --fail --silent --show-error --location --retry 2 \
  https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task \
  -o "$destination/iris/face_landmarker.task"
printf '%s  %s\n' 64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff \
  "$destination/iris/face_landmarker.task" | sha256sum --check
curl --fail --silent --show-error --location --retry 2 \
  https://raw.githubusercontent.com/google-ai-edge/mediapipe/v0.10.21/LICENSE \
  -o "$destination/iris/LICENSE"
