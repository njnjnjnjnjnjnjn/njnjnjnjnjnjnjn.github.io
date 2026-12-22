@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "HUGO_CACHEDIR=%~dp0.cache\hugo"

set /p "name=输入文章文件名（英文或拼音，不含空格，例如 my-first-note）："
if "%name%"=="" goto :eof

".hugo-bin\hugo.exe" new content "posts/%name%.md"
if errorlevel 1 ( pause & goto :eof )

echo.
echo 已创建 content\posts\%name%.md
echo 用记事本或 VS Code 打开它，改标题和正文，保存后刷新预览就能看到。
start "" notepad "content\posts\%name%.md"
pause
