import 'server-only';
import path from 'path';
import fs from 'fs/promises';

/** Private on-disk storage. Files are NEVER web-served directly: they are only streamed by authorised API routes. */
const base = () => path.resolve(process.env.STORAGE_DIR ?? './storage', 'purchase-docs');
function safe(rel: string) { const full = path.resolve(base(), rel); if (!full.startsWith(base() + path.sep)) throw new Error('Bad path'); return full; }
export async function saveFile(rel: string, bytes: Uint8Array) { const f = safe(rel); await fs.mkdir(path.dirname(f), { recursive: true }); await fs.writeFile(f, bytes, { flag: 'wx' }); }
export const readFile = (rel: string) => fs.readFile(safe(rel));
export async function removeFiles(rels: string[]) { for (const r of rels) await fs.rm(safe(r), { force: true }); }
export async function removeTree(rel: string) { await fs.rm(safe(rel), { recursive: true, force: true }); }

/** Public brand assets (logos). Separate folder from private documents; served by /api/assets/<file>. */
const abase = () => path.resolve(process.env.STORAGE_DIR ?? './storage', 'site-assets');
export async function saveAsset(name: string, bytes: Uint8Array) { await fs.mkdir(abase(), { recursive: true }); await fs.writeFile(path.join(abase(), name), bytes); }
export async function readAsset(name: string) { if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(name)) throw new Error('bad'); return fs.readFile(path.join(abase(), name)); }
