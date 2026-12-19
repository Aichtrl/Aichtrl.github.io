# 博客写作与发布

用 Node.js 24，在项目根目录运行 `npm ci` 安装依赖。

## 写作

1. 运行 `npx hexo new "我的文章"`。文章保存在 `source/_drafts/我的文章.md`，配图放在同名目录。
2. 运行 `npm run preview` 在本机预览草稿。用 `npm run server` 只看准备公开的内容。
3. 确定公开后，运行 `npx hexo publish post "我的文章"`。参数用草稿文件名，省略 `.md`。文章和同名附件会一起移到 `source/_posts/`，这一步只改本地文件。
4. 运行 `npm run build` 检查正式版本。它会清理生成目录和缓存，重新生成页面并检查站点地图与搜索索引。

草稿目录已被 Git 忽略，请单独备份。私人笔记和附件放在仓库外。`published: false` 不能限制他人读取公开仓库中的文件。

## 同步源码和发布网页

推送源码与部署网页是两个独立操作。

- **同步源码时**，用 `git add -- 文件路径` 逐项选择文章、附件或代码。用 `git diff --cached --stat` 核对清单，再在 Git Bash 中运行 `sh push.sh "更新博客"`。脚本检查暂存区，提交后推送到 `main`。直接运行 Git 命令会跳过脚本的检查。
- **发布网页时**，运行 `npm run deploy` 重新构建并检查，通过后发布到 `gh-pages`。它会读取工作目录，包括尚未提交的正式文章。请勿在 `_posts` 或 `source/img` 存放私人内容。

运行 `npm run test:publication` 验证发布流程。首次运行 `npm run test:layout` 前，先用 `npx playwright install chromium webkit` 安装测试所需的浏览器。Windows 的 Chromium 测试使用 Microsoft Edge。
