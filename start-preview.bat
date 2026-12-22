@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 博客本地预览
set "HUGO_CACHEDIR=%~dp0.cache\hugo"

rem 等 2 秒后自动打开浏览器
start "" cmd /c "timeout /t 2 /nobreak >nul & start "" http://127.0.0.1:1313/"

echo 本地预览地址：http://127.0.0.1:1313
echo 写文章时保持这个窗口开着，关闭窗口就停止预览。
echo.
".hugo-bin\hugo.exe" server --bind 127.0.0.1 --port 1313 --baseURL http://127.0.0.1:1313/ --disableFastRender
pause
