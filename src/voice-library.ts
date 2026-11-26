/**
 * Host-side persistence for hand-saved voice-design prompts.
 *
 * Entries live in `<profile data root>/mimotts-recordings/voices/` — next to
 * the speech takes, so both kinds of user data stay under one profile-scoped
 * directory and outside version control. Saving is explicit: nothing here
 * writes unless the user presses the card's save button.
 * @module dsh-mimotts/voice-library
 */

import { randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { recordingsRoot } from './recordings.js'
import type { SavedVoice, SavedVoicesIndex } from './settings.ts'

/** Name of the subfolder holding saved voice descriptions. */
export const VOICES_SUBDIR = 'voices'

/** Longest accepted display name, in characters. */
export const MAX_VOICE_NAME_CHARS = 50

/** Longest accepted prompt, in characters. */
export const MAX_VOICE_PROMPT_CHARS = 4000

/** Where the library lives; production uses the profile-scoped data root. */
export interface LibraryRoot {
  /** Empty means the plugin's profile-scoped data root; tests pass a temp dir. */
  root: string
}

const defaultRoot: LibraryRoot = { root: '' }

/** Resolve the on-disk directory, falling back to the plugin's data root. */
function voicesDir(io: LibraryRoot): string {
  return join(io.root === '' ? recordingsRoot() : io.root, VOICES_SUBDIR)
}

/** The single index file mapping ids to saved voices. */
function indexFile(io: LibraryRoot): string {
  return join(voicesDir(io), 'index.json')
}

/** A fresh empty library — never share one instance, callers append to it. */
function emptyLibrary(): SavedVoicesIndex {
  return { entries: [] }
}

/** Read the index, tolerating a missing or corrupt file. */
async function readIndex(io: LibraryRoot): Promise<SavedVoicesIndex> {
  try {
    const raw = await readFile(indexFile(io), 'utf8')
    const parsed = JSON.parse(raw) as Partial<SavedVoicesIndex>
    return Array.isArray(parsed.entries) ? parsed as SavedVoicesIndex : emptyLibrary()
  } catch {
    return emptyLibrary()
  }
}

/** Persist the index, creating the directory first. */
async function writeIndex(io: LibraryRoot, index: SavedVoicesIndex): Promise<void> {
  await mkdir(voicesDir(io), { recursive: true })
  await writeFile(indexFile(io), JSON.stringify(index), 'utf8')
}

/**
 * List saved voices, newest first.
 * @returns the library index (empty when nothing was saved yet).
 */
export async function listVoices(io: LibraryRoot = defaultRoot): Promise<SavedVoicesIndex> {
  const index = await readIndex(io)
  return { entries: [...index.entries].reverse() }
}

/**
 * Save one named voice description.
 * @param name - user-supplied display name; trimmed, non-empty.
 * @param prompt - the voice-design description; trimmed, non-empty.
 * @returns the saved entry.
 * @throws {Error} when the name or prompt is blank or over budget.
 */
export async function saveVoice(
  name: string,
  prompt: string,
  io: LibraryRoot = defaultRoot,
): Promise<SavedVoice> {
  const cleanName = name.trim()
  const cleanPrompt = prompt.trim()
  if (cleanName === '' || cleanName.length > MAX_VOICE_NAME_CHARS) {
    throw new Error(`音色名称需为 1–${MAX_VOICE_NAME_CHARS} 个字符。`)
  }
  if (cleanPrompt === '' || cleanPrompt.length > MAX_VOICE_PROMPT_CHARS) {
    throw new Error(`音色描述需为 1–${MAX_VOICE_PROMPT_CHARS} 个字符。`)
  }
  const entry: SavedVoice = {
    id: randomUUID(),
    name: cleanName,
    prompt: cleanPrompt,
    createdAt: new Date().toISOString(),
  }
  const index = await readIndex(io)
  index.entries.push(entry)
  await writeIndex(io, index)
  return entry
}

/**
 * Delete one saved voice by id.
 * @param id - the entry id.
 * @returns true when an entry was removed.
 */
export async function deleteVoice(id: string, io: LibraryRoot = defaultRoot): Promise<boolean> {
  const index = await readIndex(io)
  const at = index.entries.findIndex(entry => entry.id === id)
  if (at === -1) return false
  index.entries.splice(at, 1)
  await writeIndex(io, index)
  return true
}
