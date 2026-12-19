#!/bin/sh
set -eu
cd "$(git rev-parse --show-toplevel)"
if [ "$(git branch --show-current)" != main ]; then
  echo '请在 main 分支运行此脚本。' >&2
  exit 1
fi
if git diff --cached --quiet; then
  echo '请先用 git add -- 文件路径 选择本次要提交的文件。' >&2
  exit 1
fi

node tools/posts.js
git diff --cached --stat
git commit -m "${1:-更新博客}"
git push origin main
