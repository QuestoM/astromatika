# Optional offline speech recognition

The multilingual Whisper tiny model is a q5_1 quantization distributed by [ggerganov](https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-tiny-q5_1.bin). OpenAI's MIT license accompanies the model. The [model card](https://github.com/openai/whisper/blob/main/model-card.md) describes limitations including transcription errors across languages and populations.

SHA-256 is `818710568da3ca15689e31a743197b520007872ff9576237bda97bd1b469c3d7`. The browser worker verifies the digest before loading. On loopback the model comes from this directory. The cloud builds omit it and the optional download uses the public repository. Only model bytes are cached. A failed download leaves the local listening and pacing exercise available.

The separately licensed [whisper.cpp v1.7.6](https://github.com/ggml-org/whisper.cpp/releases/tag/v1.7.6) runtime lives in `assets/vendor/whisper`. Rebuild with Emscripten 3.1.74 by running `bash scripts/dialogue-build-local.sh path/to/whisper.cpp-1.7.6` from the repository root. The page uses audio samples for local playback and comparison. The worker terminates after one attempt. Transcripts are compared in memory and discarded. Matching marks recognized words, with no penalty and no inference of phoneme quality.
