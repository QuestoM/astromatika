#!/usr/bin/env bash
# Run from project root with Emscripten 3.1.74 and unpacked MIT whisper.cpp v1.7.6 as $1.
set -euo pipefail
repo="$PWD"
out="$repo/assets/vendor/whisper"
mkdir -p "$out"
cd "$1"
cp LICENSE "$out/LICENSE"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
flags=(-O3 -msimd128 -DNDEBUG -DGGML_USE_CPU -D_GNU_SOURCE -Iinclude -Iggml/include -Iggml/src -Iggml/src/ggml-cpu)
src=(ggml/src/{ggml.c,ggml.cpp,ggml-alloc.c,ggml-backend.cpp,ggml-opt.cpp,ggml-threading.cpp,ggml-quants.c,gguf.cpp,ggml-backend-reg.cpp}
    ggml/src/ggml-cpu/{ggml-cpu.c,ggml-cpu.cpp,repack.cpp,hbm.cpp,quants.c,traits.cpp,amx/amx.cpp,amx/mmq.cpp,binary-ops.cpp,unary-ops.cpp,vec.cpp,ops.cpp,arch/wasm/quants.c}
    src/whisper.cpp "$repo/scripts/dialogue-local.cpp")
for file in "${src[@]}"; do
    compiler=emcc
    if [[ "$file" == *.cpp ]]; then compiler=em++; fi
    "$compiler" "${flags[@]}" -c "$file" -o "$work/${file//\//_}.o"
done
em++ "${flags[@]}" "$work"/*.o -sMODULARIZE=1 -sEXPORT_NAME=ReaderASR -sENVIRONMENT=worker -sALLOW_MEMORY_GROWTH=1 -sINITIAL_MEMORY=64MB -sMAXIMUM_MEMORY=512MB -sFILESYSTEM=0 -sEXPORTED_FUNCTIONS=_malloc,_free -sEXPORTED_RUNTIME_METHODS=UTF8ToString -o "$out/local.js"
