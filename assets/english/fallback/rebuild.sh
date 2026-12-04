#!/bin/sh
# Build the little-endian English-only Flite reactor. Use a clean unpacked Flite 2.2 source tree.
set -eu
sdk=${WASI_SDK_PATH:?Set WASI_SDK_PATH to the absolute path to WASI SDK 25.0}/bin
here=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
cd "${1:?Supply a clean Flite 2.2 source tree}"
./configure --with-audio=none --with-mmap=none --disable-sockets --disable-shared
# Upstream's opt-in abort-on-error mode works without setjmp; the unused cst_errjmp variable
# in cst_error.c still needs a type. No runtime recovery jumps or operating-system audio are used.
flags='-Oz -ffunction-sections -fdata-sections -DDIE_ON_ERROR -Djmp_buf=int -DCST_NO_SOCKETS -Wno-int-conversion -Wno-incompatible-function-pointer-types'
for module in src lang/usenglish lang/cmulex lang/cmu_us_kal; do
  make -j3 -C "$module" CC="$sdk/clang" AR="$sdk/llvm-ar" RANLIB="$sdk/llvm-ranlib" CFLAGS="$flags"
done
lib=$(dirname "$(find build -name libflite_cmu_us_kal.a -print -quit)")
"$sdk/clang" -Oz -DDIE_ON_ERROR -Djmp_buf=int -mexec-model=reactor -Iinclude "$here/pronounce.c" \
  -L"$lib" -lflite_cmu_us_kal -lflite_usenglish -lflite_cmulex -lflite -lm \
  -Wl,--export=speech_input,--export=render_speech,--export=speech_sample_count,--export=speech_sample_rate,--export=release_speech,--strip-all,--max-memory=33554432 \
  -o "$here/flite-kal-2.2.wasm"
chmod 644 "$here/flite-kal-2.2.wasm"
