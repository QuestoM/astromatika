# Local US English pronunciation

The academy loads this 2,095,592-byte WebAssembly module on demand for personal words. It uses Flite 2.2, its US English dictionary, letter-to-sound rules for unfamiliar spellings, and the 8 kHz Kal diphone voice of Kevin A. Lenzo. The result is a pronunciation estimate for names and invented words. The module accepts text and returns PCM through linear memory. It has no access to the network or files. [Flite](https://github.com/festvox/flite/tree/v2.2) · [Flite license and notices](./FLITE-LICENSE.txt) · [Runtime licenses and notices](./RUNTIME-NOTICES.txt)

## Rebuilding

Use a clean copy of the Flite 2.2 source distribution and WASI SDK 25.0. The synthesis code and original voice data are unmodified. `pronounce.c` supplies the academy's input and output interface. [Flite source archive](https://deb.debian.org/debian/pool/main/f/flite/flite_2.2.orig.tar.gz) · [WASI SDK 25.0](https://github.com/WebAssembly/wasi-sdk/releases/tag/wasi-sdk-25)

```sh
WASI_SDK_PATH=/absolute/path/to/wasi-sdk sh rebuild.sh /absolute/path/to/flite-2.2
```

The Flite archive SHA-256 is `ab1555fe5adc3f99f1d4a1a0eb1596d329fd6d74f1464a0097c81f53c0cf9e5c`. The distributed WASM SHA-256 is `4222ddfa4ed5830bf49e87e5e2bef46f43f09bd5f926272509f77872b9624893`.
