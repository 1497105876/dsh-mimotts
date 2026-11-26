/**
 * Host-side library of reference audio for voice cloning.
 *
 * Files live in `<profile data root>/clone-samples/` and are copied in from a
 * user-chosen local path, so deleting the original never breaks a saved voice.
 * The index stores metadata only; the audio itself is named by uuid to avoid
 * path tricks. Nothing is written unless the user asks to add a sample.
 * @module dsh-mimotts/clone-sample-library
 */
import { randomUUID } from 'node:crypto';
import { copyFile, mkdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { recordingsRoot } from './recordings.js';
/** Name of the subfolder holding reference audio. */
export const CLONE_SAMPLES_SUBDIR = 'clone-samples';
/** Accepted sample extensions, lowercased. */
export const ALLOWED_SAMPLE_EXTENSIONS = ['.mp3', '.wav'];
/**
 * Raw sample budget. MiMo limits the base64 string to 10 MB, which is about
 * 7.5 MB of raw audio; we stay under that with a round 7 MB.
 */
export const MAX_SAMPLE_BYTES = 7 * 1024 * 1024;
/** Longest accepted display name, in characters. */
export const MAX_SAMPLE_NAME_CHARS = 50;
const defaultRoot = { root: '' };
/** Resolve the on-disk directory. */
function samplesDir(io) {
    return join(io.root === '' ? recordingsRoot() : io.root, CLONE_SAMPLES_SUBDIR);
}
/** The single index file. */
function indexFile(io) {
    return join(samplesDir(io), 'index.json');
}
/** A fresh empty library — never shared, callers append. */
function emptyLibrary() {
    return { entries: [] };
}
/** Read the index, tolerating a missing or corrupt file. */
async function readIndex(io) {
    try {
        const raw = await readFile(indexFile(io), 'utf8');
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed.entries) ? parsed : emptyLibrary();
    }
    catch {
        return emptyLibrary();
    }
}
/** Persist the index, creating the directory first. */
async function writeIndex(io, index) {
    await mkdir(samplesDir(io), { recursive: true });
    await writeFile(indexFile(io), JSON.stringify(index), 'utf8');
}
/** List saved samples, newest first. */
export async function listCloneSamples(io = defaultRoot) {
    const index = await readIndex(io);
    return { entries: [...index.entries].reverse() };
}
/**
 * Copy one local audio file into the library and register it.
 * @param sourcePath - absolute path of the user's local sample.
 * @param name - user-supplied display name.
 * @param io - library root; production uses the profile data root.
 * @returns the registered entry.
 * @throws {Error} when the file is missing, the format/size is wrong, or the name is blank.
 */
export async function saveCloneSample(sourcePath, name, io = defaultRoot) {
    const cleanName = name.trim();
    if (cleanName === '' || cleanName.length > MAX_SAMPLE_NAME_CHARS) {
        throw new Error(`样本名称需为 1–${MAX_SAMPLE_NAME_CHARS} 个字符。`);
    }
    const extension = extname(sourcePath).toLowerCase();
    if (!ALLOWED_SAMPLE_EXTENSIONS.includes(extension)) {
        throw new Error('只支持 mp3 和 wav 格式的音频样本。');
    }
    // 先看大小再读内容：误传一个大文件时不该先把它整个读进内存。
    const info = await stat(sourcePath);
    if (!info.isFile())
        throw new Error('该路径不是文件。');
    if (info.size === 0)
        throw new Error('音频样本是空文件。');
    if (info.size > MAX_SAMPLE_BYTES) {
        throw new Error(`音频样本不能超过 ${Math.round(MAX_SAMPLE_BYTES / 1024 / 1024)} MB。`);
    }
    const bytes = await readFile(sourcePath);
    const id = randomUUID();
    const fileName = `${id}${extension}`;
    await mkdir(samplesDir(io), { recursive: true });
    await copyFile(sourcePath, join(samplesDir(io), fileName));
    const entry = {
        id,
        name: cleanName,
        fileName,
        mime: extension === '.mp3' ? 'audio/mpeg' : 'audio/wav',
        bytes: bytes.length,
        createdAt: new Date().toISOString(),
    };
    const index = await readIndex(io);
    index.entries.push(entry);
    await writeIndex(io, index);
    return entry;
}
/** Absolute path of one stored sample file. */
export function cloneSampleFilePath(id, fileName, io = defaultRoot) {
    // fileName is generated from a uuid + fixed extension by saveCloneSample;
    // still guard against a hand-edited index escaping the directory.
    if (!/^[0-9a-f-]{36}\.(mp3|wav)$/.test(fileName) || !/^[0-9a-f-]{36}$/.test(id)) {
        throw new Error('非法的样本文件名。');
    }
    return join(samplesDir(io), fileName);
}
/** Delete one sample: remove its file and index entry. */
export async function deleteCloneSample(id, io = defaultRoot) {
    const index = await readIndex(io);
    const at = index.entries.findIndex(entry => entry.id === id);
    if (at === -1)
        return false;
    const [entry] = index.entries.splice(at, 1);
    await unlink(join(samplesDir(io), entry.fileName)).catch(() => { });
    await writeIndex(io, index);
    return true;
}
//# sourceMappingURL=clone-sample-library.js.map