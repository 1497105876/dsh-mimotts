/**
 * profile 识别：桌面版把 profile 目录整条塞进 argv，必须认出来，
 * 不能像以前那样把第一个脚本路径当成 profile 名。
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { detectProfileName, profileScopedDefault } from '../lib/node/profile-dir.js'

function tempHome(profiles) {
  const home = mkdtempSync(join(tmpdir(), 'mimotts-home-'))
  mkdirSync(join(home, 'profiles'), { recursive: true })
  for (const name of profiles) mkdirSync(join(home, 'profiles', name), { recursive: true })
  return home
}

test('profile：桌面版 argv 里带 .../profiles/desktop 时识别为 desktop', () => {
  const home = tempHome(['desktop', 'web'])
  const previous = process.env.DSH_HOME
  process.env.DSH_HOME = home
  try {
    const argv = [
      'Z:\\dshdesktop\\resources\\app.asar\\dsh\\node_modules\\@deepseek-ai\\dsh-desktop-host\\lib\\index.js',
      'Z:\\dshdesktop\\resources\\app.asar\\dsh',
      join(home, 'profiles', 'desktop'),
      'Z:\\dshdesktop\\resources\\runtime\\primary-runtime',
    ]
    assert.equal(detectProfileName({ argv }), 'desktop')
  } finally {
    if (previous === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = previous
    rmSync(home, { recursive: true, force: true })
  }
})

test('profile：数据目录落到 profiles/<name>/ 下', () => {
  const home = tempHome(['desktop'])
  const previous = process.env.DSH_HOME
  process.env.DSH_HOME = home
  try {
    const argv = [join(home, 'profiles', 'desktop')]
    const dir = profileScopedDefault('mimotts-recordings', { argv })
    assert.equal(dir, join(home, 'profiles', 'desktop', 'mimotts-recordings'))
  } finally {
    if (previous === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = previous
    rmSync(home, { recursive: true, force: true })
  }
})

test('profile：显式 --profile 优先于路径参数', () => {
  const home = tempHome(['desktop', 'web'])
  const previous = process.env.DSH_HOME
  process.env.DSH_HOME = home
  try {
    const argv = ['--profile', 'web', join(home, 'profiles', 'desktop')]
    assert.equal(detectProfileName({ argv }), 'web')
    assert.equal(detectProfileName({ argv: ['--profile=web'] }), 'web')
  } finally {
    if (previous === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = previous
    rmSync(home, { recursive: true, force: true })
  }
})

test('profile：裸名字形式（dsh web）仍可用', () => {
  const home = tempHome(['web'])
  const previous = process.env.DSH_HOME
  process.env.DSH_HOME = home
  try {
    assert.equal(detectProfileName({ argv: ['web'] }), 'web')
  } finally {
    if (previous === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = previous
    rmSync(home, { recursive: true, force: true })
  }
})

test('profile：识别不到时返回空串，不瞎猜', () => {
  const home = tempHome(['desktop'])
  const previous = process.env.DSH_HOME
  process.env.DSH_HOME = home
  try {
    assert.equal(detectProfileName({ argv: ['--expose-internals', 'Z:\\some\\lib\\index.js'] }), '')
    assert.equal(detectProfileName({ argv: [] }), '')
  } finally {
    if (previous === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = previous
    rmSync(home, { recursive: true, force: true })
  }
})

test('profile：路径指向不存在的 profile 时返回空串', () => {
  const home = tempHome(['desktop'])
  const previous = process.env.DSH_HOME
  process.env.DSH_HOME = home
  try {
    const argv = [join(home, 'profiles', 'nope')]
    assert.equal(detectProfileName({ argv }), '')
  } finally {
    if (previous === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = previous
    rmSync(home, { recursive: true, force: true })
  }
})
