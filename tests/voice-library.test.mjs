/**
 * 音色描述历史：存/列/删、排序、校验、隔离目录。
 * 只用临时目录，不碰用户 profile 里的真实数据。
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  deleteVoice, listVoices, saveVoice, VOICES_SUBDIR,
} from '../lib/node/voice-library.js'

function tempRoot() {
  return mkdtempSync(join(tmpdir(), 'mimotts-voices-'))
}

test('音色库：空目录返回空列表', async () => {
  const root = tempRoot()
  try {
    const index = await listVoices({ root })
    assert.deepEqual(index, { entries: [] })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('音色库：保存 → 列表按新到旧 → 删除生命周期', async () => {
  const root = tempRoot()
  try {
    const first = await saveVoice('  邻家少女  ', '  清甜少女声，语速偏快  ', { root })
    assert.equal(first.name, '邻家少女')
    assert.equal(first.prompt, '清甜少女声，语速偏快')
    assert.match(first.id, /^[0-9a-f-]{36}$/)

    const second = await saveVoice('深夜电台', '低沉磁性男声', { root })
    const index = await listVoices({ root })
    assert.deepEqual(index.entries.map(entry => entry.name), ['深夜电台', '邻家少女'])

    assert.equal(await deleteVoice(first.id, { root }), true)
    assert.deepEqual((await listVoices({ root })).entries.map(entry => entry.name), ['深夜电台'])
    assert.equal(await deleteVoice(first.id, { root }), false)
    assert.equal(await deleteVoice(second.id, { root }), true)
    assert.deepEqual((await listVoices({ root })).entries, [])
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('音色库：描述独立存于 voices 子目录', async () => {
  const root = tempRoot()
  try {
    await saveVoice('测试', '描述', { root })
    const { existsSync } = await import('node:fs')
    assert.equal(existsSync(join(root, VOICES_SUBDIR, 'index.json')), true)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('音色库：空名字/空描述/超长都拒绝', async () => {
  const root = tempRoot()
  try {
    await assert.rejects(() => saveVoice('   ', '描述', { root }), /音色名称/)
    await assert.rejects(() => saveVoice('名字', '   ', { root }), /音色描述/)
    await assert.rejects(() => saveVoice('x'.repeat(51), '描述', { root }), /音色名称/)
    await assert.rejects(() => saveVoice('名字', 'd'.repeat(4001), { root }), /音色描述/)
    assert.deepEqual((await listVoices({ root })).entries, [])
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('音色库：损坏的索引当作空库，不抛异常', async () => {
  const root = tempRoot()
  try {
    const { mkdirSync, writeFileSync } = await import('node:fs')
    mkdirSync(join(root, VOICES_SUBDIR), { recursive: true })
    writeFileSync(join(root, VOICES_SUBDIR, 'index.json'), '{not json')
    assert.deepEqual((await listVoices({ root })).entries, [])
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
