// Regenerate miniprogram/miniprogram_npm from node_modules via the WeChat devtools CLI.
// The npm build step is the only official way to bundle tdesign-miniprogram for a native
// mini program, so this script drives the installed devtools instead of re-implementing it.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(here, '..');
const cli = process.env.WECHATIDE_CLI || 'E:\\微信web开发者工具\\wechatide.cmd';
const client = process.env.WECHATIDE_CLIENT || 'dsh-5';

if (!existsSync(cli)) {
  console.error('[build:npm] devtools CLI not found: ' + cli);
  console.error('[build:npm] set WECHATIDE_CLI or build npm from the devtools menu (工具 - 构建 npm).');
  process.exit(3);
}

const args = ['-c', client, 'build_npm', '--project', projectRoot];
const result = spawnSync(cli, args, {
  encoding: 'utf8',
  shell: true,
  env: { ...process.env, USERPROFILE: process.env.USERPROFILE || 'C:\\Users\\Administrator' },
});

const out = (result.stdout || '') + (result.stderr || '');
process.stdout.write(out);

if (result.status !== 0) {
  console.error('[build:npm] devtools call exited with ' + result.status);
  process.exit(result.status || 1);
}

const okLine = out.match(/"ok"\s*:\s*(true|false)/);
if (okLine && okLine[1] === 'true') {
  console.log('[build:npm] miniprogram_npm rebuilt for ' + projectRoot);
  process.exit(0);
}

console.error('[build:npm] devtools reported a failure');
process.exit(1);