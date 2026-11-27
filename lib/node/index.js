/**
 * MiMo TTS speech synthesis, Host half.
 *
 * This plugin answers two questions the browser asks of the Host: what the
 * engine is configured to do (`GET /api/mimotts/status`) and what one text
 * sounds like (`POST /api/mimotts/synthesize`). The API key never leaves the
 * Host — the browser sends text and receives WAV bytes.
 *
 * Settings are ordinary volatile Config fields, so the settings service
 * projects them into the configuration form the browser half renders on its
 * `语音合成` settings page. The automatic Plugins-page card is turned off:
 * this plugin owns its own settings page instead.
 * @module dsh-mimotts
 */
import { readFile, stat } from 'node:fs/promises';
import z from '@deepseek-ai/schemastery';
import { credentialRef } from '@deepseek-ai/dsh-credentials';
import { DEFAULT_BASE_URL, DEFAULT_CHARACTER, DEFAULT_CREDENTIAL_REF, DEFAULT_MAX_CHARS, DEFAULT_MODE, DEFAULT_MODEL, DEFAULT_SAMPLE_FILE, DEFAULT_SAMPLE_ROOT, DEFAULT_TIMEOUT_MS, DEFAULT_VOICE, DEFAULT_VOICE_DESIGN_PROMPT, PRESET_VOICES, VOICE_CLONE_MODEL, VOICE_DESIGN_MODEL, MIMOTTS_CLONE_SAMPLES_PATH, MIMOTTS_RECORDING_HEADER, MIMOTTS_RECORDINGS_PATH, MIMOTTS_STATUS_PATH, MIMOTTS_SYNTHESIZE_PATH, MIMOTTS_VOICES_PATH, } from "./settings.js";
import { resolveEngineConfig, synthesizeWithFallback, TtsError } from "./tts.js";
import { createSayTool } from "./tool.js";
import { createVoicesTool } from "./voices-tool.js";
import { resolveCatalogSample, nodeCatalogDeps, listAllCharacters, filterCharacters } from "./voice-catalog.js";
import { addVersion, deleteVersion, hasVersion, listRecordings, resynthesize, versionFilePath, } from "./recordings.js";
import { deleteVoice, listVoices, saveVoice } from "./voice-library.js";
import { cloneSampleFilePath, deleteCloneSample, listCloneSamples, saveCloneSample, } from "./clone-sample-library.js";
/** Cordis plugin name used by loader diagnostics. */
export const name = 'mimotts';
export const Config = z.object({
    apiKeyEnv: z.string().role('credential-ref').default(DEFAULT_CREDENTIAL_REF).volatile(),
    mode: z.union([z.const('voicedesign'), z.const('voiceclone'), z.const('tts')]).default(DEFAULT_MODE).volatile(),
    voiceDesignPrompt: z.string().default(DEFAULT_VOICE_DESIGN_PROMPT).volatile(),
    voice: z.string().default(DEFAULT_VOICE).volatile(),
    cloneSampleId: z.string().volatile(),
    sampleRoot: z.string().default(DEFAULT_SAMPLE_ROOT).volatile(),
    defaultCharacter: z.string().default(DEFAULT_CHARACTER).volatile(),
    defaultSample: z.string().default(DEFAULT_SAMPLE_FILE).volatile(),
    style: z.string().volatile(),
    maxChars: z.number().step(1).min(1).default(DEFAULT_MAX_CHARS).volatile(),
    timeoutMs: z.number().step(1).min(1).default(DEFAULT_TIMEOUT_MS).volatile(),
});
/**
 * Read the whole config as one consistent snapshot at operation start. The
 * credential reference resolves through the host credentials service, so the
 * literal key never lives in a configuration file; an absent service, an
 * unknown reference, or a missing value all resolve to an empty key, which
 * the engine reports as `not-configured`.
 */
/**
 * Resolve a sample id to its stored file and MIME type.
 * @param id - selected sample id; blank resolves to no sample.
 * @returns the absolute path and MIME, or blank path when unknown.
 */
async function resolveSample(id) {
    const empty = { path: '', mime: 'audio/mpeg', label: '' };
    const entries = (await listCloneSamples()).entries;
    // The configured id can go stale the moment the user swaps the sample in
    // the settings card (the library re-issues a uuid). Falling back to the
    // newest entry keeps clone mode working instead of silently degrading to
    // voice design — the user would hear a completely different voice.
    // 空 id = 用户没选克隆，保持不克隆；id 过期 = 自动落到最新样本。
    if (id === '')
        return empty;
    const found = entries.find(entry => entry.id === id) ?? entries[entries.length - 1];
    if (found === undefined)
        return empty;
    try {
        return { path: cloneSampleFilePath(found.id, found.fileName), mime: found.mime, label: found.name };
    }
    catch {
        return empty;
    }
}
async function resolveEngineSnapshot(ctx, config, overrides = {}, out) {
    const credentials = ctx.get?.('credentials');
    const ref = (config.apiKeyEnv.get() ?? '').trim();
    let apiKey = '';
    if (credentials !== undefined && ref !== '') {
        try {
            const resolved = await credentials.resolve(credentialRef(ref));
            apiKey = (resolved?.value ?? '').trim();
        }
        catch {
            apiKey = '';
        }
    }
    // Resolve the selected sample id to its on-disk path. An unknown id simply
    // leaves clone mode without a sample, which the engine reports cleanly.
    // Tool overrides (`character` / `sample`) relay across the uploaded library
    // and the read-only external directory before falling back to the default.
    const cloneSampleId = (overrides.cloneSampleId ?? config.cloneSampleId.get() ?? '').trim();
    let path = '';
    let mime = 'audio/mpeg';
    if (overrides.character !== undefined || overrides.sample !== undefined) {
        const found = await resolveCatalogSample({
            // 用可选链读：宿主若未把这三个字段激活成 Volatile，直接取会抛
            // TypeError，插件就再也起不来了——宁可退回默认值。
            root: (config.sampleRoot?.get?.() ?? '').trim(),
            defaultCharacter: (config.defaultCharacter?.get?.() ?? '').trim() || DEFAULT_CHARACTER,
            defaultSample: (config.defaultSample?.get?.() ?? '').trim() || DEFAULT_SAMPLE_FILE,
            character: overrides.character,
            sample: overrides.sample,
        });
        if (found !== undefined) {
            path = found.path;
            mime = found.mime;
            if (out !== undefined) {
                out.label = found.label;
                out.usedDefault = found.usedDefault;
            }
        }
    }
    else {
        const sample = await resolveSample(cloneSampleId);
        path = sample.path;
        mime = sample.mime;
        if (out !== undefined)
            out.label = sample.label;
    }
    return resolveEngineConfig({
        apiKey,
        // 点名了角色就必须走克隆、点名了预置音色就必须走 tts，否则会被
        // 「设置页默认模式」悄悄吞掉——用户听到的不是自己点的那一个。
        mode: overrides.mode ?? config.mode.get(),
        voiceDesignPrompt: config.voiceDesignPrompt.get(),
        voice: config.voice.get(),
        cloneSamplePath: path,
        cloneSampleMime: mime,
        style: config.style.get(),
        maxChars: config.maxChars.get(),
        timeoutMs: config.timeoutMs.get(),
    });
}
/**
 * Host registration: the settings presentation policy and the two Web routes.
 * @param ctx - plugin context; the routes appear when `webServer` and
 * `connection` exist (Web and Desktop GUI compositions).
 * @param config - live volatile settings.
 */
export function apply(ctx, config) {
    // This plugin owns its settings page (the browser half's `settings.section`
    // entry), so it opts out of the automatic Plugins-page config card.
    ctx.inject(['settings'], (child) => {
        child.effect(() => child.settings.configure({ auto: false }, ctx.fiber));
    });
    // Agent tool: text → WAV in the session workspace. Only compositions that
    // expose a `tools` service (chat / agent sessions) get it; the browser half
    // and pure web compositions simply never enter this callback.
    ctx.inject(['tools'], (child) => {
        child.effect(() => {
            const tools = child.tools;
            // 没有 tools 服务（纯 Web 组合）时什么都不注册，但 effect 仍要返回一个清理函数
            if (typeof tools?.register !== 'function')
                return () => { };
            // 单个工具注册失败绝不能拖垮插件加载：插件起不来时整个 Host 都会
            // 卡在启动阶段，比少一个工具严重得多。失败只记日志。
            let dispose = undefined;
            try {
                dispose = tools.register(createSayTool({
                    synthesize: async (request) => {
                        const catalog = { label: '', usedDefault: false };
                        const engine = await resolveEngineSnapshot(ctx, config, {
                            character: request.character,
                            sample: request.sample,
                            // 参数点名了哪一档就强制走哪一档，别让默认模式把它吞掉。
                            mode: request.character !== undefined ? 'voiceclone'
                                : request.voice !== undefined ? 'tts' : undefined,
                        }, catalog);
                        const outcome = await synthesizeWithFallback(engine, request);
                        const style = outcome.mode === 'voicedesign' ? '' : (request.style ?? '').trim() || engine.style;
                        const voice = outcome.mode === 'voicedesign' ? '' : (request.voice ?? '').trim() || engine.voice;
                        const label = catalog.label === ''
                            ? (outcome.mode === 'voiceclone' ? '默认克隆' : voice)
                            : catalog.label;
                        return {
                            wav: outcome.wav,
                            model: outcome.model,
                            style,
                            voice,
                            voiceLabel: `${outcome.mode === 'voiceclone' ? '克隆' : outcome.mode === 'voicedesign' ? '设计' : '预置'}-${label}`,
                            usedDefault: outcome.mode === 'voiceclone' && catalog.usedDefault,
                        };
                    },
                    // 同一份音频再进一次录音历史，设置页里可以回放对比
                    persist: async (request, outcome) => {
                        await addVersion(request.text, outcome.style === '' ? undefined : outcome.style, outcome.voice === '' ? undefined : outcome.voice, outcome.model, outcome.wav);
                    },
                    log: message => console.info(message),
                }));
            }
            catch (error) {
                console.error('[mimotts] say 工具注册失败（插件继续加载）：', error instanceof Error ? error.message : String(error));
            }
            let disposeVoices = undefined;
            try {
                disposeVoices = tools.register(createVoicesTool({
                    sampleRoot: () => (config.sampleRoot?.get?.() ?? '').trim(),
                    list: root => listAllCharacters(root, nodeCatalogDeps),
                }));
            }
            catch (error) {
                console.error('[mimotts] voices 工具注册失败（插件继续加载）：', error instanceof Error ? error.message : String(error));
            }
            return () => {
                if (typeof dispose === 'function')
                    dispose();
                if (typeof disposeVoices === 'function')
                    disposeVoices();
            };
        }, 'dsh-mimotts: say + voices tools');
    });
    ctx.inject(['webServer', 'connection'], (child) => {
        const fence = (req, res) => {
            // The configured Host/Origin fence plus browser authentication: an
            // unauthenticated LAN request must not spend the operator's API credits.
            const rejection = child.connection.requestRejection(req);
            if (rejection === undefined)
                return false;
            res.statusCode = rejection;
            res.end();
            return true;
        };
        const sendJson = (res, status, body) => {
            const bytes = Buffer.from(JSON.stringify(body), 'utf8');
            res.statusCode = status;
            res.setHeader('content-type', 'application/json; charset=utf-8');
            res.setHeader('cache-control', 'no-store');
            res.end(bytes);
        };
        const sendError = (res, status, body) => {
            sendJson(res, status, body);
        };
        child.effect(() => child.webServer.register({
            kind: 'exact',
            path: MIMOTTS_STATUS_PATH,
            handler: (req, res) => {
                if (fence(req, res))
                    return;
                if (req.method !== 'GET') {
                    sendError(res, 405, { error: { code: 'bad-request', message: 'GET only.' } });
                    return;
                }
                void (async () => {
                    const engine = await resolveEngineSnapshot(ctx, config);
                    const hasVoiceSample = engine.cloneSamplePath !== ''
                        ? await stat(engine.cloneSamplePath).then(value => value.isFile(), () => false)
                        : false;
                    const status = {
                        configured: engine.apiKey !== '',
                        mode: engine.mode,
                        model: engine.mode === 'voicedesign' ? VOICE_DESIGN_MODEL
                            : engine.mode === 'voiceclone' ? VOICE_CLONE_MODEL : DEFAULT_MODEL,
                        voice: engine.voice,
                        hasVoiceSample,
                        baseUrl: DEFAULT_BASE_URL,
                    };
                    sendJson(res, 200, status);
                })();
            },
        }), `dsh-mimotts: GET ${MIMOTTS_STATUS_PATH}`);
        child.effect(() => child.webServer.register({
            kind: 'exact',
            path: MIMOTTS_SYNTHESIZE_PATH,
            handler: (req, res) => {
                if (fence(req, res))
                    return;
                if (req.method !== 'POST') {
                    sendError(res, 405, { error: { code: 'bad-request', message: 'POST only.' } });
                    return;
                }
                void (async () => {
                    const parsed = await readJsonBody(req);
                    if (parsed === undefined) {
                        sendError(res, 400, { error: { code: 'bad-request', message: 'Request body is not a JSON object.' } });
                        return;
                    }
                    const request = parsed;
                    if (typeof request.text !== 'string' || request.text.trim() === '') {
                        sendError(res, 400, { error: { code: 'bad-request', message: 'A non-empty `text` string is required.' } });
                        return;
                    }
                    const engine = await resolveEngineSnapshot(ctx, config, {
                        cloneSampleId: typeof request.cloneSampleId === 'string' ? request.cloneSampleId : undefined,
                        character: typeof request.character === 'string' ? request.character : undefined,
                        sample: typeof request.sample === 'string' ? request.sample : undefined,
                        mode: typeof request.character === 'string' ? 'voiceclone'
                            : typeof request.voice === 'string' ? 'tts' : undefined,
                    });
                    try {
                        const outcome = await synthesizeWithFallback(engine, {
                            text: request.text,
                            mode: request.mode === 'tts' || request.mode === 'voicedesign' || request.mode === 'voiceclone'
                                ? request.mode : undefined,
                            voiceDesignPrompt: typeof request.voiceDesignPrompt === 'string' ? request.voiceDesignPrompt : undefined,
                            style: typeof request.style === 'string' ? request.style : undefined,
                            voice: typeof request.voice === 'string' ? request.voice : undefined,
                        });
                        const wav = outcome.wav;
                        res.statusCode = 200;
                        res.setHeader('content-type', 'audio/wav');
                        res.setHeader('cache-control', 'no-store');
                        // 实际生效的档位与是否降级。克隆失败会静默落到设计音色，听感
                        // 完全不同却没有任何提示——这两个头让「声音不对」能立刻定位。
                        res.setHeader('x-mimotts-mode', outcome.mode);
                        res.setHeader('x-mimotts-fallback', outcome.fallback ? '1' : '0');
                        res.end(Buffer.from(wav));
                    }
                    catch (error) {
                        const failure = error instanceof TtsError
                            ? error
                            : new TtsError('upstream-error', error instanceof Error ? error.message : String(error));
                        const status = failure.code === 'not-configured' ? 503
                            : failure.code === 'bad-request' || failure.code === 'text-too-long' ? 400
                                : failure.code === 'timeout' ? 504
                                    : 502;
                        sendError(res, status, { error: { code: failure.code, message: failure.message } });
                    }
                })();
            },
        }), `dsh-mimotts: POST ${MIMOTTS_SYNTHESIZE_PATH}`);
        // Parse a request's query string without trusting Node's URL parsing of a
        // possibly-relative req.url; a dummy base makes it absolute.
        const readQuery = (req) => {
            const url = new URL(req.url ?? '', 'http://localhost');
            return url.searchParams;
        };
        // GET lists the history; POST synthesizes and persists a new version.
        child.effect(() => child.webServer.register({
            kind: 'exact',
            path: MIMOTTS_RECORDINGS_PATH,
            handler: (req, res) => {
                if (fence(req, res))
                    return;
                if (req.method === 'GET') {
                    void listRecordings().then((index) => sendJson(res, 200, index));
                    return;
                }
                if (req.method !== 'POST') {
                    sendError(res, 405, { error: { code: 'bad-request', message: 'GET or POST only.' } });
                    return;
                }
                void (async () => {
                    const parsed = await readJsonBody(req);
                    if (parsed === undefined) {
                        sendError(res, 400, { error: { code: 'bad-request', message: 'Request body is not a JSON object.' } });
                        return;
                    }
                    const request = parsed;
                    if (typeof request.text !== 'string' || request.text.trim() === '') {
                        sendError(res, 400, { error: { code: 'bad-request', message: 'A non-empty `text` string is required.' } });
                        return;
                    }
                    const engine = await resolveEngineSnapshot(ctx, config, {
                        cloneSampleId: typeof request.cloneSampleId === 'string' ? request.cloneSampleId : undefined,
                        character: typeof request.character === 'string' ? request.character : undefined,
                        sample: typeof request.sample === 'string' ? request.sample : undefined,
                        mode: typeof request.character === 'string' ? 'voiceclone'
                            : typeof request.voice === 'string' ? 'tts' : undefined,
                    });
                    try {
                        const outcome = await synthesizeWithFallback(engine, {
                            text: request.text,
                            mode: request.mode === 'tts' || request.mode === 'voicedesign' || request.mode === 'voiceclone'
                                ? request.mode : undefined,
                            voiceDesignPrompt: typeof request.voiceDesignPrompt === 'string' ? request.voiceDesignPrompt : undefined,
                            style: typeof request.style === 'string' ? request.style : undefined,
                            voice: typeof request.voice === 'string' ? request.voice : undefined,
                        });
                        const wav = outcome.wav;
                        const style = outcome.mode === 'voicedesign' ? '' : (typeof request.style === 'string' ? request.style : '').trim() || engine.style;
                        const voice = outcome.mode === 'voicedesign' ? '' : (typeof request.voice === 'string' ? request.voice : '').trim() || engine.voice;
                        const { recording, version } = await addVersion(request.text, style || undefined, voice || undefined, outcome.model, wav);
                        res.statusCode = 200;
                        res.setHeader('content-type', 'audio/wav');
                        res.setHeader('cache-control', 'no-store');
                        res.setHeader(MIMOTTS_RECORDING_HEADER, Buffer.from(JSON.stringify({ recId: recording.id, verId: version.id })).toString('base64'));
                        res.end(Buffer.from(wav));
                    }
                    catch (error) {
                        const failure = error instanceof TtsError
                            ? error
                            : new TtsError('upstream-error', error instanceof Error ? error.message : String(error));
                        const status = failure.code === 'not-configured' ? 503
                            : failure.code === 'bad-request' || failure.code === 'text-too-long' ? 400
                                : failure.code === 'timeout' ? 504
                                    : 502;
                        sendError(res, status, { error: { code: failure.code, message: failure.message } });
                    }
                })();
            },
        }), `dsh-mimotts: ${MIMOTTS_RECORDINGS_PATH}`);
        // Re-synthesize a recording's text with the engine's current settings and
        // append a new version; older takes are preserved for comparison.
        child.effect(() => child.webServer.register({
            kind: 'exact',
            path: `${MIMOTTS_RECORDINGS_PATH}/resynth`,
            handler: (req, res) => {
                if (fence(req, res))
                    return;
                if (req.method !== 'POST') {
                    sendError(res, 405, { error: { code: 'bad-request', message: 'POST only.' } });
                    return;
                }
                const recId = readQuery(req).get('rec');
                if (recId === null) {
                    sendError(res, 400, { error: { code: 'bad-request', message: 'The `rec` query is required.' } });
                    return;
                }
                void (async () => {
                    const index = await listRecordings();
                    const recording = index.entries.find(entry => entry.id === recId);
                    if (recording === undefined) {
                        sendError(res, 404, { error: { code: 'bad-request', message: 'Unknown recording.' } });
                        return;
                    }
                    const engine = await resolveEngineSnapshot(ctx, config);
                    try {
                        const outcome = await synthesizeWithFallback(engine, { text: recording.text });
                        const added = await resynthesize(recId, outcome.mode === 'voicedesign' ? undefined : engine.style || undefined, outcome.mode === 'voicedesign' ? undefined : engine.voice || undefined, outcome.model, outcome.wav);
                        if (added === undefined) {
                            sendError(res, 404, { error: { code: 'bad-request', message: 'Recording vanished.' } });
                            return;
                        }
                        sendJson(res, 200, { recId: added.recording.id, verId: added.version.id });
                    }
                    catch (error) {
                        const failure = error instanceof TtsError
                            ? error
                            : new TtsError('upstream-error', error instanceof Error ? error.message : String(error));
                        const status = failure.code === 'not-configured' ? 503
                            : failure.code === 'timeout' ? 504
                                : 502;
                        sendError(res, status, { error: { code: failure.code, message: failure.message } });
                    }
                })();
            },
        }), `dsh-mimotts: ${MIMOTTS_RECORDINGS_PATH}/resynth`);
        // Delete one version (file + index entry).
        child.effect(() => child.webServer.register({
            kind: 'exact',
            path: `${MIMOTTS_RECORDINGS_PATH}/version`,
            handler: (req, res) => {
                if (fence(req, res))
                    return;
                if (req.method !== 'DELETE') {
                    sendError(res, 405, { error: { code: 'bad-request', message: 'DELETE only.' } });
                    return;
                }
                const recId = readQuery(req).get('rec');
                const verId = readQuery(req).get('ver');
                if (recId === null || verId === null) {
                    sendError(res, 400, { error: { code: 'bad-request', message: 'The `rec` and `ver` queries are required.' } });
                    return;
                }
                void deleteVersion(recId, verId).then((ok) => {
                    if (!ok) {
                        sendError(res, 404, { error: { code: 'bad-request', message: 'Unknown recording or version.' } });
                        return;
                    }
                    res.statusCode = 204;
                    res.end();
                });
            },
        }), `dsh-mimotts: ${MIMOTTS_RECORDINGS_PATH}/version`);
        // Serve one version's WAV. Authorization is the index, not the path, so a
        // request can only reach a version that actually exists.
        child.effect(() => child.webServer.register({
            kind: 'exact',
            path: `${MIMOTTS_RECORDINGS_PATH}/file`,
            handler: (req, res) => {
                if (fence(req, res))
                    return;
                if (req.method !== 'GET') {
                    sendError(res, 405, { error: { code: 'bad-request', message: 'GET only.' } });
                    return;
                }
                const recId = readQuery(req).get('rec');
                const verId = readQuery(req).get('ver');
                if (recId === null || verId === null) {
                    sendError(res, 400, { error: { code: 'bad-request', message: 'The `rec` and `ver` queries are required.' } });
                    return;
                }
                void (async () => {
                    if (!(await hasVersion(recId, verId))) {
                        sendError(res, 404, { error: { code: 'bad-request', message: 'Unknown recording or version.' } });
                        return;
                    }
                    try {
                        const data = await readFile(versionFilePath(recId, verId));
                        res.statusCode = 200;
                        res.setHeader('content-type', 'audio/wav');
                        res.setHeader('cache-control', 'no-store');
                        res.end(data);
                    }
                    catch {
                        sendError(res, 404, { error: { code: 'bad-request', message: 'File missing on disk.' } });
                    }
                })();
            },
        }), `dsh-mimotts: ${MIMOTTS_RECORDINGS_PATH}/file`);
        // Hand-saved voice descriptions: list, create, delete. Again behind the
        // same trust fence — a LAN request must not read or clutter the library.
        child.effect(() => child.webServer.register({
            kind: 'exact',
            path: MIMOTTS_VOICES_PATH,
            handler: (req, res) => {
                if (fence(req, res))
                    return;
                if (req.method === 'GET') {
                    void listVoices().then((index) => sendJson(res, 200, index));
                    return;
                }
                if (req.method === 'POST') {
                    void (async () => {
                        const parsed = await readJsonBody(req);
                        if (parsed === undefined) {
                            sendError(res, 400, { error: { code: 'bad-request', message: 'Request body is not a JSON object.' } });
                            return;
                        }
                        if (typeof parsed.name !== 'string' || typeof parsed.prompt !== 'string') {
                            sendError(res, 400, { error: { code: 'bad-request', message: '`name` and `prompt` strings are required.' } });
                            return;
                        }
                        try {
                            const entry = await saveVoice(parsed.name, parsed.prompt);
                            sendJson(res, 200, entry);
                        }
                        catch (error) {
                            sendError(res, 400, {
                                error: { code: 'bad-request', message: error instanceof Error ? error.message : String(error) },
                            });
                        }
                    })();
                    return;
                }
                if (req.method === 'DELETE') {
                    const id = readQuery(req).get('id');
                    if (id === null) {
                        sendError(res, 400, { error: { code: 'bad-request', message: 'The `id` query is required.' } });
                        return;
                    }
                    void deleteVoice(id).then((ok) => {
                        if (!ok) {
                            sendError(res, 404, { error: { code: 'bad-request', message: 'Unknown saved voice.' } });
                            return;
                        }
                        res.statusCode = 204;
                        res.end();
                    });
                    return;
                }
                sendError(res, 405, { error: { code: 'bad-request', message: 'GET, POST or DELETE only.' } });
            },
        }), `dsh-mimotts: ${MIMOTTS_VOICES_PATH}`);
        // Voice-clone reference samples: list, add from a local path, delete.
        child.effect(() => child.webServer.register({
            kind: 'exact',
            path: MIMOTTS_CLONE_SAMPLES_PATH,
            handler: (req, res) => {
                if (fence(req, res))
                    return;
                if (req.method === 'GET') {
                    void listCloneSamples().then((index) => sendJson(res, 200, index));
                    return;
                }
                if (req.method === 'POST') {
                    void (async () => {
                        const parsed = await readJsonBody(req);
                        if (parsed === undefined) {
                            sendError(res, 400, { error: { code: 'bad-request', message: 'Request body is not a JSON object.' } });
                            return;
                        }
                        if (typeof parsed.path !== 'string' || typeof parsed.name !== 'string') {
                            sendError(res, 400, { error: { code: 'bad-request', message: '`path` and `name` strings are required.' } });
                            return;
                        }
                        try {
                            const entry = await saveCloneSample(parsed.path, parsed.name);
                            sendJson(res, 200, entry);
                        }
                        catch (error) {
                            sendError(res, 400, {
                                error: { code: 'bad-request', message: error instanceof Error ? error.message : String(error) },
                            });
                        }
                    })();
                    return;
                }
                if (req.method === 'DELETE') {
                    const id = readQuery(req).get('id');
                    if (id === null) {
                        sendError(res, 400, { error: { code: 'bad-request', message: 'The `id` query is required.' } });
                        return;
                    }
                    void deleteCloneSample(id).then((ok) => {
                        if (!ok) {
                            sendError(res, 404, { error: { code: 'bad-request', message: 'Unknown sample.' } });
                            return;
                        }
                        res.statusCode = 204;
                        res.end();
                    });
                    return;
                }
                sendError(res, 405, { error: { code: 'bad-request', message: 'GET, POST or DELETE only.' } });
            },
        }), `dsh-mimotts: ${MIMOTTS_CLONE_SAMPLES_PATH}`);
    });
}
/** JSON body size limit; settings and one speak request are small. */
const MAX_BODY_BYTES = 1024 * 1024;
/**
 * Read one JSON object request body under the size limit.
 * @param req - inbound request.
 * @returns the parsed object, or undefined when the body is absent, oversized,
 * malformed, or not a JSON object.
 */
async function readJsonBody(req) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
        const buffer = chunk;
        size += buffer.length;
        if (size > MAX_BODY_BYTES)
            return undefined;
        chunks.push(buffer);
    }
    if (chunks.length === 0)
        return undefined;
    try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
            ? parsed
            : undefined;
    }
    catch {
        return undefined;
    }
}
//# sourceMappingURL=index.js.map