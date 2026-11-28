#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const publicDir = path.join(root, 'public');
const failures = [];
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  const full = path.join(dir, entry.name);
  return entry.isDirectory() ? walk(full) : [full];
});
const rel = file => path.relative(root, file).split(path.sep).join('/');
const files = walk(publicDir);
const sourceFiles = files.filter(file => /\.(?:js|css|html|webmanifest)$/i.test(file));
const checkLocal = (raw, file, label) => {
  const url = raw.trim().replace(/^['"]|['"]$/g, '');
  if (!url || /^(?:[a-z][a-z\d+.-]*:|\/\/|#|data:|blob:)/i.test(url)) return;
  const clean = url.split(/[?#]/, 1)[0].replace(/^(?:\.\/|\/)+/, '');
  if (!clean || /[${}]/.test(clean)) return;
  const base = /^(?:\.\.\/|\.\/)/.test(url) && path.extname(file).toLowerCase() === '.css'
    ? path.dirname(file)
    : publicDir;
  const target = path.resolve(base, clean);
  if (!target.startsWith(publicDir + path.sep) && target !== publicDir) {
    failures.push(`${label} 路徑超出 public：${url}（${rel(file)}）`);
  } else if (!fs.existsSync(target)) {
    failures.push(`${label} 引用檔案不存在：${url}（${rel(file)}）`);
  }
};

const jsFiles = files.filter(file => file.endsWith('.js'));
for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) failures.push(`JavaScript 語法錯誤：${rel(file)}\n${result.stderr.trim()}`);
}
console.log(`JavaScript 語法檢查：${jsFiles.length} 個檔案`);

const htmlPath = path.join(publicDir, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const attrPattern = /<(?:script|link|img|source)\b[^>]*?\b(?:src|href)\s*=\s*(["'])(.*?)\1[^>]*>/gi;
let match;
while ((match = attrPattern.exec(html))) checkLocal(match[2], htmlPath, 'HTML');
console.log('HTML 本地 script/link/img/source 資源檢查：完成');

const literalAsset = /((?:\.\.\/|\.\/|\/)?(?:assets|styles|modules)\/[A-Za-z0-9_./-]+\.(?:webp|png|jpe?g|gif|svg|woff2?|wav|mp3|css|js))/g;
let assetCount = 0;
for (const file of sourceFiles) {
  const text = fs.readFileSync(file, 'utf8');
  let m;
  while ((m = literalAsset.exec(text))) {
    assetCount++;
    checkLocal(m[1], file, '動態資產');
  }
  if (file.endsWith('.js')) {
    const lines = text.split(/\r?\n/);
    lines.forEach((line, i) => {
      if (/<(?:img|source)\b[^>]*\bsrc\s*=\s*["']\s*['"]?\s*\+/.test(line) &&
          !/(?:imgSrc|imgU|safeImageUrl|AS\s*\()/.test(line)) {
        failures.push(`圖片輸出未使用安全 helper：${rel(file)}:${i + 1}`);
      }
      if (/background-image:url\(\s*['"]?\s*\+/.test(line) && !/(?:imgCss|safeImageUrl|esc\s*\()/.test(line)) {
        failures.push(`背景圖片輸出未使用安全 helper：${rel(file)}:${i + 1}`);
      }
    });
  }
}
console.log(`CSS/JS/HTML 動態資產檢查：${assetCount} 個文字引用`);

const swPath = path.join(publicDir, 'sw.js');
const sw = fs.readFileSync(swPath, 'utf8');
const coreMatch = sw.match(/const\s+CORE\s*=\s*\[([\s\S]*?)\];/);
if (!coreMatch) failures.push('無法解析 public/sw.js 的 CORE 快取清單');
else {
  const entries = [...coreMatch[1].matchAll(/["']([^"']+)["']/g)].map(item => item[1]);
  for (const entry of entries) checkLocal(entry, swPath, 'Service Worker');
  console.log(`Service Worker 核心快取檢查：${entries.length} 個資源`);
}

if (failures.length) {
  console.error('\n檢查失敗：');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else console.log('所有檢查通過。');
