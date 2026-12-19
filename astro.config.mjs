import { createHash } from 'node:crypto';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import published from './src/published-anchors.json' with { type: 'json' };

// Keep existing links, ribbons and reading positions through the Simplified
// Chinese edit. The map is build-only and keyed by the edited block's digest.
// New passages use their own digest. Astro still names new headings.
const readingAnchors = () => (tree, file) => {
  const seen = new Map();
  // Syntax highlighting and math can replace a block without retaining its source position.
  const text = (node) => node.value ?? node.children?.map(text).join('') ?? '';
  for (const node of tree.children) {
    // Inline HTML figures are still raw at this point in Astro's Markdown pipeline.
    const figure = node.type === 'raw' && /^<figure\b(?![^>]*\sid\s*=)/i.test(node.value);
    const heading = /^h[1-6]$/.test(node.tagName);
    if (
      !heading &&
      !figure &&
      !['p', 'ul', 'ol', 'table', 'pre', 'blockquote', 'figure', 'span'].includes(node.tagName)
    )
      continue;
    if (node.properties?.id) continue;
    const source = node.position
      ? file.value.slice(node.position.start.offset, node.position.end.offset)
      : text(node);
    const key = createHash('sha256').update(source).digest('hex').slice(0, 12);
    if (heading && !published[key]) continue;
    const n = (seen.get(key) || 0) + 1;
    seen.set(key, n);
    const id = (published[key] ?? 'read-' + key) + (n > 1 ? '-' + n : '');
    if (figure) node.value = node.value.replace(/^<figure/i, `<figure id="${id}"`);
    else node.properties.id = id;
  }
};

export default defineConfig({
  site: 'https://yuanyeyoutao.github.io',
  integrations: [sitemap()],
  redirects: {
    '/blog/hello-world': '/blog/',
    '/blog/introducing-yuki': '/projects/',
  },
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [rehypeKatex, readingAnchors],
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
    },
  },
});
