#!/usr/bin/env bash
# v2를 빌드하고 v1과 묶어 gh-pages 브랜치에 올린다.
#   /local_food_management/     ← v2/out
#   /local_food_management/v1/  ← v1 (backend 제외)
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
site=$(mktemp -d)
trap 'git -C "$root" worktree remove --force "$site/repo" 2>/dev/null || true; rm -rf "$site"' EXIT

cd "$root/v2"
npm ci
npm run build

cd "$root"
git fetch origin gh-pages
git worktree add --detach "$site/repo" FETCH_HEAD
cd "$site/repo"
git rm -rq .
cp -r "$root/v2/out/." .
mkdir -p v1 frontend
cp -r "$root/v1/index.html" "$root/v1/frontend" v1/
# v1이 최상위에 있던 시절의 주소
echo '<!DOCTYPE html><meta charset="utf-8"><title>로컬푸드 재고관리</title><meta http-equiv="refresh" content="0; url=../"><a href="../">새 주소로 이동</a>' > frontend/login.html
touch .nojekyll

git add -A
if git diff --cached --quiet; then echo "바뀐 내용이 없습니다."; exit 0; fi
git commit -qm "Deploy $(git -C "$root" rev-parse --short HEAD)"
git push origin HEAD:gh-pages
