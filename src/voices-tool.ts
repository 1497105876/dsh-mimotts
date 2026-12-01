/**
 * Agent tool: list clone characters from both the uploaded library and the
 * read-only external directory, with keyword search.
 * @module dsh-mimotts/voices-tool
 */

import { filterCharacters, listAllCharacters } from './voice-catalog.ts'
import type { CharacterEntry } from './voice-catalog.ts'

/** Tool name, sharing the mimo-tts-gw prefix with the say tool. */
export const VOICES_TOOL = 'mimo-tts-gw-voices'

/** Dependencies of the voices tool. */
export interface VoicesToolDeps {
  /** External read-only sample root. */
  sampleRoot(): string
  /** Query both libraries; injectable in tests. */
  list(root: string): Promise<CharacterEntry[]>
}

/** Tool shape returned by the factory. */
export interface VoicesTool {
  name: string
  description: string
  parameters: Record<string, unknown>
  output: Record<string, unknown>
  execute(args: unknown): Promise<Record<string, unknown>>
}

/** Build the character-lookup tool. */
export function createVoicesTool(deps: VoicesToolDeps): VoicesTool {
  return {
    name: VOICES_TOOL,
    description:
      '查本机可以用来克隆的角色（来自上传样本库和只读样本目录）。'
      + '换人说话前先查：把用户提到的名字或其中几个字作为 query 传进来搜；'
      + '拿到角色名再调 mimo-tts-gw-say 的 character。不要猜角色名，搜不到就告诉用户没有。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        query: {
          type: 'string',
          description: '关键词：用户说的角色名或其中几个字。不传则列出所有角色（只给名字）。',
        },
      },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args: unknown, value: unknown) => [{ type: 'text', text: JSON.stringify(value) }],
    },
    async execute(args: unknown): Promise<Record<string, unknown>> {
      const input = (args ?? {}) as Record<string, unknown>
      const query = typeof input.query === 'string' ? input.query.trim() : ''
      const root = deps.sampleRoot()
      const entries = await deps.list(root)
      const base = { sampleRoot: root, total: entries.length }
      if (query === '') {
        return {
          ...base,
          characters: entries.map(entry => ({ name: entry.name, source: entry.source })),
        }
      }
      const matches = filterCharacters(entries, query)
      if (matches.length === 0) {
        return {
          ...base,
          query,
          matches: [],
          note: '没有这个角色。直接告诉用户没有，然后用默认音色发。',
        }
      }
      return {
        ...base,
        query,
        matches: matches.map(entry => ({
          name: entry.name,
          files: entry.files,
          source: entry.source,
        })),
      }
    },
  }
}
