/**
 * Profile-aware data directory helpers.
 *
 * Every DSH profile boots inside one harness process, so the active profile
 * name is recoverable without touching cordis: the `DSH_PROFILE` env override,
 * the CLI argv (`dsh --profile web`, `dsh web`), or the plugin's own install
 * location (installed plugins live under `<home>/profiles/<name>/node_modules`,
 * while `link:` checkouts resolve back to the repo and detect nothing). A name
 * only counts when `<home>/profiles/<name>` really exists; otherwise the
 * caller keeps the legacy home-level directory.
 */
import fs from 'node:fs';
import os from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
function sanitizeProfileName(name) {
    const n = String(name ?? '').trim();
    if (!n || n.startsWith('.') || n.includes('..'))
        return '';
    if (/[\\/:*?"<>|]/.test(n))
        return '';
    return n;
}
function profileNameFromArgv(argv) {
    // 1. 显式参数最可信：--profile desktop / --profile=desktop
    for (let i = 0; i < argv.length; i += 1) {
        const arg = String(argv[i] ?? '');
        if (arg === '--profile')
            return String(argv[i + 1] ?? '').trim();
        if (arg.startsWith('--profile='))
            return arg.slice('--profile='.length).trim();
    }
    // 2. 桌面版把 profile 目录整条传进来（...\.dsh\profiles\desktop），
    //    这比任何猜测都准，所以优先于裸名字。
    for (const raw of argv) {
        const arg = String(raw ?? '').trim().replace(/[\\/]+$/, '');
        const match = /[\\/]profiles[\\/]([^\\/]+)$/.exec(arg);
        if (match !== null)
            return match[1].trim();
    }
    // 3. 裸名字形式（dsh web / dsh desktop）。只认不含路径分隔符的短名，
    //    免得把 .../lib/index.js 这类脚本路径当成 profile。
    for (const raw of argv) {
        const arg = String(raw ?? '').trim();
        if (!arg || arg.startsWith('-') || arg === 'plugin')
            continue;
        if (arg.includes('/') || arg.includes('\\'))
            continue;
        return arg;
    }
    return '';
}
function profileNameFromModuleUrl(moduleUrl, profilesDir) {
    try {
        let dir = dirname(fileURLToPath(moduleUrl));
        const expected = resolve(profilesDir).toLowerCase();
        for (;;) {
            const parent = dirname(dir);
            if (parent === dir)
                break;
            if (resolve(parent).toLowerCase() === expected) {
                const name = sanitizeProfileName(basename(dir));
                return name && fs.existsSync(join(profilesDir, name)) ? name : '';
            }
            dir = parent;
        }
    }
    catch { }
    return '';
}
/**
 * The active profile name, or `''` when the process was not booted under a
 * named profile (legacy global home).
 */
export function detectProfileName(options = {}) {
    const base = String(process.env.DSH_HOME ?? '').trim() || join(os.homedir(), '.dsh');
    const profilesDir = join(base, 'profiles');
    const valid = (name) => {
        const n = sanitizeProfileName(name);
        return n && fs.existsSync(join(profilesDir, n)) ? n : '';
    };
    const fromEnv = valid(process.env.DSH_PROFILE);
    if (fromEnv)
        return fromEnv;
    const fromArgv = valid(profileNameFromArgv(options.argv ?? process.argv.slice(2)));
    if (fromArgv)
        return fromArgv;
    if (options.moduleUrl)
        return valid(profileNameFromModuleUrl(options.moduleUrl, profilesDir));
    return '';
}
/**
 * The profile-scoped default for one data directory:
 * `<home>/profiles/<profile>/<dir>`, or `undefined` when no profile is active
 * (the caller keeps its legacy default).
 */
export function profileScopedDefault(dir, options = {}) {
    const profile = detectProfileName(options);
    if (!profile)
        return undefined;
    const base = String(process.env.DSH_HOME ?? '').trim() || join(os.homedir(), '.dsh');
    return join(base, 'profiles', profile, dir);
}
//# sourceMappingURL=profile-dir.js.map