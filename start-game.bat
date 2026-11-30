@echo off
chcp 65001 >nul
title 奇异博士 · 悬戒任意门 本地启动器
echo ===================================================
echo   奇异博士 · 悬戒任意门 3D 小游戏 (本地服务器)
echo   正在启动 http://localhost:8765/index.html ...
echo   (保持此窗口开启以正常使用摄像头手势，关闭即退出)
echo ===================================================

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Port 8765
pause
