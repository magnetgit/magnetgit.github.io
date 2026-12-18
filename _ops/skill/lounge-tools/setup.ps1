# 게임 라운지 도구 한 번에 설치 (Windows 10/11, PowerShell)
#   실행: 이 폴더에서  powershell -ExecutionPolicy Bypass -File setup.ps1
#   이미 있는 것은 건너뜁니다. 두 번 돌려도 괜찮습니다.
$ErrorActionPreference = "Stop"
function Need($cmd, $id) {
  if (Get-Command $cmd -ErrorAction SilentlyContinue) { Write-Host "있음: $cmd" }
  else { Write-Host "설치: $id"; winget install -e --id $id --accept-source-agreements --accept-package-agreements }
}
Need git    Git.Git
Need gh     GitHub.cli
Need node   OpenJS.NodeJS.LTS
Need python Python.Python.3.12
Need ffmpeg Gyan.FFmpeg
# 방금 설치한 것을 이 창에서 바로 쓰게 PATH 다시 읽기
$env:Path = [Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [Environment]::GetEnvironmentVariable("Path","User")
Set-Location $PSScriptRoot
npm install
npx playwright install chromium
python -m pip install --user -r requirements.txt
Write-Host "`n끝. 확인: node check.js --help"
