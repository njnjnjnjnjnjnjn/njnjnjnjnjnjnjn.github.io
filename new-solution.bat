@echo off
setlocal
cd /d "%~dp0"
set "HUGO_CACHEDIR=%~dp0.cache\hugo"

set /p "slug=Solution folder name (english/pinyin, e.g. leetcode-2-add-two-numbers): "
if not defined slug goto :eof

".hugo-bin\hugo.exe" new content --kind solutions "solutions/%slug%/index.md"
if errorlevel 1 (
  echo Failed to create the solution. Check the folder name and try again.
  pause
  goto :eof
)

echo.
echo Created content\solutions\%slug%\index.md
echo Fill in title, platform, problem id, difficulty, topics, source_url and the content.
start "" notepad "content\solutions\%slug%\index.md"
pause
