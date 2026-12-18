#!/usr/bin/env bash
# 게임 라운지 도구 한 번에 설치 (macOS: Homebrew / Linux: apt). 이 폴더에서  bash setup.sh
set -e
cd "$(dirname "$0")"
if command -v brew >/dev/null; then
  for p in git gh node python ffmpeg; do command -v ${p/python/python3} >/dev/null || brew install $p; done
elif command -v apt-get >/dev/null; then
  sudo apt-get update && sudo apt-get install -y git gh nodejs npm python3 python3-pip ffmpeg
fi
npm install
npx playwright install chromium
python3 -m pip install --user -r requirements.txt || python3 -m pip install --user --break-system-packages -r requirements.txt
echo "끝. 확인: node check.js --help"
