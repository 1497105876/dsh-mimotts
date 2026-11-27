/**
 * Character-sample catalog: one uploaded library plus one read-only directory.
 *
 * The uploaded library (`clone-samples/`) stays authoritative: a sample the
 * user added by hand overrides an identically named character in the external
 * directory. Resolution "relays" across both — if the desired file name is
 * absent from the uploaded library we look for it in the external directory
 * instead of giving up.
 * @module dsh-mimotts/voice-catalog
 */

import { readdir } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { cloneSampleFilePath, listCloneSamples } from './clone-sample-library.ts'
import type { CloneSample } from './settings.ts'

/** One character with the sample files available under it. */
export interface CharacterEntry {
  /** Character name (directory name, or the uploaded sample's display name). */
  name: string
  /** Sample file names. */
  files: string[]
  /** Where this character came from. */
  source: 'uploaded' | 'directory'
}

/** A resolved reference sample, ready to feed the engine. */
export interface CatalogSample {
  /** Absolute path of the audio file. */
  path: string
  /** MIME type for the `data:` URI. */
  mime: 'audio/mpeg' | 'audio/wav'
  /** Human-readable label for logs and tool output. */
  label: string
  /** Which library supplied it. */
  source: 'uploaded' | 'directory'
  /** true when the requested character/file was not found and a default was used. */
  usedDefault: boolean
}

/** Filesystem seam so tests can inject fake directories. */
export interface CatalogDeps {
  /** Audio file names directly under a directory; throws when missing. */
  listAudio(path: string): Promise<string[]>
  /** Sub-directory names directly under a directory; throws when missing. */
  listDirs(path: string): Promise<string[]>
  /** Uploaded library entries. */
  listUploaded(): Promise<CloneSample[]>
}

/** Production filesystem seam. */
export const nodeCatalogDeps: CatalogDeps = {
  listAudio: async path => (await readdir(path, { withFileTypes: true }))
    .filter(entry => entry.isFile() && /\.(wav|mp3)$/i.test(entry.name))
    .map(entry => entry.name)
    .sort((a, b) => a.localeCompare(b, 'zh-CN', { numeric: true })),
  listDirs: async path => (await readdir(path, { withFileTypes: true }))
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort((a, b) => a.localeCompare(b, 'zh-CN')),
  listUploaded: async () => (await listCloneSamples()).entries,
}

/**
 * List all characters from both libraries. Uploaded first, then directory.
 * @param root - external sample root; empty skips the directory scan.
 * @param deps - filesystem seam.
 */
export async function listAllCharacters(root: string, deps: CatalogDeps = nodeCatalogDeps): Promise<CharacterEntry[]> {
  const out: CharacterEntry[] = []
  const uploaded = await deps.listUploaded().catch(() => [])
  for (const sample of uploaded) {
    const existing = out.find(entry => entry.name === sample.name)
    if (existing === undefined) {
      out.push({ name: sample.name, files: [sample.fileName], source: 'uploaded' })
    } else if (!existing.files.includes(sample.fileName)) {
      existing.files.push(sample.fileName)
    }
  }
  if (root.trim() !== '') {
    const dirs = await deps.listDirs(root).catch(() => [])
    for (const name of dirs) {
      const files = await deps.listAudio(join(root, name)).catch(() => [])
      if (files.length > 0) {
        const existing = out.find(entry => entry.name === name)
        if (existing === undefined) out.push({ name, files, source: 'directory' })
        else for (const file of files) if (!existing.files.includes(file)) existing.files.push(file)
      }
    }
  }
  return out
}

/** Filter characters by a keyword matching the name or any file name. */
export function filterCharacters(entries: CharacterEntry[], query: string): CharacterEntry[] {
  const q = query.trim()
  if (q === '') return entries
  return entries.filter(entry => entry.name.includes(q) || entry.files.some(file => file.includes(q)))
}

/** Options for cross-library resolution. */
export interface ResolveOptions {
  /** External sample root. */
  root: string
  /** Default character when none is requested. */
  defaultCharacter: string
  /** Default file inside the default character directory. */
  defaultSample: string
  /** Character requested by the caller. */
  character?: string
  /** Sample file requested by the caller. */
  sample?: string
}

/**
 * Resolve a reference sample across both libraries.
 *
 * Uploaded samples win on a name collision. If the requested file is missing
 * from the uploaded library we relay to the external directory; if the whole
 * character is missing we fall back to the configured default character.
 * @param options - requested character/file plus defaults.
 * @param deps - filesystem seam.
 */
export async function resolveCatalogSample(
  options: ResolveOptions,
  deps: CatalogDeps = nodeCatalogDeps,
): Promise<CatalogSample | undefined> {
  const uploaded = await deps.listUploaded().catch(() => [])
  const requested = (options.character ?? '').trim()
  const wanted = (options.sample ?? '').trim()
  const target = requested === '' ? options.defaultCharacter : requested

  const asUploaded = (sample: CloneSample, usedDefault: boolean): CatalogSample => ({
    path: cloneSampleFilePath(sample.id, sample.fileName),
    mime: sample.mime,
    label: sample.name,
    source: 'uploaded',
    usedDefault,
  })
  const asDirectory = (name: string, file: string, usedDefault: boolean): CatalogSample => ({
    path: join(options.root, name, file),
    mime: extname(file).toLowerCase() === '.mp3' ? 'audio/mpeg' : 'audio/wav',
    label: `${name}/${file}`,
    source: 'directory',
    usedDefault,
  })

  // 1. 上传库里同名角色：有指定文件就挑，没有就用它的第一条。
  // 上传样本的名字常带序号（「胡桃1」），角色名却不带（「胡桃」），
  // 所以带序号的同名前缀也算命中，让上传库真正优先于外部目录。
  const exact = uploaded.filter(entry => entry.name === target)
  const prefixed = uploaded.filter(entry =>
    entry.name.startsWith(target) && /^\d+$/.test(entry.name.slice(target.length)))
  const hits = [...exact, ...prefixed]
  if (wanted === '' && hits.length > 0) return asUploaded(hits[0], false)
  if (wanted !== '') {
    const hit = hits.find(entry => entry.fileName === wanted || entry.name === wanted)
    if (hit !== undefined) return asUploaded(hit, false)
  }

  // 2. 外部目录：命中指定文件就用它；没指定就用默认文件或第一个。
  const dirFiles = options.root.trim() === ''
    ? [] as string[]
    : await deps.listAudio(join(options.root, target)).catch(() => [] as string[])
  if (wanted !== '' && dirFiles.length > 0) {
    const hit = dirFiles.find(file => file === wanted)
    if (hit !== undefined) return asDirectory(target, hit, false)
  }
  if (wanted === '' && dirFiles.length > 0) {
    const chosen = dirFiles.includes(options.defaultSample) ? options.defaultSample : dirFiles[0]
    return asDirectory(target, chosen, false)
  }

  // 2.5 指定的样本名不存在，但这个角色本身有样本：用同角色的第一条，
  // 别因为一个文件名写错就把整个人换掉。
  if (wanted !== '') {
    if (hits.length > 0) return asUploaded(hits[0], true)
    if (dirFiles.length > 0) return asDirectory(target, dirFiles[0], true)
  }

  // 3. 接力失败：退回默认角色的上传样本，再退回默认角色的外部目录。
  if (requested !== '' && target !== options.defaultCharacter) {
    // 默认上传样本的名字不一定等于角色名（例如「胡桃1」vs「胡桃」），
    // 也按默认样本文件名 / 扩展名再找一次。
    const defaultStem = options.defaultSample.replace(/\.(wav|mp3)$/i, '')
    const fallback = uploaded.find(entry =>
      entry.name === options.defaultCharacter
      || entry.name === defaultStem
      || entry.name === options.defaultSample
      || entry.fileName === options.defaultSample)
    if (fallback !== undefined) return asUploaded(fallback, true)
    if (options.root.trim() !== '') {
      const files = await deps.listAudio(join(options.root, options.defaultCharacter)).catch(() => [] as string[])
      const chosen = files.find(file => file === options.defaultSample) ?? files[0]
      if (chosen !== undefined) return asDirectory(options.defaultCharacter, chosen, true)
    }
  }
  return undefined
}
