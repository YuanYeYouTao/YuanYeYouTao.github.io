import rss from '@astrojs/rss';
import { getPosts, postHref } from '../../utils';
import { siteText, localPath, locales } from '../../i18n';

export const getStaticPaths = locales;

export async function GET(context) {
  const en = context.params.locale === 'en';
  const site = siteText(en);
  const posts = await getPosts(en);
  return rss({
    title: site.name,
    description: site.description,
    site: new URL(localPath('/', en), context.site),
    xmlns: { dc: 'http://purl.org/dc/elements/1.1/' },
    items: posts.map(({ data, id }) => ({
      title: data.title,
      description: data.description,
      pubDate: data.pubDate,
      categories: data.tags,
      customData:
        data.author &&
        '<dc:creator>' + data.author.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</dc:creator>',
      link: postHref(id),
    })),
    customData: '<language>' + site.lang + '</language>',
  });
}
