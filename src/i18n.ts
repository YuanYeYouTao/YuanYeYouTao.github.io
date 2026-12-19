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
        name: '远野 · YuanYeYouTao',
        description: '远野的个人网站与开发日志。关于 Yuki、人工智能，以及和一个 Agent 长久相处的日子。',
        lang: 'zh-Hans',
        locale: 'zh_CN',
      };

// Original Chinese permalinks remain valid. Tags shared across languages need no entry.
const translatedTags = [{ zh: '开发笔记', en: 'Dev Notes', zhSlug: '開發筆記', enSlug: 'dev-notes' }];
export function tagSlug(tag: string) {
  const item = translatedTags.find((t) => t.en === tag || t.zh === tag);
  return item ? (item.en === tag ? item.enSlug : item.zhSlug) : tag;
}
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
