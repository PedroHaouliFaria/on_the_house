// Move byte-identical embedded images into shared files in the production build.
// Keep the Blender exports and their materials, geometry and image bytes intact.
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, extname, join, relative } from 'node:path';

const models = new URL('../dist/models/', import.meta.url);
const directory = new URL('shared-textures/', models);
const jsonChunk = 0x4e4f534a;
const binaryChunk = 0x004e4942;
const imageExtensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const align = (length) => Math.ceil(length / 4) * 4;

function readGlb(file) {
  if (file.readUInt32LE(0) !== 0x46546c67 || file.readUInt32LE(4) !== 2) return null;
  const jsonEnd = 20 + file.readUInt32LE(12);
  if (file.readUInt32LE(16) !== jsonChunk || jsonEnd + 8 > file.length) return null;
  const size = file.readUInt32LE(jsonEnd);
  if (file.readUInt32LE(jsonEnd + 4) !== binaryChunk || file.length !== jsonEnd + 8 + size) return null;
  const doc = JSON.parse(file.toString('utf8', 20, jsonEnd));
  if (doc.buffers?.length !== 1 || doc.buffers[0].uri || !doc.bufferViews ||
      doc.bufferViews.some((view) => view.buffer !== 0 || view.extensions) ||
      doc.images?.some((image) => image.extensions)) return null;
  return { doc, bin: file.subarray(jsonEnd + 8) };
}

function modelImages({ doc, bin }) {
  const referenced = new Set();
  function collectViews(data) {
    if (!data || typeof data !== 'object') return;
    if (Number.isInteger(data.bufferView)) referenced.add(data.bufferView);
    for (const child of Object.values(data)) collectViews(child);
  }
  for (const [key, value] of Object.entries(doc)) {
    if (key !== 'images') collectViews(value);
  }

  const images = [];
  for (const image of doc.images ?? []) {
    const view = doc.bufferViews[image.bufferView];
    const extension = imageExtensions[image.mimeType];
    if (!view || !extension || referenced.has(image.bufferView)) continue;
    const start = view.byteOffset ?? 0;
    const bytes = bin.subarray(start, start + view.byteLength);
    const hash = createHash('sha256').update(bytes).digest('hex');
    images.push({ image, bytes, name: hash + '.' + extension });
  }
  return images;
}

function writeGlb({ doc, bin }, removed) {
  // Leave buffer view indices in place. A shared four-byte pad stands in for
  // views that no image or accessor references once the textures have moved.
  const chunks = [Buffer.alloc(4)];
  let offset = 4;
  doc.bufferViews = doc.bufferViews.map((view, index) => {
    if (removed.has(index)) return { buffer: 0, byteOffset: 0, byteLength: 4 };
    const start = view.byteOffset ?? 0;
    chunks.push(bin.subarray(start, start + view.byteLength));
    const padded = align(view.byteLength);
    if (padded > view.byteLength) chunks.push(Buffer.alloc(padded - view.byteLength));
    const next = { ...view, byteOffset: offset };
    offset += padded;
    return next;
  });
  doc.buffers[0].byteLength = offset;
  const json = Buffer.from(JSON.stringify(doc));
  const header = Buffer.alloc(20);
  const binHeader = Buffer.alloc(8);
  header.write('glTF');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(28 + align(json.length) + offset, 8);
  header.writeUInt32LE(align(json.length), 12);
  header.writeUInt32LE(jsonChunk, 16);
  binHeader.writeUInt32LE(offset);
  binHeader.writeUInt32LE(binaryChunk, 4);
  return Buffer.concat([header, json, Buffer.alloc(align(json.length) - json.length, 0x20), binHeader, ...chunks]);
}

const shared = new Map();
const files = [];
for (const path of await readdir(models, { recursive: true })) {
  if (extname(path) !== '.glb') continue;
  const url = new URL(path, models);
  const source = await readFile(url);
  const glb = readGlb(source);
  if (!glb) continue;
  const images = modelImages(glb);
  for (const { name } of images) shared.set(name, (shared.get(name) ?? 0) + 1);
  files.push({ path, url, glb, images, before: source.length });
}

await mkdir(directory, { recursive: true });
const extracted = new Set();
let saved = 0;
for (const { path, url, glb, images, before } of files) {
  const removed = new Set();
  for (const { image, bytes, name } of images) {
    if (shared.get(name) < 2) continue;
    if (!extracted.has(name)) {
      await writeFile(new URL(name, directory), bytes);
      extracted.add(name);
      saved -= bytes.length;
    }
    removed.add(image.bufferView);
    delete image.bufferView;
    delete image.mimeType;
    image.uri = join(relative(dirname(path), 'shared-textures'), name).split(/[/\\]/).join('/');
  }
  for (const image of glb.doc.images ?? []) removed.delete(image.bufferView);
  if (removed.size === 0) continue;
  const file = writeGlb(glb, removed);
  await writeFile(url, file);
  saved += before - file.length;
}
console.log(`Texturas compartilhadas: ${extracted.size}, ${(saved / 1e6).toFixed(1)} MB a menos no build.`);
