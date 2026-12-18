export const isEnglish = (url: URL) => url.pathname.startsWith('/en/');
export const localPath = (path: string, en: boolean) => (en ? '/en' + path : path);
export const basePath = (url: URL) => url.pathname.replace(/^\/en\//, '/');

export function locales() {
  return [undefined, 'en'].map((locale) => ({ params: { locale } }));
}

export const siteText = (en: boolean) =>
  en
    ? {
        name: 'Yuanye · YuanYeYouTao',
        description:
          'Yuanye’s personal site and development journal. On Yuki, AI, and what happens when you live and work with the same agent for a long time.',
        lang: 'en',
        locale: 'en_US',
      }
    : {
        name: '遠野 · YuanYeYouTao',
        description: '遠野的個人網站與開發日誌。關於 Yuki、人工智慧，以及和一個 Agent 長久相處的日子。',
        lang: 'zh-Hant',
        locale: 'zh_TW',
      };

// Original Chinese permalinks remain valid. Tags shared across languages need no entry.
const translatedTags = [{ zh: '開發筆記', en: 'Dev Notes', slug: 'dev-notes' }];
export const tagSlug = (tag: string) => translatedTags.find((t) => t.en === tag)?.slug ?? tag;
export const tagHref = (tag: string, en: boolean) =>
  localPath('/tags/' + encodeURIComponent(tagSlug(tag)) + '/', en);

export function alternatePath(url: URL) {
  const path = basePath(url);
  const en = isEnglish(url);
  if (path === '/404/') return en ? '/404.html' : '/en/404/';
  for (const tag of translatedTags) {
    if (url.pathname === tagHref(en ? tag.en : tag.zh, en)) return tagHref(en ? tag.zh : tag.en, !en);
  }
  return localPath(path, !en);
}
