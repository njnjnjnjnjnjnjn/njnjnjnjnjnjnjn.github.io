@echo off
setlocal
cd /d "%~dp0"
set "HUGO_CACHEDIR=%~dp0.cache\hugo"
title Blog preview

rem Wait until the local server is actually listening, then open the browser
start "" /b powershell.exe -NoProfile -WindowStyle Hidden -Command "$u='http://127.0.0.1:1313/'; for ($i=0; $i -lt 60; $i++) { try { $c = New-Object Net.Sockets.TcpClient('127.0.0.1', 1313); $c.Close(); Start-Process $u; break } catch { Start-Sleep -Milliseconds 500 } }"

echo Preview: http://127.0.0.1:1313
echo Keep this window open while writing. Close it to stop the preview.
echo.
".hugo-bin\hugo.exe" server --bind 127.0.0.1 --port 1313 --baseURL http://127.0.0.1:1313/ --disableFastRender
pause
