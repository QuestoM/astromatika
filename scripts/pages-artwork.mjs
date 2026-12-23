// Pages hands players off to the account host before mounting a comic.
// Retain every old image URL there as a preview. The actual reader on
// Azure keeps the source images at their native resolution.
import { execFile } from 'node:child_process';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { filesIn, room } from './cloud-guide-audio.mjs';

const run = promisify(execFile);
const width = 384;

// Only opaque, single-frame VP8 images are candidates. Never flatten
// transparency, discard animation frames or enlarge small illustrations.
function dimensions(data) {
  if (data.length < 30 || data.toString('ascii', 0, 4) !== 'RIFF' ||
      data.readUInt32LE(4) + 8 !== data.length || data.toString('ascii', 8, 16) !== 'WEBPVP8 ') return;
  return { w: data.readUInt16LE(26) & 0x3fff, h: data.readUInt16LE(28) & 0x3fff };
}

async function preview(path) {
  const original = await readFile(path);
  const source = dimensions(original);
  if (!source || source.w <= width) return 0;
  const { stdout } = await run('ffmpeg', [
    '-nostdin', '-v', 'error', '-i', path, '-map_metadata', '-1',
    '-vf', 'scale=' + width + ':-1:flags=lanczos', '-pix_fmt', 'yuv420p',
    '-c:v', 'libwebp', '-quality', '80', '-threads', '1', '-frames:v', '1', '-f', 'webp', '-',
  ], { encoding: 'buffer' });
  const target = dimensions(stdout);
  if (target?.w !== width || Math.abs(target.h - width * source.h / source.w) > 1)
    throw new Error('Unexpected comic preview size: ' + path);
  if (stdout.length >= original.length) return 0;
  await writeFile(path, stdout);
  return original.length - stdout.length;
}

export async function fitPagesArtwork(out, limit = 2 ** 30) {
  const comics = join(out, 'assets', 'comic');
  const frames = (await readdir(comics)).filter(name => name.endsWith('.webp')).map(name => join(comics,name));
  // Dialogue books also live on the account host. Leave their word audio
  // alone and use previews only for the illustrated pages of each book.
  const dialogue = join(out,'assets','dialogue');
  const books = await readdir(dialogue,{withFileTypes:true}).catch(error => {
    if(error.code === 'ENOENT') return [];
    throw error;
  });
  for(const book of books) {
    if(!book.isDirectory()) continue;
    for(const name of await readdir(join(dialogue,book.name))) {
      if(name.endsWith('.webp')) frames.push(join(dialogue,book.name,name));
    }
  }
  frames.sort();
  let saved = 0;
  for (let i = 0; i < frames.length; i += 4) {
    const batch = frames.slice(i, i + 4).map(preview);
    for (const savings of await Promise.all(batch)) saved += savings;
  }
  const bytes = (await filesIn(out)).reduce((sum, file) => sum + file.bytes, 0);
  if (bytes >= limit) throw new Error('Pages build is ' + bytes + ' bytes. Budget is below ' + limit + '.');
  console.log('Pages site: ' + bytes + ' bytes (' + saved + ' bytes saved on comic previews), ' + room(limit - bytes) + ' below its limit.');
  return { bytes, saved };
}
