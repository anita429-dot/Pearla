#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');

const root = path.resolve(__dirname, '..', 'public');
const chromium = process.env.CHROMIUM || '/usr/bin/chromium';
if (!fs.existsSync(chromium)) {
  console.error(`找不到 Chromium：${chromium}`);
  process.exit(1);
}

const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let raw;
  try { raw = decodeURIComponent((req.url || '/').split('?')[0]); }
  catch (e) { res.statusCode = 400; res.end('bad request'); return; }
  const file = path.resolve(root, raw === '/' ? 'index.html' : `.${raw}`);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.statusCode = 404;
    res.end('not found');
    return;
  }
  res.setHeader('Content-Type', mime[path.extname(file).toLowerCase()] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});

function finish(result, stdout, stderr) {
  server.close();
  const dom = stdout || '';
  const browserErrors = (stderr || '').split(/\r?\n/).filter(line => /Uncaught|TypeError|ReferenceError|SyntaxError|Failed to load resource/i.test(line));
  if (result.error) browserErrors.push(`Chromium smoke test 執行失敗：${result.error.message}`);
  const checks = [
    ['Chromium 啟動成功', result.code === 0 && !result.error],
    ['首頁標題存在', /<title>\s*Pearla/i.test(dom)],
    ['首頁初始化完成', /連接成功/.test(dom)],
    ['沒有瀏覽器 JavaScript 錯誤', browserErrors.length === 0],
  ];
  checks.forEach(([name, ok]) => console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`));
  if (browserErrors.length) console.error(browserErrors.join('\n'));
  process.exitCode = checks.every(([, ok]) => ok) ? 0 : 1;
}

server.listen(0, '127.0.0.1', () => {
  const port = server.address().port;
  const child = spawn(chromium, [
    '--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--virtual-time-budget=7000', '--dump-dom', `http://127.0.0.1:${port}/`
  ], { stdio: ['ignore', 'pipe', 'pipe'] });
  let stdout = '', stderr = '', timedOut = false;
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', chunk => { stdout += chunk; });
  child.stderr.on('data', chunk => { stderr += chunk; });
  const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, 20000);
  child.on('error', error => { clearTimeout(timer); finish({ code: null, error }, stdout, stderr); });
  child.on('close', (code, signal) => {
    clearTimeout(timer);
    finish({ code, signal, error: timedOut ? new Error('Chromium 執行逾時（20 秒）') : null }, stdout, stderr);
  });
});
