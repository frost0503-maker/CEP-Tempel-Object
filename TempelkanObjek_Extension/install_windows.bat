@echo off
setlocal
set "DEST=%APPDATA%\Adobe\CEP\extensions\com.tempelkan.objek"
echo Menyalin extension ke: %DEST%
if exist "%DEST%" rmdir /S /Q "%DEST%"
xcopy "%~dp0TempelkanObjek" "%DEST%\" /E /I /Y >nul
for %%v in (9 10 11 12) do reg add "HKCU\Software\Adobe\CSXS.%%v" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul
echo.
echo Selesai. Restart Illustrator lalu buka: Window ^> Extensions ^> Tempelkan Objek
pause
