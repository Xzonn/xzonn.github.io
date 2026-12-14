@echo off

echo ==========================================
echo Ｂ○网盘“智能播放器”屏蔽脚本
echo ==========================================
echo.
echo 此脚本将清除当前用户和系统中Ｂ○网盘“智能播放器”的全部文件关联
echo 请以管理员身份运行此脚本
echo.
pause

echo.
echo [1/3] 设置 BaiduNetdiskPlayer.open 的 NoOpenWith
reg add "HKEY_CURRENT_USER\Software\Classes\Applications\BaiduNetdiskPlayer.open" /v NoOpenWith /t REG_SZ /d "" /f >nul || goto failed

echo [2/3] 设置 BaiduNetdiskPlayerAssociations 的 NoOpenWith
reg add "HKEY_CURRENT_USER\Software\Classes\BaiduNetdiskPlayerAssociations" /v NoOpenWith /t REG_SZ /d "" /f >nul || goto failed

echo [3/3] 删除各文件扩展名下“智能播放器”的 OpenWithList 子项
for /f "delims=" %%i in ('reg query "HKEY_CURRENT_USER\Software\Classes" /s /f "BaiduNetdiskPlayer.open" /k /e ^| findstr /i /l /e /c:"\OpenWithList\BaiduNetdiskPlayer.open"') do (
    reg delete "%%i" /f >nul || goto failed
)

echo.
echo ==========================================
echo 设置完成！
echo ==========================================
echo.
echo 请重新启动 Windows 资源管理器以使更改生效。
echo.
echo 按任意键退出...
pause >nul
exit /b 0

:failed
echo.
echo 修改注册表失败，按任意键退出...
pause >nul
exit /b 1
