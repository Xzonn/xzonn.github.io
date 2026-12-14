@echo off

echo ==========================================
echo Ｑ○网盘文件关联屏蔽脚本
echo ==========================================
echo.
echo 此脚本将清除当前用户和系统中Ｑ○网盘的全部文件关联
echo 请以管理员身份运行此脚本
echo.
pause

echo.
for %%r in (HKEY_LOCAL_MACHINE HKEY_CURRENT_USER) do (
    echo 正在清理 %%r 中的Ｑ○网盘文件关联...
    for %%i in (Applications\quark.exe QuarkHTM QuarkEBK QuarkMD QuarkOFD Quark.Archive Quark.torrent) do (
        reg query "%%r\Software\Classes\%%i" >nul 2>&1 && (
            reg add "%%r\Software\Classes\%%i" /v NoOpenWith /t REG_SZ /d "" /f >nul || goto failed
        )
    )
    for /f "delims=" %%i in ('reg query "%%r\Software\Classes" /k /f "QuarkHTM.*" ^| findstr /i /b /l /c:"%%r\Software\Classes\QuarkHTM."') do (
        reg add "%%i" /v NoOpenWith /t REG_SZ /d "" /f >nul || goto failed
    )
    reg query "%%r\Software\Clients\StartMenuInternet\Quark\Capabilities\FileAssociations" >nul 2>&1 && (
        reg delete "%%r\Software\Clients\StartMenuInternet\Quark\Capabilities\FileAssociations" /f >nul || goto failed
    )
    for /f "delims=" %%i in ('reg query "%%r\Software\Classes" /s /v "Quark*" ^| findstr /i /l /e /c:"\OpenWithProgids"') do (
        for /f "tokens=1" %%j in ('reg query "%%i" /v "Quark*" ^| findstr /i /r /c:"^ *Quark"') do (
            reg delete "%%i" /v "%%j" /f >nul || goto failed
        )
    )
    for /f "delims=" %%i in ('reg query "%%r\Software\Classes" /s /k /f "quark.exe" /e ^| findstr /i /l /e /c:"\OpenWithList\quark.exe"') do (
        reg delete "%%i" /f >nul || goto failed
    )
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
