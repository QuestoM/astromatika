// Local, single-utterance recognition. No prompt, grammar, transcript history or logging.
#include "whisper.h"
#include <string>
#include <algorithm>
#include <emscripten.h>
static whisper_context* ctx = nullptr;
static void silence(enum ggml_log_level, const char*, void*) {}
extern "C" {
EMSCRIPTEN_KEEPALIVE int prepare(void* bytes, int length) {
    if (ctx) return 1;
    whisper_log_set(silence,nullptr);
    auto params = whisper_context_default_params();
    params.use_gpu = false;
    ctx = whisper_init_from_buffer_with_params(bytes,length,params);
    return ctx != nullptr;
}

EMSCRIPTEN_KEEPALIVE const char* recognize(float* samples, int length, int italian) {
    static std::string result;
    result.clear();
    if (!ctx || length < 16000 || length > 16000 * 12) return "";
    auto p = whisper_full_default_params(WHISPER_SAMPLING_BEAM_SEARCH);
    p.n_threads = 1;
    p.translate = false;
    p.print_special = p.print_progress = p.print_realtime = p.print_timestamps = false;
    p.language = italian ? "it" : "en";
    // Whisper uses timestamp tokens to finish a short utterance. Suppressing
    // them can cause the decoder to repeat a single line until max_tokens.
    p.single_segment = p.no_context = true;
    p.no_timestamps = false;
    p.temperature = p.temperature_inc = 0;
    p.beam_search.beam_size = italian ? 4 : 3;
    p.suppress_nst = true;
    p.max_tokens = 40;
    // Match the encoder window to this take plus ~2 s of quiet context.
    // A longer minimum window helps on short Italian dialogue.
    p.audio_ctx = std::max(italian ? 400 : 224, ((length / 320 + 128) / 32) * 32);
    if (whisper_full(ctx,p,samples,length)) return "";
    for(int i=0; i<whisper_full_n_segments(ctx); ++i)
        result += whisper_full_get_segment_text(ctx,i);
    return result.c_str();
}
}
