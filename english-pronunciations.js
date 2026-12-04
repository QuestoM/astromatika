const directory = new URL('./assets/english/pronunciation/', import.meta.url);
let loading;

export function normalizeEnglishWord(text) {
  return String(text).normalize('NFKC').trim().toLowerCase()
    .replace(/[’‘]/g, "'").replace(/[‐‑]/g, '-').replace(/\s+/g, ' ');
}

export function loadEnglishPronunciations() {
  if (!loading) {
    loading = fetch(new URL('index.json', directory)).then(async response => {
      if (!response.ok) throw new Error('Unable to load English pronunciations');
      const clips = Object.create(null);
      for (const [filename, entries] of await response.json()) {
        const src = new URL(filename, directory).href;
        for (const [word, startMs, endMs] of entries)
          clips[normalizeEnglishWord(word)] = { src, start: startMs / 1000, end: endMs / 1000 };
      }
      return clips;
    }).catch(error => {
      loading = undefined;
      throw error;
    });
  }
  return loading;
}
