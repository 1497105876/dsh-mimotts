/**
 * Agent tool: list clone characters from both the uploaded library and the
 * read-only external directory, with keyword search.
 * @module dsh-mimotts/voices-tool
 */
import { filterCharacters, listAllCharacters } from "./voice-catalog.js";
/** Tool name, sharing the mimo-tts-gw prefix with the say tool. */
export const VOICES_TOOL = 'mimo-tts-gw-voices';
/** Build the character-lookup tool. */
export function createVoicesTool(deps) {
    return {
        name: VOICES_TOOL,
        description: '查本机可以用来克隆的角色（来自上传样本库和只读样本目录）。'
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
            render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
        },
        async execute(args) {
            const input = (args ?? {});
            const query = typeof input.query === 'string' ? input.query.trim() : '';
            const root = deps.sampleRoot();
            const entries = await deps.list(root);
            const base = { sampleRoot: root, total: entries.length };
            if (query === '') {
                return {
                    ...base,
                    characters: entries.map(entry => ({ name: entry.name, source: entry.source })),
                };
            }
            const matches = filterCharacters(entries, query);
            if (matches.length === 0) {
                return {
                    ...base,
                    query,
                    matches: [],
                    note: '没有这个角色。直接告诉用户没有，然后用默认音色发。',
                };
            }
            return {
                ...base,
                query,
                matches: matches.map(entry => ({
                    name: entry.name,
                    files: entry.files,
                    source: entry.source,
                })),
            };
        },
    };
}
//# sourceMappingURL=voices-tool.js.map