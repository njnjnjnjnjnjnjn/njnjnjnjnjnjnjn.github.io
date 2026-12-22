@echo off
setlocal
cd /d "%~dp0"
set "HUGO_CACHEDIR=%~dp0.cache\hugo"

set /p "name=Post file name (english/pinyin, no spaces, e.g. my-first-note): "
if not defined name goto :eof

".hugo-bin\hugo.exe" new content "posts/%name%.md"
if errorlevel 1 (
  echo Failed to create the post. Check the file name and try again.
  pause
  goto :eof
)

echo.
echo Created content\posts\%name%.md
echo Edit it and save; refresh the preview to see changes.
start "" notepad "content\posts\%name%.md"
pause
