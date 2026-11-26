/**
 * Locale bundles for the MiMo TTS plugin: the speak entry under each finalized
 * assistant message, its player, the Plugins-page configuration card, and the
 * speech-history settings page.
 * @module dsh-mimotts/client/locales
 */

// Type-only: pulls the SlotRegistry's LocaleNamespaceMap merge so the
// `'settings.mimotts'` seat below is a legal key.
import type {} from '@deepseek-ai/dsh-client-ui-slots'

/** Dictionary namespace owned by this plugin. */
export const NS = 'settings.mimotts'

/** Locale keys this plugin renders. */
export type MimottsLocaleKey =
  | 'nav'
  | 'speak' | 'synthesize' | 'playing' | 'paused' | 'play' | 'pause' | 'progress'
  | 'notConfigured' | 'emptyText' | 'truncated'
  | 'error.notConfigured' | 'error.badRequest' | 'error.timeout'
  | 'error.upstream' | 'error.invalidAudio' | 'error.voiceSample' | 'error.generic'
  | 'audition' | 'auditioning' | 'auditionHint'
  | 'apiKey' | 'apiKeyHint' | 'apiKeySet' | 'apiKeyUnset' | 'apiKeyRef' | 'apiKeyRefDefault'
  | 'baseUrl' | 'baseUrlHint'
  | 'mode' | 'modeHint' | 'modeDesign' | 'modeClone' | 'modeTts'
  | 'voiceDesignPrompt' | 'voiceDesignPromptHint'
  | 'labelDesign' | 'labelClone' | 'labelTts'
  | 'cloneSample' | 'cloneNoSample' | 'cloneManage' | 'cloneMissing'
  | 'cloneSampleTitle' | 'cloneSampleHint' | 'cloneSampleEmpty' | 'cloneCurrent'
  | 'clonePathPlaceholder' | 'cloneNamePlaceholder' | 'cloneAdd' | 'cloneSaveHint'
  | 'cloneStyleHint'
  | 'model' | 'modelHint'
  | 'voice' | 'voiceHint'
  | 'voiceSamplePath' | 'voiceSamplePathHint'
  | 'style' | 'styleHint'
  | 'maxChars' | 'maxCharsHint'
  | 'timeoutMs' | 'timeoutMsHint'
  | 'advanced' | 'advancedHint'
  | 'resetDefault' | 'voiceHistory' | 'voiceHistoryTitle' | 'voiceHistoryHint'
  | 'voiceHistoryEmpty' | 'voiceUse' | 'voiceSaveCurrent' | 'voiceSaving'
  | 'voiceNamePlaceholder' | 'voiceSaveHint' | 'close'
  | 'overridden' | 'reset' | 'invalidNumber'
  | 'readOnly' | 'unavailable' | 'save' | 'saving' | 'saveFailed'
  | 'recordings' | 'recordingsEmpty' | 'recordingsHint'
  | 'reSynthesize' | 'reSynthesizing' | 'reSynthesizeHint' | 'deleteVersion' | 'confirmDelete'

/** English copy. */
export const en: Record<MimottsLocaleKey, string> = {
  nav: 'Speech history',
  speak: 'Read aloud',
  synthesize: 'Synthesizing…',
  playing: 'Playing',
  paused: 'Paused',
  play: 'Play',
  pause: 'Pause',
  progress: 'Playback position',
  notConfigured: 'No MiMo API key is configured yet.',
  emptyText: 'This message carries no speakable text.',
  truncated: 'The reply is long; only the opening is spoken.',
  'error.notConfigured': 'Set the MiMo API key on the plugin card on the Plugins page first.',
  'error.badRequest': 'The text could not be spoken as-is.',
  'error.timeout': 'MiMo TTS did not answer in time.',
  'error.upstream': 'MiMo TTS rejected the request.',
  'error.invalidAudio': 'MiMo TTS returned audio that could not be played.',
  'error.voiceSample': 'The voice-clone sample could not be read on the Host.',
  'error.generic': 'Speech synthesis failed.',
  audition: 'Play sample',
  auditioning: 'Preparing sample…',
  auditionHint: 'Speaks a sample sentence with the settings currently on this card, saved or not.',
  apiKey: 'API Key',
  apiKeyHint: 'Paste the MiMo API key here. It is stored in the host credentials store and never rides a page response; clearing the field and saving changes nothing.',
  apiKeyRef: 'Credential reference:',
  apiKeyRefDefault: 'Credential reference: MIMO_API_KEY (default).',
  apiKeySet: 'A key is configured.',
  apiKeyUnset: 'No key is configured.',
  baseUrl: 'Endpoint base',
  baseUrlHint: 'Leave blank to use https://api.xiaomimimo.com/v1; /chat/completions is appended.',
  mode: 'Synthesis mode',
  modeHint: 'Priority: voice clone → voice design → preset TTS. Whichever you pick starts there and only falls further down on failure.',
  modeDesign: 'Voice design',
  modeClone: 'Voice clone (default)',
  modeTts: 'Preset TTS',
  voiceDesignPrompt: 'Voice description',
  voiceDesignPromptHint: 'Sent as the user message. Describe age, timbre, mood and pace in 1–4 sentences; leave blank to use the built-in default.',
  labelDesign: 'Voice design',
  labelClone: 'Voice clone',
  labelTts: 'Preset voice',
  cloneSample: 'Reference sample',
  cloneSampleHint: 'Pick a saved sample from the library. The original file is copied into the plugin data directory; deleting the original will not break it.',
  cloneNoSample: 'No sample selected',
  cloneMissing: 'Selected sample is missing',
  cloneManage: 'Manage samples',
  cloneSampleTitle: 'Voice-clone samples',
  cloneSampleEmpty: 'No samples yet. Add one below with a local mp3 or wav path.',
  cloneCurrent: 'current',
  clonePathPlaceholder: 'Local audio path (e.g. D:\\voice.wav)',
  cloneNamePlaceholder: 'Sample name',
  cloneAdd: 'Add sample',
  cloneSaveHint: 'Only mp3/wav, up to 7 MB. The file is copied; the original is untouched.',
  cloneStyleHint: 'Optional. Directions for how the cloned voice should speak; leave blank to let the sample speak naturally.',
  model: 'Fallback model',
  modelHint: 'Used by preset TTS, including the automatic fallback; blank uses mimo-v2.5-tts.',
  voice: 'Preset voice',
  voiceHint: 'Used in preset mode and whenever clone or design falls back.',
  voiceSamplePath: 'Voice-clone sample (Host path)',
  voiceSamplePathHint: 'A 5–15 s WAV (24 kHz / 16-bit / mono) on the Host. Leave blank to speak with the preset voice.',
  style: 'Default speaking style',
  styleHint: 'A natural-language phrase such as "开心", "语速慢", or "东北话". Leave blank to let the model judge for itself (recommended).',
  maxChars: 'Max characters per request',
  maxCharsHint: 'Longer replies are spoken from the beginning up to this budget, cut at a sentence boundary.',
  timeoutMs: 'Request timeout (ms)',
  timeoutMsHint: 'Upper bound on one synthesis round-trip to MiMo TTS.',
  overridden: 'Overridden',
  reset: 'Reset to default',
  advanced: 'Advanced settings',
  advancedHint: 'Only change these if you know what they do. The MiMo endpoint and models are fixed and cannot be changed here.',
  resetDefault: 'Restore default',
  voiceHistory: 'History',
  voiceHistoryTitle: 'Saved voices',
  voiceHistoryHint: 'Saved here only when you press Save. Pick one to fill the description box; the card is not saved until you save it.',
  voiceHistoryEmpty: 'Nothing saved yet. Name the current description and save it below.',
  voiceUse: 'Use this',
  voiceSaveCurrent: 'Save current',
  voiceSaving: 'Saving…',
  voiceNamePlaceholder: 'Name this voice (e.g. Girl next door)',
  voiceSaveHint: 'Saves the description currently in the card, not the last saved one.',
  close: 'Close',
  invalidNumber: 'Enter a number, or leave blank to use the default.',
  readOnly: 'This deployment stores settings read-only.',
  unavailable: 'This plugin is not loaded, so it cannot be configured right now.',
  save: 'Save',
  saving: 'Saving…',
  saveFailed: 'The deployment did not accept these values; they were left for you to correct.',
  recordings: 'Speech history',
  recordingsEmpty: 'No speech recorded yet. Read a message aloud and it is saved here.',
  recordingsHint: 'Every read-aloud is saved. Each take shows the mode and voice used; Re-synthesize adds a new take with the current settings and keeps the old ones for comparison.',
  reSynthesize: 'Re-synthesize',
  reSynthesizing: 'Re-synthesizing…',
  reSynthesizeHint: 'Speak this text again with the current settings and add a new version; older versions are kept.',
  deleteVersion: 'Delete',
  confirmDelete: 'Delete? Click again',
}

/** Simplified Chinese copy. */
export const zh: Record<MimottsLocaleKey, string> = {
  nav: '语音历史',
  speak: '朗读',
  synthesize: '正在合成…',
  playing: '播放中',
  paused: '已暂停',
  play: '播放',
  pause: '暂停',
  progress: '播放进度',
  notConfigured: '尚未配置 MiMo API Key。',
  emptyText: '这条消息没有可朗读的文本。',
  truncated: '回复较长，只朗读开头部分。',
  'error.notConfigured': '请先在「插件」页的本插件卡片里配置 MiMo API Key。',
  'error.badRequest': '这段文本无法直接朗读。',
  'error.timeout': 'MiMo TTS 响应超时。',
  'error.upstream': 'MiMo TTS 拒绝了这次请求。',
  'error.invalidAudio': 'MiMo TTS 返回的音频无法播放。',
  'error.voiceSample': '宿主上的音色克隆样本无法读取。',
  'error.generic': '语音合成失败。',
  audition: '试听',
  auditioning: '正在准备试听…',
  auditionHint: '用卡片当前的设置（含未保存的修改）朗读一句示例。',
  apiKey: 'API Key',
  apiKeyHint: '在这里粘贴 MiMo API Key。密钥只存进宿主凭据存储，不会回传到页面；清空后保存不会改动已存的密钥。',
  apiKeyRef: '凭据引用名：',
  apiKeyRefDefault: '凭据引用名：MIMO_API_KEY（默认）。',
  apiKeySet: '已配置密钥。',
  apiKeyUnset: '未配置密钥。',
  baseUrl: '接口地址',
  baseUrlHint: '留空使用 https://api.xiaomimimo.com/v1，自动追加 /chat/completions。',
  mode: '合成方式',
  modeHint: '优先级：音色克隆 → 音色设计 → 预置音色。手动选哪个就从哪一级开始，失败时只会往下一级降。',
  modeDesign: '音色设计',
  modeClone: '音色克隆（默认）',
  modeTts: '预置音色',
  voiceDesignPrompt: '音色描述',
  voiceDesignPromptHint: '作为 user 消息发送。用 1–4 句写清年龄、质感、情绪和语速；留空则使用内置默认描述。',
  labelDesign: '音色设计',
  labelClone: '音色克隆',
  labelTts: '预置音色',
  cloneSample: '参考音频',
  cloneSampleHint: '从样本库里选一段。添加时会把文件复制进插件数据目录，原文件删了也不影响。',
  cloneNoSample: '未选择样本',
  cloneMissing: '所选样本已不存在',
  cloneManage: '管理样本',
  cloneSampleTitle: '音色克隆样本',
  cloneSampleEmpty: '还没有样本。在下面填本地 mp3/wav 路径添加。',
  cloneCurrent: '当前',
  clonePathPlaceholder: '本地音频路径，例如 D:\\voice.wav',
  cloneNamePlaceholder: '给样本起个名字',
  cloneAdd: '添加样本',
  cloneSaveHint: '只支持 mp3/wav，最大 7 MB。文件会被复制一份，原文件不动。',
  cloneStyleHint: '可选：告诉克隆出来的声音该怎么说；留空则按样本自然语气。',
  model: '兜底模型',
  modelHint: '预置音色模式及自动降级时使用；留空使用 mimo-v2.5-tts。',
  voice: '预置音色',
  voiceHint: '预置模式下使用；克隆或设计降级时也用它兜底。',
  voiceSamplePath: '音色克隆样本（宿主路径）',
  voiceSamplePathHint: '宿主上的 5–15 秒 WAV（24kHz/16bit/单声道）。留空则使用预置音色。',
  style: '默认风格',
  styleHint: '自然语言描述，例如「开心」「语速慢」「东北话」。留空由模型自行判断（推荐）。',
  maxChars: '单次最大字符数',
  maxCharsHint: '超出预算的回复只朗读开头，并在句末截断。',
  timeoutMs: '请求超时（毫秒）',
  timeoutMsHint: '单次合成请求的最长等待时间。',
  overridden: '已覆盖',
  reset: '恢复默认',
  advanced: '高级设置',
  advancedHint: '不了解的项不要动。本插件专用于小米 MiMo，接口地址与模型已写死；这里只放字符数、超时和降级用的音色。',
  resetDefault: '恢复默认',
  voiceHistory: '历史',
  voiceHistoryTitle: '已存音色',
  voiceHistoryHint: '只有点「保存当前」才会存到这里。选中一条会填进上面的描述框，仍需保存卡片才生效。',
  voiceHistoryEmpty: '还没有保存过。给当前描述起个名字，在下面保存。',
  voiceUse: '用这个',
  voiceSaveCurrent: '保存当前',
  voiceSaving: '保存中…',
  voiceNamePlaceholder: '给这个音色起个名字，比如「邻家少女」',
  voiceSaveHint: '保存的是卡片里现在的描述，不是上次保存的那份。',
  close: '关闭',
  invalidNumber: '请填数字；留空表示使用默认值。',
  readOnly: '本部署的设置为只读。',
  unavailable: '该插件当前未加载，暂时无法配置。',
  save: '保存',
  saving: '保存中…',
  saveFailed: '本部署没有接受这些值，已保留供你修改。',
  recordings: '语音历史',
  recordingsEmpty: '还没有保存的语音。朗读一条消息就会自动存到这里。',
  recordingsHint: '每次朗读都会保存。每个版本都标出当时用的音色方式；「重新合成」用当前设置生成一个新版本，旧版本保留，方便对比。',
  reSynthesize: '重新合成',
  reSynthesizing: '正在重新合成…',
  reSynthesizeHint: '用当前设置重读这段文字，生成一个新版本；已有的版本会保留。',
  deleteVersion: '删除',
  confirmDelete: '确认删除？再点一次',
}

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** MiMo TTS speak entry, player, Plugins-page card, and history page copy. */
    'settings.mimotts': MimottsLocaleKey
  }
}
