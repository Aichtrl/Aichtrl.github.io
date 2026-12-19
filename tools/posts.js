'use strict';

const { execFileSync } = require('node:child_process');
const { parse } = require('hexo-front-matter');

// Read the original metadata before Hexo supplies a title and date from the file.
function checkPost(file, text) {
  let post;
  try {
    post = parse(text.replace(/\r\n?/g, '\n'));
  } catch {
    throw new Error(`${file} 的文章头部无法解析。`);
  }
  const problems = [];
  if (typeof post.title !== 'string' || !post.title.trim()) problems.push('缺少标题');
  if (!(post.date instanceof Date || typeof post.date === 'string') ||
      !Number.isFinite(new Date(post.date).getTime())) problems.push('缺少有效日期');
  if (!post._content.trim()) problems.push('正文为空');
  if ((post.published !== undefined && post.published !== true) ||
      post.draft || post.layout === 'draft') problems.push('标记为未发布');
  if (problems.length) {
    throw new Error(`${file} ${problems.join('、')}。未完成的文章请移到 source/_drafts/。`);
  }
}

// Check the actual index, including partially staged edits and forced additions.
function checkIndex() {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
  const files = git('ls-files', '-z', '--', 'source/_drafts/', '.claude/', 'source/_posts/');
  for (const file of files.split('\0').filter(Boolean)) {
    if (!file.startsWith('source/_posts/')) throw new Error(`请取消跟踪本地文件 ${file}`);
    if (file.endsWith('.md')) checkPost(file, git('show', ':' + file));
  }
}

if (require.main === module) {
  try {
    checkIndex();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { checkPost, checkIndex };
