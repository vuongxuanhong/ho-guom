// node shot.mjs name1 name2 ...   (views defined in page: window.HG.shot(name))
import { chromium } from 'playwright-core';
const views = process.argv.slice(2);
const port = process.env.PORT || 8765;
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true,
  args: ['--use-angle=gl','--enable-gpu','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
page.on('console', m => { if (m.type()==='error' || m.type()==='warning' || process.env.LOG) console.log('[page]', m.type(), m.text()); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`http://localhost:${port}/index.html?shot=1${process.env.Q||''}`);
await page.waitForFunction(() => window.HG && window.HG.ready, null, { timeout: 120000 });
console.log(await page.evaluate(() => window.HG.info()));
if (process.env.EVAL) console.log('EVAL', await page.evaluate(process.env.EVAL));
for (const v of views) {
  await page.evaluate(async (v) => await window.HG.shot(v), v);
  await page.screenshot({ path: `shots/${v.replace(/[^\w-]/g,'_')}.png` });
  console.log('shot', v);
}
await browser.close();
