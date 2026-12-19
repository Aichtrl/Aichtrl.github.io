/* global hexo */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { checkPost } = require('../tools/posts');

function checkOutput() {
  const read = name => fs.readFileSync(path.join(hexo.public_dir, name), 'utf8');
  const routes = new Set(hexo.route.list());
  if (!routes.has('index.html')) throw new Error('请用 npm run deploy 重新构建后发布。');

  // The Git deployer copies every file, including old files unknown to Hexo.
  for (const file of fs.readdirSync(hexo.public_dir, { recursive: true, withFileTypes: true })) {
    if (file.isDirectory()) continue;
    const name = path.relative(hexo.public_dir, path.join(file.parentPath, file.name)).replaceAll('\\', '/');
    if (!routes.has(name)) throw new Error(`发现旧文件 ${name}，请用 npm run build 重新构建。`);
  }

  const site = new URL(hexo.config.url);
  const resolveURL = value => {
    const url = new URL(value, site);
    const name = hexo.route.format(decodeURIComponent(url.pathname));
    if (url.origin !== site.origin || !routes.has(name) ||
        !fs.existsSync(path.join(hexo.public_dir, name))) {
      throw new Error(`找不到索引指向的页面 ${value}`);
    }
    return name;
  };
  const locations = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)];
  const sitemap = new Set(locations.map(match => resolveURL(match[1])));
  const textMap = new Set(read('sitemap.txt').trim().split(/\s+/).map(resolveURL));
  if (textMap.size !== sitemap.size || [...textMap].some(name => !sitemap.has(name))) {
    throw new Error('两份站点地图的地址不一致。');
  }
  const posts = hexo.locals.get('posts').toArray();
  const postPath = post => hexo.route.format(post.path);
  if (!sitemap.has('index.html') ||
      posts.some(post => post.sitemap !== false && !sitemap.has(postPath(post)))) {
    throw new Error('站点地图缺少首页或已发布文章。');
  }
  const json = JSON.parse(read('search.json')).map(item => item.url);
  const xml = [...read('local-search.xml').matchAll(/<url>([^<]+)<\/url>/g)].map(match => match[1]);
  function checkSearch(urls, expected) {
    const indexed = new Set(urls.map(resolveURL));
    if (indexed.size !== expected.length || expected.some(post => !indexed.has(postPath(post)))) {
      throw new Error('搜索索引和公开文章不一致。');
    }
  }
  checkSearch(json, posts);
  // Fluid respects indexing: false, whereas hexo-generator-searchdb includes all posts.
  checkSearch(xml, posts.filter(post => post.indexing !== false));
  hexo.log.info(`已核对 ${posts.length} 篇文章、两份搜索索引和 ${sitemap.size} 个站点地图地址。`);
}

hexo.extend.filter.register('after_init', () => {
  const command = hexo.extend.console.alias[hexo.env.cmd?.toLowerCase()];
  if (command !== 'generate' && command !== 'deploy') return;
  const args = hexo.env.args;
  if (args.draft || args.drafts || hexo.config.render_drafts) {
    throw new Error('请用 npm run preview 在本机预览草稿，正式构建不能包含草稿。');
  }
  const dir = path.join(hexo.source_dir, '_posts');
  for (const file of fs.readdirSync(dir, { recursive: true })) {
    if (file.endsWith('.md')) checkPost(file, fs.readFileSync(path.join(dir, file), 'utf8'));
  }
  // after_generate runs before Hexo writes the files. Check them on disk before Git runs.
  hexo.on('deployBefore', checkOutput);
  if (command === 'generate' && !args.deploy && !args.d) {
    hexo.extend.filter.register('before_exit', checkOutput);
  }
});
