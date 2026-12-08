/**
 * 游戏厅卡片墙验收：桌面 + 移动
 *   node scripts/shot-arcade.mjs [端口]
 */
import puppeteer from 'puppeteer-core';
import path from 'node:path';

const PORT = process.argv[2] ?? '4331';
const BASE = `http://127.0.0.1:${PORT}`;
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = path.resolve('shots');

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--force-color-profile=srgb'],
});

const page = await browser.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error') errs.push(m.text());
});

await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
await page.goto(`${BASE}/games/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 800));
await page.screenshot({ path: path.join(SHOTS, 'arcade-after-delete.png'), fullPage: true });

const cards = await page.evaluate(() =>
  [...document.querySelectorAll('.arc-card')].map((c) => ({
    name: c.querySelector('.arc-name')?.textContent?.trim(),
    en: c.querySelector('.arc-en')?.textContent?.trim(),
    href: c.getAttribute('href'),
    w: Math.round(c.getBoundingClientRect().width),
  })),
);
console.log('卡片数量：', cards.length);
for (const c of cards) console.log(`  ${c.name} (${c.en}) → ${c.href}  宽 ${c.w}px`);

// 战绩表行数
const rows = await page.evaluate(() => document.querySelectorAll('#arcRows tr').length);
console.log('战绩表行数：', rows);

// 移动端
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await page.reload({ waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 600));
await page.screenshot({ path: path.join(SHOTS, 'arcade-after-delete-mobile.png'), fullPage: true });
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
console.log('移动端横向溢出：', overflow, 'px');

// 已删页面应 404
for (const slug of ['zombie', 'jingbian', 'omen', 'meow']) {
  const res = await page.goto(`${BASE}/games/${slug}/`);
  console.log(`  /games/${slug}/ → ${res.status()}`);
}

console.log('页面报错：', errs.length ? errs : '无');
await browser.close();
