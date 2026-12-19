// Exercise the published URLs, including pre-conversion links and bookmarks.
import { chromium } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const root = process.argv[2] ?? 'http://127.0.0.1:4321';
const out = process.argv[3] ?? '.astro/hans';
await mkdir(out, { recursive: true });
const report = { pages: [], feeds: [], errors: [] };
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 810 } });
  page.on('pageerror', (e) => report.errors.push(e.message));
  const url = (path) => new URL(path, root).href;
  const visit = async (path) => {
    const response = await page.goto(url(path));
    assert.ok(response.ok(), path);
    await page.evaluate(() => document.fonts.ready);
    const info = await page.evaluate(() => ({
      path: decodeURIComponent(location.pathname),
      title: document.title,
      lang: document.documentElement.lang,
      locale: document.querySelector('[property="og:locale"]').content,
      alternate: document.querySelector('link[hreflang="zh-Hans"]')?.href,
      fonts: performance
        .getEntriesByType('resource')
        .map((r) => r.name.split('/').pop())
        .filter((x) => /^(noto-|ark).*woff2$/.test(x)),
      failedFonts: [...document.fonts].filter((font) => font.status === 'error').map((font) => font.family),
      links: [...document.querySelectorAll('.prose a')].map((a) => a.getAttribute('href')),
      overflow: document.documentElement.scrollWidth - innerWidth,
    }));
    report.pages.push(info);
    const en = path.startsWith('/en/');
    assert.equal(info.lang, en ? 'en' : 'zh-Hans');
    assert.equal(info.locale, en ? 'en_US' : 'zh_CN');
    assert.ok(info.alternate);
    assert.deepEqual(info.failedFonts, []);
    assert.equal(info.overflow, 0, path);
    if (!en) {
      assert.ok(info.title.includes('远野'));
      assert.doesNotMatch(
        await page.locator('body').innerText(),
        /遠野|專案|開發|閱讀|程式碼|網站|書籤|會話|關於/
      );
    }
    return info;
  };
  for (const path of ['/', '/about/', '/projects/', '/blog/', '/tags/', '/en/', '/en/blog/']) await visit(path);
  await page.locator('a[href="/en/tags/dev-notes/"]').first().click();
  await page.waitForURL(url('/en/tags/dev-notes/'));
  await page.locator('[data-language]').first().click();
  await page.waitForURL(url('/tags/開發筆記/'));
  assert.equal(await page.locator('h1').innerText(), '开发笔记');
  await visit('/tags/開發筆記/');
  await page.locator('[data-language]').first().click();
  await page.waitForURL(url('/en/tags/dev-notes/'));
  const story = '/blog/the-handoff/';
  await page.evaluate((path) => localStorage.setItem('ribbons:' + path, '["read-bd0db1b8a164"]'), story);
  const article = await visit(story + '#read-bd0db1b8a164');
  assert.ok(article.fonts.includes('noto-sc-book.woff2'));
  assert.ok(article.links.includes('https://github.com/YuanYeYouTao/Yuki/pull/855'));
  assert.match(await page.locator('#read-bd0db1b8a164').innerText(), /远野叫我给 Claude/);
  await page.locator('a[href="#read-bd0db1b8a164"]').first().waitFor({ state: 'attached' });
  await page.screenshot({ path: out + '/journal.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  await visit('/blog/yuki-dev-journey/');
  await page.screenshot({ path: out + '/mobile.png' });
  await visit('/en/blog/yuki-dev-journey/');
  // Follow the rest of the public journal, project and tag routes on mobile.
  const sitemap = await (await page.request.get(url('/sitemap-0.xml'))).text();
  for (const [, link] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const path = new URL(link).pathname;
    if (!path.endsWith('/play/') && !report.pages.some((p) => p.path === decodeURIComponent(path)))
      await visit(path);
  }
  await visit('/404.html');
  for (const path of ['/rss.xml', '/en/rss.xml']) {
    const xml = await (await page.request.get(url(path))).text();
    const feed = await page.evaluate((s) => {
      const rss = new DOMParser().parseFromString(s, 'application/xml');
      return {
        lang: rss.querySelector('language').textContent,
        titles: [...rss.querySelectorAll('item title')].map((n) => n.textContent),
        tags: [...rss.querySelectorAll('category')].map((n) => n.textContent),
      };
    }, xml);
    report.feeds.push(feed);
    assert.equal(feed.lang, path.startsWith('/en/') ? 'en' : 'zh-Hans');
    assert.ok(feed.tags.includes(feed.lang === 'en' ? 'Dev Notes' : '开发笔记'));
  }
  assert.deepEqual(report.errors, []);
  console.log('Validated', report.pages.length, 'pages and both feeds in', out);
} finally {
  await writeFile(out + '/results.json', JSON.stringify(report, null, 2));
  await browser.close();
}
