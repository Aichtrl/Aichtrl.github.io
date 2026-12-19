/* global hexo */

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const wordmark = fs.readFileSync(path.join(hexo.source_dir, '_partials/aichtrl.svg'), 'utf8').trim();

// Minimal post layout: publish date below title, no banner meta / footer blocks
hexo.extend.filter.register('theme_inject', (injects) => {
  injects.postMetaTop.raws = [];
  injects.postMetaBottom.raws = [];
  injects.postCopyright.raws = [];
  injects.postMarkdownBegin.file(
    'post-header',
    path.join(hexo.source_dir, '_partials/post-header.ejs')
  );
}, 100);

// Fluid puts its only 404 message in the hidden banner. Keep its redirect.
hexo.extend.filter.register('after_render:html', (html, locals) => {
  if (locals.path !== '404.html') return html;
  const seconds = locals.theme.page404.redirect_delay / 1000;
  return html.replace('<main>', `<main>
    <section class="not-found">
      <h1>404 · 页面不存在</h1>
      ${seconds ? `<p>${seconds} 秒后将自动返回首页。</p>` : ''}
      <a href="${hexo.config.root}">返回首页</a>
    </section>`);
});

// Inline the signature so its colors follow the site's day/night switch.
hexo.extend.filter.register('after_render:html', (html) => {
  html = html.replace(/(<a class="navbar-brand"[^>]*>)\s*<strong>[^<]*<\/strong>/,
    '$1' + wordmark);
  // Keep the theme switch available outside the collapsed mobile menu.
  const toggle = /<li class="nav-item" id="color-toggle-btn">[\s\S]*?<\/li>/;
  if (!toggle.test(html)) return html;
  const button = '<button id="color-toggle-btn" type="button" aria-label="切换日间或夜间模式" title="切换日间 / 夜间模式"><i class="iconfont icon-dark" id="color-toggle-icon" aria-hidden="true"></i></button>';
  return html.replace(toggle, '').replace('<button id="navbar-toggler-btn"', button + '<button id="navbar-toggler-btn"');
});
