import test from 'node:test'
import assert from 'node:assert/strict'
import {
  resolveEngineConfig, synthesizeSpeech, synthesizeWithFallback, TtsError,
} from '../lib/node/tts.js'
import {
  DEFAULT_VOICE_DESIGN_PROMPT, VOICE_CLONE_MODEL, VOICE_DESIGN_MODEL,
} from '../lib/node/settings.js'
import { isRiffWav } from '../lib/node/wav.js'

const baseConfig = resolveEngineConfig({ apiKey: 'test-key' })

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function audioResponse(pcmBase64, status = 200) {
  return jsonResponse({ choices: [{ message: { audio: { data: pcmBase64 } } }] }, status)
}

function captureDeps(responses) {
  const calls = []
  let index = 0
  return {
    calls,
    deps: {
      fetch: async (url, init) => {
        calls.push({ url, init, payload: JSON.parse(init.body) })
        const response = responses[index] ?? responses[responses.length - 1]
        index += 1
        if (response instanceof Error) throw response
        return response
      },
      readVoiceSample: async () => new Uint8Array([9, 9]),
    },
  }
}

test('resolveEngineConfig fills every default including design mode', () => {
  const config = resolveEngineConfig({})
  assert.equal(config.baseUrl, 'https://api.xiaomimimo.com/v1')
  assert.equal(config.mode, 'voicedesign')
  assert.equal(config.voiceDesignPrompt, DEFAULT_VOICE_DESIGN_PROMPT)
  assert.equal(config.model, 'mimo-v2.5-tts')
  assert.equal(config.voice, 'mimo_default')
  assert.equal(config.maxChars, 2000)
  assert.equal(config.timeoutMs, 60000)
  assert.equal(config.apiKey, '')
})

test('resolveEngineConfig accepts tts mode and a custom prompt', () => {
  const config = resolveEngineConfig({ mode: 'tts', voiceDesignPrompt: '  自定义音色  ' })
  assert.equal(config.mode, 'tts')
  assert.equal(config.voiceDesignPrompt, '自定义音色')
})

test('voicedesign mode sends prompt in user, text in assistant, and no voice field', async () => {
  const { calls, deps } = captureDeps([
    audioResponse(Buffer.from([1, 2, 3, 4]).toString('base64')),
  ])
  const wav = await synthesizeSpeech(baseConfig, { text: '# 你好\n\n**世界**' }, deps)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://api.xiaomimimo.com/v1/chat/completions')
  assert.equal(calls[0].init.headers['api-key'], 'test-key')
  const payload = calls[0].payload
  assert.equal(payload.model, VOICE_DESIGN_MODEL)
  assert.deepEqual(payload.audio, { format: 'wav' })
  assert.equal(payload.audio.voice, undefined)
  assert.deepEqual(payload.messages, [
    { role: 'user', content: DEFAULT_VOICE_DESIGN_PROMPT },
    { role: 'assistant', content: '你好\n世界' },
  ])
  assert.ok(isRiffWav(wav), 'raw PCM arrives wrapped as WAV')
})

test('voicedesign mode accepts a per-call prompt override and ignores style', async () => {
  const { calls, deps } = captureDeps([
    audioResponse(Buffer.from([0, 0]).toString('base64')),
  ])
  await synthesizeSpeech(
    { ...baseConfig, style: '被忽略的风格' },
    { text: '内容', voiceDesignPrompt: '  清甜少女声  ', style: '开心' },
    deps,
  )
  assert.deepEqual(calls[0].payload.messages, [
    { role: 'user', content: '清甜少女声' },
    { role: 'assistant', content: '内容' },
  ])
})

test('tts mode keeps the original preset-voice request shape', async () => {
  const { calls, deps } = captureDeps([
    audioResponse(Buffer.from([0, 0]).toString('base64')),
  ])
  await synthesizeSpeech(
    { ...baseConfig, mode: 'tts', style: '默认风格' },
    { text: '内容', style: '开心', voice: '冰糖' },
    deps,
  )
  const payload = calls[0].payload
  assert.equal(payload.model, 'mimo-v2.5-tts')
  assert.deepEqual(payload.audio, { format: 'wav', voice: '冰糖' })
  assert.deepEqual(payload.messages, [{ role: 'assistant', content: '<style>开心</style>内容' }])
})

test('voiceclone mode sends the sample as a data URI, not the removed voice_audio', async () => {
  const { calls, deps } = captureDeps([
    audioResponse(Buffer.from([0, 0]).toString('base64')),
  ])
  await synthesizeSpeech(
    {
      ...baseConfig,
      mode: 'voiceclone',
      cloneSamplePath: '/samples/me.mp3',
      cloneSampleMime: 'audio/mpeg',
      style: '温柔地说',
    },
    { text: '内容' },
    deps,
  )
  const { payload } = calls[0]
  assert.equal(payload.model, VOICE_CLONE_MODEL)
  assert.equal(payload.audio.voice, `data:audio/mpeg;base64,${Buffer.from([9, 9]).toString('base64')}`)
  assert.equal(payload.audio.voice_audio, undefined)
  assert.deepEqual(payload.messages, [
    { role: 'user', content: '温柔地说' },
    { role: 'assistant', content: '内容' },
  ])
})

test('voiceclone mode refuses when no sample is selected', async () => {
  const { calls, deps } = captureDeps([])
  await assert.rejects(
    () => synthesizeSpeech({ ...baseConfig, mode: 'voiceclone' }, { text: '内容' }, deps),
    error => error instanceof TtsError && error.code === 'voice-sample-unreadable',
  )
  assert.equal(calls.length, 0)
})

test('a complete WAV response passes through untouched', async () => {
  const source = new Uint8Array(44 + 2)
  source.set([0x52, 0x49, 0x46, 0x46], 0)
  source.set([0x57, 0x41, 0x56, 0x45], 8)
  const { deps } = captureDeps([audioResponse(Buffer.from(source).toString('base64'))])
  const wav = await synthesizeSpeech(baseConfig, { text: '内容' }, deps)
  assert.deepEqual([...wav], [...source])
})

test('synthesizeSpeech refuses without a key and without speakable text', async () => {
  const { deps } = captureDeps([])
  await assert.rejects(
    () => synthesizeSpeech(resolveEngineConfig({}), { text: '内容' }, deps),
    error => error instanceof TtsError && error.code === 'not-configured',
  )
  await assert.rejects(
    () => synthesizeSpeech(baseConfig, { text: '   ' }, deps),
    error => error instanceof TtsError && error.code === 'bad-request',
  )
})

test('synthesizeSpeech maps upstream failures onto stable codes', async () => {
  const expectCode = async (response, code) => {
    const { deps } = captureDeps([response])
    await assert.rejects(
      () => synthesizeSpeech(baseConfig, { text: '内容' }, deps),
      (error) => {
        assert.ok(error instanceof TtsError)
        assert.equal(error.code, code)
        return true
      },
    )
  }
  await expectCode(jsonResponse({ error: { message: 'quota' } }, 429), 'upstream-error')
  await expectCode(jsonResponse({ choices: [{ message: {} }] }), 'invalid-audio')
})

test('synthesizeSpeech clamps long text at the configured budget', async () => {
  const { calls, deps } = captureDeps([
    audioResponse(Buffer.from([0, 0]).toString('base64')),
  ])
  await synthesizeSpeech({ ...baseConfig, maxChars: 5 }, { text: '一二三四五六七八九十' }, deps)
  assert.equal(calls[0].payload.messages[1].content.length, 5)
})

test('synthesizeWithFallback returns the design result on success', async () => {
  const { calls, deps } = captureDeps([
    audioResponse(Buffer.from([0, 0]).toString('base64')),
  ])
  const result = await synthesizeWithFallback(baseConfig, { text: '内容' }, deps)
  assert.equal(calls.length, 1)
  assert.equal(result.mode, 'voicedesign')
  assert.equal(result.model, VOICE_DESIGN_MODEL)
  assert.equal(result.fallback, false)
})

test('synthesizeWithFallback retries through preset TTS after an upstream failure', async () => {
  const { calls, deps } = captureDeps([
    jsonResponse({ error: { message: 'design down' } }, 503),
    audioResponse(Buffer.from([0, 0]).toString('base64')),
  ])
  const result = await synthesizeWithFallback(
    { ...baseConfig, style: '开心' },
    { text: '内容' },
    deps,
  )
  assert.equal(calls.length, 2)
  assert.equal(calls[0].payload.model, VOICE_DESIGN_MODEL)
  assert.equal(calls[1].payload.model, 'mimo-v2.5-tts')
  assert.equal(result.mode, 'tts')
  assert.equal(result.model, 'mimo-v2.5-tts')
  assert.equal(result.fallback, true)
})

test('synthesizeWithFallback falls back from clone to preset TTS', async () => {
  const { calls, deps } = captureDeps([
    jsonResponse({ error: { message: 'clone down' } }, 503),
    audioResponse(Buffer.from([0, 0]).toString('base64')),
  ])
  const result = await synthesizeWithFallback(
    {
      ...baseConfig,
      mode: 'voiceclone',
      cloneSamplePath: '/samples/me.mp3',
      cloneSampleMime: 'audio/mpeg',
    },
    { text: '内容' },
    deps,
  )
  assert.equal(calls.length, 2)
  assert.equal(calls[0].payload.model, VOICE_CLONE_MODEL)
  assert.equal(calls[1].payload.model, 'mimo-v2.5-tts')
  assert.equal(result.mode, 'tts')
  assert.equal(result.fallback, true)
})

test('synthesizeWithFallback never retries local failures', async () => {
  const { calls, deps } = captureDeps([])
  await assert.rejects(
    () => synthesizeWithFallback(resolveEngineConfig({}), { text: '内容' }, deps),
    error => error instanceof TtsError && error.code === 'not-configured',
  )
  assert.equal(calls.length, 0)

  const { calls: calls2, deps: deps2 } = captureDeps([])
  await assert.rejects(
    () => synthesizeWithFallback(baseConfig, { text: '  ' }, deps2),
    error => error instanceof TtsError && error.code === 'bad-request',
  )
  assert.equal(calls2.length, 0)
})

test('synthesizeWithFallback does not retry when tts mode is selected', async () => {
  const { calls, deps } = captureDeps([
    jsonResponse({ error: { message: 'down' } }, 503),
  ])
  await assert.rejects(
    () => synthesizeWithFallback({ ...baseConfig, mode: 'tts' }, { text: '内容' }, deps),
    error => error instanceof TtsError && error.code === 'upstream-error',
  )
  assert.equal(calls.length, 1)
})

test('a per-call mode switch overrides the configured mode', async () => {
  const { calls, deps } = captureDeps([
    audioResponse(Buffer.from([0, 0]).toString('base64')),
  ])
  const result = await synthesizeWithFallback(baseConfig, { text: '内容', mode: 'tts' }, deps)
  assert.equal(result.mode, 'tts')
  assert.equal(calls[0].payload.model, 'mimo-v2.5-tts')
})
