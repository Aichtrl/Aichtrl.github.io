const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const Hexo = require('hexo');
const { checkPost } = require('../tools/posts');

const root = path.resolve(__dirname, '..');
const sample = '---\ntitle: Example\ndate: 2026-01-02 13:00:00\n---\nPublic text';

function fixture(t) {
  const base = path.join(root, 'test-results');
  fs.mkdirSync(base, { recursive: true });
  const dir = fs.mkdtempSync(path.join(base, 'publication-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const item of ['.gitignore', 'package.json', '_config.yml', '_config.fluid.yml',
    'scripts', 'tools', 'scaffolds', 'source/_partials']) {
    fs.cpSync(path.join(root, item), path.join(dir, item), { recursive: true });
  }
  fs.mkdirSync(path.join(dir, 'source/_posts'));
  fs.writeFileSync(path.join(dir, 'source/_posts/example.md'), sample);
  return dir;
}

async function createSite(dir, command, args = {}) {
  const site = new Hexo(dir, { _: [command], silent: true, ...args });
  site.plugin_dir = path.join(root, 'node_modules');
  await site.init();
  // Never contact the configured remote in a test.
  site.config.deploy = { type: 'local-test' };
  return site;
}

test('正式文章需要标题、日期、正文和公开状态', () => {
  checkPost('ok.md', sample.replaceAll('\n', '\r\n'));
  for (const text of ['', 'text', sample.replace('Example', ''), sample.replace('2026-01-02', 'oops'),
    sample.replace('Public text', ''), sample.replace('date:', 'published: false\ndate:')]) {
    assert.throws(() => checkPost('bad.md', text), /bad\.md/);
  }
});

test('检查暂存的版本，拦截强制加入的草稿', t => {
  const cwd = fixture(t);
  const git = (...args) => execFileSync('git', args, { cwd, stdio: 'pipe' });
  const check = () => spawnSync(process.execPath, ['tools/posts.js'], { cwd, encoding: 'utf8' });
  git('init', '--quiet');
  const post = 'source/_posts/example.md';
  fs.writeFileSync(path.join(cwd, post), 'unfinished');
  git('add', '--', post);
  fs.writeFileSync(path.join(cwd, post), sample);
  assert.match(check().stderr, /example\.md/);
  git('add', '--', post);
  assert.equal(check().status, 0);
  const draft = 'source/_drafts/private.md';
  fs.mkdirSync(path.join(cwd, 'source/_drafts'));
  fs.writeFileSync(path.join(cwd, draft), sample);
  git('check-ignore', '--', draft);
  git('add', '-f', '--', draft);
  assert.match(check().stderr, /_drafts/);
});

test('草稿和附件仅在本地预览及转正后可见', async t => {
  const dir = fixture(t);
  const preview = await createSite(dir, 'server', { draft: true });
  assert.equal(preview.config.server.ip, '127.0.0.1');
  await preview.call('new', { _: ['Test Draft'] });
  const draft = path.join(dir, 'source/_drafts/Test-Draft');
  fs.appendFileSync(draft + '.md', '\nUNPUBLISHED_EXAMPLE');
  fs.writeFileSync(path.join(draft, 'figure.txt'), 'UNPUBLISHED_ASSET');
  await preview.load();
  assert.equal(preview.locals.get('posts').length, 2);
  await preview.exit();

  const site = await createSite(dir, 'generate');
  await site.call('clean');
  await site.call('generate', { bail: true });
  await site.exit();
  assert.equal(site.locals.get('posts').length, 1);
  for (const name of site.route.list()) {
    const data = fs.readFileSync(path.join(site.public_dir, name));
    assert.ok(!data.includes('UNPUBLISHED_'), name);
  }
  await site.call('publish', { _: ['post', 'Test-Draft'] });
  const live = await createSite(dir, 'generate');
  await live.call('clean');
  await live.call('generate', { bail: true });
  await live.exit();
  assert.equal(live.locals.get('posts').length, 2);
  assert.ok(live.route.list().some(name => name.endsWith('/Test-Draft/figure.txt')));
  assert.match(fs.readFileSync(path.join(live.public_dir, 'local-search.xml'), 'utf8'), /UNPUBLISHED_EXAMPLE/);
});

test('正式生成和部署拒绝草稿开关、旧文件与站点地图死链', async t => {
  const dir = fixture(t);
  await assert.rejects(createSite(dir, 'generate', { draft: true }), /preview/);
  await assert.rejects(createSite(dir, 'deploy', { drafts: true }), /preview/);
  const site = await createSite(dir, 'deploy');
  let deployments = 0;
  site.extend.deployer.register('local-test', () => { deployments++; });
  await site.call('deploy', { generate: true, bail: true });
  assert.equal(deployments, 1);
  const extra = path.join(site.public_dir, 'stale.html');
  fs.writeFileSync(extra, 'old');
  await assert.rejects(site.call('deploy', {}), /stale\.html/);
  fs.unlinkSync(extra);
  const search = path.join(site.public_dir, 'search.json');
  const validSearch = fs.readFileSync(search);
  fs.writeFileSync(search, '[]');
  await assert.rejects(site.call('deploy', {}), /搜索索引/);
  fs.writeFileSync(search, validSearch);
  fs.appendFileSync(path.join(site.public_dir, 'sitemap.xml'), '<loc>/missing/</loc>');
  await assert.rejects(site.call('deploy', {}), /missing/);
  assert.equal(deployments, 1);
});
