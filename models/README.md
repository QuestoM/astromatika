# Optional on-device word checking

Reading, listening, role play and pace comparisons work without the recognition pack. Tapping ״לדבר״ plays the example. Only the record button asks for microphone access. A take ends about a second after the learner finishes speaking, with an eight-second limit and a manual stop option.

Choosing ״להוריד בדיקת מילים״ before or after recording starts the download inside the reader. The pack for English and Italian totals 33,129,154 bytes. The reader shows progress and offers retry or continued practice without recognition.

## Files and caching

The multilingual Whisper tiny model is a q5_1 quantization distributed by [ggerganov](https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-tiny-q5_1.bin). OpenAI's MIT license accompanies the model. The [model card](https://github.com/openai/whisper/blob/main/model-card.md) describes limitations including transcription errors across languages and populations.

The model's SHA-256 digest is `818710568da3ca15689e31a743197b520007872ff9576237bda97bd1b469c3d7`. Loopback servers serve the model from this directory. Cloud builds omit it and fetch the binary from the public repository on demand, without credentials or a referrer.

The separately licensed [whisper.cpp v1.7.6](https://github.com/ggml-org/whisper.cpp/releases/tag/v1.7.6) runtime lives in `assets/vendor/whisper`. Rebuild with Emscripten 3.1.74 by running `bash scripts/dialogue-build-local.sh path/to/whisper.cpp-1.7.6` from the repository root.

The worker uses `dialogue-local-cache.js` to verify the exact length and SHA-256 of both the model and the WebAssembly runtime before use. It caches these two public binaries in Cache Storage when available. A retry reuses valid files. A corrupt or missing file needs another download. If cache writes fail, the verified files still work in the current worker. Offline reuse assumes the reader, worker scripts and example audio are available.

## Privacy and checks

The worker can check successive takes in one practice sheet. Closing the sheet, switching targets, hiding the page, muting or disabling word checking terminates it. The reader keeps the latest take in memory for replay until the next attempt, target change, mute, page hide or close. Recordings and transcripts stay on the device. The reader compares the transcript in memory, discards it and highlights matching words from the original text. Recognition can miss valid speech. It awards no points and does not assess phoneme quality.

Run `node --test tests/dialogue-*.test.mjs` for the audio, matching and cache checks. Run `node tests/dialogue-speech.mjs` with Playwright Chromium and WebKit for the end-to-end flow. This uses an existing dialogue clip through a synthetic microphone, simulates a failed download and tests reuse while the model host is unavailable.
