/**
 * 音色克隆样本库：复制进库、列表、删除、格式与容量校验。
 * 只用临时目录，不碰用户 profile 里的真实数据。
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  CLONE_SAMPLES_SUBDIR, cloneSampleFilePath, deleteCloneSample, listCloneSamples,
  MAX_SAMPLE_BYTES, saveCloneSample,
} from '../lib/node/clone-sample-library.js'

function tempDirs() {
  const root = mkdtempSync(join(tmpdir(), 'mimotts-clone-'))
  const source = mkdtempSync(join(tmpdir(), 'mimotts-source-'))
  return { root, source }
}

function writeSource(dir, name, bytes) {
  const path = join(dir, name)
  writeFileSync(path, bytes)
  return path
}

test('样本库：复制进库 → 列表 → 删除，原文件不动', async () => {
  const { root, source } = tempDirs()
  try {
    const original = writeSource(source, 'me.mp3', Buffer.from([1, 2, 3, 4]))
    const entry = await saveCloneSample(original, '  我的声音  ', { root })
    assert.equal(entry.name, '我的声音')
    assert.equal(entry.mime, 'audio/mpeg')
    assert.equal(entry.bytes, 4)
    assert.equal(existsSync(original), true)
    assert.equal(existsSync(cloneSampleFilePath(entry.id, entry.fileName, { root })), true)

    const list = await listCloneSamples({ root })
    assert.deepEqual(list.entries.map(item => item.name), ['我的声音'])

    assert.equal(await deleteCloneSample(entry.id, { root }), true)
    assert.equal(existsSync(cloneSampleFilePath(entry.id, entry.fileName, { root })), false)
    assert.deepEqual((await listCloneSamples({ root })).entries, [])
  } finally {
    rmSync(root, { recursive: true, force: true })
    rmSync(source, { recursive: true, force: true })
  }
})

test('样本库：wav 走 audio/wav', async () => {
  const { root, source } = tempDirs()
  try {
    const original = writeSource(source, 'me.wav', Buffer.from([1, 2]))
    const entry = await saveCloneSample(original, 'WAV', { root })
    assert.equal(entry.mime, 'audio/wav')
    assert.match(entry.fileName, /^[0-9a-f-]{36}\.wav$/)
  } finally {
    rmSync(root, { recursive: true, force: true })
    rmSync(source, { recursive: true, force: true })
  }
})

test('样本库：只收 mp3/wav，拒空文件/超容量/空名字', async () => {
  const { root, source } = tempDirs()
  try {
    const txt = writeSource(source, 'me.txt', Buffer.from([1, 2]))
    await assert.rejects(() => saveCloneSample(txt, '名字', { root }), /mp3 和 wav/)
    const empty = writeSource(source, 'empty.mp3', Buffer.alloc(0))
    await assert.rejects(() => saveCloneSample(empty, '名字', { root }), /空文件/)
    const big = writeSource(source, 'big.mp3', Buffer.alloc(MAX_SAMPLE_BYTES + 1))
    await assert.rejects(() => saveCloneSample(big, '名字', { root }), /不能超过/)
    const good = writeSource(source, 'ok.mp3', Buffer.from([1]))
    await assert.rejects(() => saveCloneSample(good, '   ', { root }), /样本名称/)
    assert.deepEqual((await listCloneSamples({ root })).entries, [])
  } finally {
    rmSync(root, { recursive: true, force: true })
    rmSync(source, { recursive: true, force: true })
  }
})

test('样本库：非法文件名拒绝对目录外的路径', async () => {
  const { root } = tempDirs()
  try {
    assert.throws(() => cloneSampleFilePath('id', '../../evil.mp3', { root }), /非法/)
    assert.throws(() => cloneSampleFilePath('../evil', 'a.mp3', { root }), /非法/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('样本库：损坏索引当作空库', async () => {
  const { root } = tempDirs()
  try {
    const dir = join(root, CLONE_SAMPLES_SUBDIR)
    const { mkdirSync } = await import('node:fs')
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'index.json'), '{bad')
    assert.deepEqual((await listCloneSamples({ root })).entries, [])
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
