// Turn a staged copy of the source tree into the published site.
//
// The source runs in a browser as it is. A release adds three things: the
// modules of a screen arrive together instead of one request at a time, every
// script and stylesheet is published under a name that contains its content
// hash, and the narration registry no longer blocks the first paint.
//
// Only the release is published. The sources it was built from are removed, so
// a tab that was open during a release cannot mix old modules with new ones: its
// request for a name it knew fails, and the screen it shows offers to reload.
// The hosts also have no room for two copies of the code.
import { createHash } from 'node:crypto';
import { readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import vm from 'node:vm';
import { build, transform } from 'esbuild';

const pages = ['index.html', 'math.html', 'brand.html', 'recovery-admin.html'];
// These load by URL outside the page, or are linked as documents. They keep
// their plain names, and the host is told to revalidate them.
export const plainFiles = ['dialogue-local-worker.js', 'dialogue-local-cache.js', 'dialogue-mic-worklet.js',
  'station.css', 'morse.css', 'typing.css'];
const target = ['es2022', 'chrome100', 'safari15.4', 'firefox100'];
const digest = text => createHash('sha256').update(text).digest('hex').slice(0, 10);
const localFile = String.raw`\.\/([\w.-]+)`;

// Lines that a lobby can need before the registry arrives. Everything else
// waits for the JSON file, which loads beside the first screen.
const lobby = /^(?:home|map|area|account|entry|book|find|games|log|flight|journey|academy|diagram|passport|secret|arcade|trail|parents)(?:-|$)/;

export function splitVoiceLines(source, cues = []) {
  const sandbox = { window: {} };
  vm.runInNewContext(source, sandbox);
  const lines = sandbox.window.AstroVoiceLines;
  if (!lines || !Object.keys(lines).length) throw new Error('The narration registry is empty.');
  const wanted = new Set(cues);
  const core = Object.fromEntries(Object.entries(lines).filter(([id]) => lobby.test(id) || wanted.has(id)));
  // Every backup copy sits under one address. Send it once.
  const base = Object.values(lines).map(line => line.backupSrc).find(Boolean)?.match(/^.*?(?=assets\/)/)[0];
  const compact = Object.fromEntries(Object.entries(lines).map(([id, { backupSrc, ...line }]) => {
    const derived = base && base + /assets\/[^?]+/.exec(line.src || '')?.[0];
    return [id, backupSrc && backupSrc !== derived ? { ...line, backupSrc } : line];
  }));
  return { core, registry: JSON.stringify({ backup: base, lines: compact }) };
}

export async function bundleRelease(out) {
  out = resolve(out);
  const read = name => readFile(join(out, name), 'utf8');
  const hashed = {};
  const publish = async (name, text) => {
    const dot = name.lastIndexOf('.');
    const file = name.slice(0, dot) + '-' + digest(text) + name.slice(dot);
    await writeFile(join(out, file), text);
    return hashed[name] = file;
  };
  const html = Object.fromEntries(await Promise.all(pages.map(async name => [name, await read(name)])));

  // 1. ES modules. An inline module is an entry point like any other.
  const entries = new Set(), inline = new Map(), classic = new Set();
  for (const name of pages) {
    html[name] = html[name].replace(/<script type="module">\n?([\s\S]*?)<\/script>/g, (_, code) => {
      const id = name.replace('.html', '-page') + inline.size + '.js';
      inline.set(id, code);
      return `<script type="module" src="./${id}"></script>`;
    });
    for (const [tag, file] of html[name].matchAll(new RegExp(`<script[^>]*\\bsrc="${localFile}"[^>]*>`, 'g')))
      (/type="module"/.test(tag) ? entries : classic).add(file);
  }
  const classicText = new Map(await Promise.all([...classic].map(async name => [name, await read(name)])));
  for (const text of classicText.values())
    for (const [, file] of text.matchAll(new RegExp(`import\\(\\s*['"]${localFile}['"]\\s*\\)`, 'g'))) entries.add(file);

  const options = { absWorkingDir: out, outdir: out, entryNames: '[name]-[hash]', bundle: true, minify: true,
    target, charset: 'utf8', metafile: true, logLevel: 'silent' };
  const scripts = await build({
    ...options, entryPoints: [...entries], chunkNames: 'part-[name]-[hash]',
    splitting: true, format: 'esm', legalComments: 'eof',
    plugins: [{ name: 'inline-modules', setup(plugin) {
      plugin.onResolve({ filter: /.*/ }, args => args.kind === 'entry-point' && inline.has(args.path)
        ? { path: args.path, namespace: 'inline' } : undefined);
      plugin.onLoad({ filter: /.*/, namespace: 'inline' }, args =>
        ({ contents: inline.get(args.path), loader: 'js', resolveDir: out }));
    } }],
  });

  // 2. Stylesheets. The links of one page become one file, in the same order.
  // Assets keep their addresses because every output stays in the root folder.
  const shells = new Map();
  for (const name of pages) {
    const parts = html[name].split(/(<style>[\s\S]*?<\/style>)/);
    for (let i = 0; i < parts.length; i += 2) {
      const pattern = new RegExp(`\\s*<link rel="stylesheet" href="${localFile}"\\s*/?>`, 'g');
      const group = [...parts[i].matchAll(pattern)].map(match => match[1]);
      if (!group.length) continue;
      const id = name.replace('.html', '') + '-shell' + (i || '') + '.css';
      shells.set(id, group.map(file => `@import "./${file}";`).join('\n'));
      let first = true;
      parts[i] = parts[i].replace(pattern, () => first ? (first = false, `\n<link rel="stylesheet" href="./${id}">`) : '');
    }
    html[name] = parts.join('');
  }
  const sheets = (await readdir(out)).filter(name => /^[a-z]+(?:-[a-z]+)*\.css$/.test(name));
  const styles = await build({
    ...options, entryPoints: [...sheets, ...shells.keys()], external: ['./assets/*'],
    plugins: [{ name: 'page-styles', setup(plugin) {
      plugin.onResolve({ filter: /.*/ }, args => args.kind === 'entry-point' && shells.has(args.path)
        ? { path: args.path, namespace: 'shell' } : undefined);
      // A version query on an import addresses the same file.
      plugin.onResolve({ filter: /\.css\?/ }, args => ({ path: join(out, args.path.replace(/\?.*$/, '')) }));
      plugin.onLoad({ filter: /.*/, namespace: 'shell' }, args =>
        ({ contents: shells.get(args.path), loader: 'css', resolveDir: out }));
    } }],
  });
  const warnings = [...scripts.warnings, ...styles.warnings];
  if (warnings.length)
    throw new Error('Bundler warnings:\n' + warnings.map(w => w.text + ' ' + (w.location?.file || '') + ':' + w.location?.line).join('\n'));
  const outputs = scripts.metafile.outputs;
  for (const [file, info] of [...Object.entries(outputs), ...Object.entries(styles.metafile.outputs)])
    if (info.entryPoint) hashed[info.entryPoint.replace(/^(?:inline|shell):/, '')] = basename(file);

  // 3. Narration. A short list ships with the page and the rest follows it.
  const { core, registry } = splitVoiceLines(await read('voice-lines.js'), await directoryCues(read));
  const registryFile = await publish('voice-registry.json', registry);
  const library = (await read('voice-library.js')).replace("'./voice-registry.json'", JSON.stringify('./' + registryFile));
  if (!library.includes(registryFile)) throw new Error('voice-library.js no longer names the registry.');
  classicText.set('voice-lines.js', 'window.AstroVoiceLines=' + JSON.stringify(core) + ';\n' + library);

  // 4. Classic scripts keep their global names and learn the new module names.
  const link = text => text.replace(new RegExp(`(["'\`])${localFile}\\1`, 'g'), (match, quote, file) =>
    hashed[file] ? quote + './' + hashed[file] + quote : match);
  for (const [name, text] of classicText) {
    const { code } = await transform(text, { minify: true, target, charset: 'utf8' });
    await publish(name, link(code));
  }

  // 5. Pages. Name the sheets a game opens later, and fetch the module graph
  // of the first screen in one step instead of discovering it file by file.
  const later = Object.fromEntries(sheets.map(name => [name, hashed[name]]));
  for (const name of pages) {
    const wanted = new Set();
    const follow = file => {
      for (const next of outputs[file]?.imports || []) {
        if (next.kind !== 'import-statement' || wanted.has(next.path)) continue;
        wanted.add(next.path);
        follow(next.path);
      }
    };
    let text = html[name];
    for (const [, file] of text.matchAll(new RegExp(`<script type="module" src="${localFile}"`, 'g'))) follow(hashed[file]);
    text = text.replace(new RegExp(`((?:src|href)=")${localFile}"`, 'g'), (match, start, file) =>
      hashed[file] && !(name === 'brand.html' && plainFiles.includes(file)) ? start + './' + hashed[file] + '"' : match);
    const head = `<script>window.AstroAssets=${JSON.stringify(later)}</script>` +
      [...wanted].map(file => `<link rel="modulepreload" href="./${file}">`).join('');
    html[name] = text = text.replace('<title>', () => head + '<title>');
    await writeFile(join(out, name), text);
  }
  await assertHashed(out, html, [...Object.keys(outputs), ...[...classic].map(name => hashed[name])], hashed);

  // 6. Remove the sources. What stays in the root folder is the pages, the files of this release
  // and the few files that load by their address. A source that no page reached goes too:
  // nothing in the release can ask for it, and it would be cached like a hashed file.
  const release = new Set([...Object.keys(outputs), ...Object.keys(styles.metafile.outputs), ...Object.values(hashed), ...plainFiles]);
  const removed = (await readdir(out)).filter(name => /\.(?:js|css)$/.test(name) && !release.has(name));
  await Promise.all(removed.map(name => rm(join(out, name))));
  return { hashed, outputs, registry: registryFile, removed };
}

async function directoryCues(read) {
  const cues = [];
  for (const [, cue] of (await read('game-directory.js')).matchAll(/',\s*'([a-z][a-z0-9-]+)',\s*'[^']*'\],?\s*\n/g))
    cues.push(cue, 'map-pin-' + cue);
  if (cues.length < 40) throw new Error('Could not read the narration cues of the game directory.');
  return cues;
}

// Hashed files are cached for a year. A reference by the plain name would pin
// an old copy, so a release that contains one is not published.
async function assertHashed(out, html, scripts, hashed) {
  const plain = new Set(Object.keys(hashed).filter(name => !plainFiles.includes(name)));
  const problems = new Set();
  const check = (where, text) => {
    for (const [, , file] of text.matchAll(new RegExp(`(["'\`(=])${localFile}(?=["'\`)?])`, 'g')))
      if (plain.has(file)) problems.add(where + ' → ' + file);
  };
  for (const [name, text] of Object.entries(html)) check(name, text);
  for (const file of scripts) check(file, await readFile(join(out, file), 'utf8'));
  if (problems.size) throw new Error('Unversioned references in the release:\n' + [...problems].join('\n'));
}
