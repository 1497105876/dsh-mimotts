/**
 * 跨库音色解析：上传库优先、同名文件接力到外部目录、找不到回落默认。
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import {
  filterCharacters, listAllCharacters, resolveCatalogSample,
} from '../lib/node/voice-catalog.js'
import { createVoicesTool } from '../lib/node/voices-tool.js'

const ROOT = '/samples'
const UP = '/uploads'

const U1 = '11111111-1111-4111-8111-111111111111'
const U2 = '22222222-2222-4222-8222-222222222222'
const uploaded = [
  { id: U1, name: '胡桃1', fileName: `${U1}.wav`, mime: 'audio/wav', bytes: 1, createdAt: '' },
  { id: U2, name: '甘雨', fileName: `${U2}.mp3`, mime: 'audio/mpeg', bytes: 1, createdAt: '' },
]

function deps(files = {}) {
  return {
    listUploaded: async () => uploaded,
    listDirs: async () => ['胡桃', '甘雨', '刻晴'],
    listAudio: async (dir) => files[dir] ?? [],
  }
}

const base = {
  root: ROOT,
  defaultCharacter: '胡桃',
  defaultSample: '胡桃1.wav',
}

test('跨库接力：上传库的同名角色优先', async () => {
  const found = await resolveCatalogSample({ ...base, character: '甘雨' }, deps())
  assert.equal(found.source, 'uploaded')
  assert.equal(found.label, '甘雨')
})

test('跨库接力：上传库没有指定文件时去外部目录找', async () => {
  const found = await resolveCatalogSample(
    { ...base, character: '胡桃', sample: '胡桃3.wav' },
    deps({ [join(ROOT, '胡桃')]: ['胡桃1.wav', '胡桃3.wav'] }),
  )
  assert.equal(found.source, 'directory')
  assert.equal(found.label, '胡桃/胡桃3.wav')
  assert.match(found.path, /胡桃3\.wav$/)
  assert.equal(found.usedDefault, false)
})

test('跨库接力：外部目录独有角色也能用', async () => {
  const found = await resolveCatalogSample(
    { ...base, character: '刻晴' },
    deps({ [join(ROOT, '刻晴')]: ['刻晴1.wav'] }),
  )
  assert.equal(found.source, 'directory')
  assert.equal(found.label, '刻晴/刻晴1.wav')
})

test('跨库接力：角色不存在时回落默认胡桃1并标记', async () => {
  const found = await resolveCatalogSample(
    { ...base, character: '不存在的角色' },
    deps(),
  )
  assert.equal(found.label, '胡桃1')
  assert.equal(found.usedDefault, true)
})

test('跨库接力：sample 名写错时用同角色第一条，不整个换人', async () => {
  // 刻晴只存在于外部目录，用来单独验证「同角色回落」
  const found = await resolveCatalogSample(
    { ...base, character: '刻晴', sample: '刻晴9.wav' },
    deps({ [join(ROOT, '刻晴')]: ['刻晴1.wav', '刻晴2.wav'] }),
  )
  assert.equal(found.source, 'directory')
  assert.match(found.label, /刻晴1\.wav$/, '应回落到同角色第一个样本')
  assert.equal(found.usedDefault, true, '要标记出来，好让模型如实说明')
})

test('跨库接力：上传库有该角色但 sample 名写错，同样回落到它自己', async () => {
  const found = await resolveCatalogSample(
    { ...base, character: '甘雨', sample: '甘雨9.wav' },
    deps(),
  )
  assert.equal(found.source, 'uploaded')
  assert.equal(found.label, '甘雨')
  assert.equal(found.usedDefault, true)
})

test('跨库接力：默认角色自己也没有时返回 undefined', async () => {
  const found = await resolveCatalogSample(
    { ...base, character: '不存在' },
    { ...deps(), listUploaded: async () => [] },
  )
  assert.equal(found, undefined)
})

test('角色清单：两个来源都列出，上传的在前', async () => {
  const entries = await listAllCharacters(
    ROOT,
    deps({ [join(ROOT, '胡桃')]: ['胡桃3.wav'], [join(ROOT, '刻晴')]: ['刻晴1.wav'] }),
  )
  assert.deepEqual(entries.map(e => e.name), ['胡桃1', '甘雨', '胡桃', '刻晴'])
  assert.equal(entries[0].source, 'uploaded')
  assert.equal(entries[3].source, 'directory')
})

test('角色搜索：名字和文件名都能命中', () => {
  const entries = [
    { name: '胡桃', files: ['胡桃3.wav'], source: 'uploaded' },
    { name: '刻晴', files: ['刻晴1.wav'], source: 'directory' },
  ]
  assert.deepEqual(filterCharacters(entries, '刻').map(e => e.name), ['刻晴'])
  assert.deepEqual(filterCharacters(entries, '胡桃3').map(e => e.name), ['胡桃'])
  assert.deepEqual(filterCharacters(entries, ''), entries)
})

test('voices 工具：空词给名字，关键词给文件，搜不到只说没有', async () => {
  const tool = createVoicesTool({
    sampleRoot: () => ROOT,
    list: async () => [
      { name: '胡桃', files: ['胡桃1.wav'], source: 'uploaded' },
      { name: '刻晴', files: ['刻晴1.wav'], source: 'directory' },
    ],
  })
  const all = await tool.execute({})
  assert.equal(all.characters.length, 2)
  assert.equal(all.total, 2)
  const hit = await tool.execute({ query: '刻' })
  assert.equal(hit.matches.length, 1)
  assert.deepEqual(hit.matches[0].files, ['刻晴1.wav'])
  const miss = await tool.execute({ query: '小云' })
  assert.deepEqual(miss.matches, [])
  assert.match(miss.note, /没有这个角色/)
})
