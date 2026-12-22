@echo off
setlocal DisableDelayedExpansion
rem Runs the three read-only checks published at https://mymaples.com/scripts/
rem Reports are saved in this folder. Add /noadmin to skip the administrator prompt.
rem To use it on another PC, copy this whole folder. Keep it where other users cannot write:
rem the checks run as administrator.
rem In the Portfolio's folder, /refresh copies the published scripts here,
rem after it shows where they come from and you confirm. It runs nothing.

rem Started from a 32-bit program, System32 is the 32-bit folder: Sysnative is the real one.
set "SYS=%SystemRoot%\System32"
if exist "%SystemRoot%\Sysnative\cmd.exe" set "SYS=%SystemRoot%\Sysnative"
set "PS=%SYS%\WindowsPowerShell\v1.0\powershell.exe"
set "HERE=%~dp0"
set "SELF=%~f0"
set "CASES=%~dp0..\src\content\cases"
set "FAILED="
set "MISSING="
set "OUTDATED="
rem Started from PowerShell 7, Windows PowerShell would load the wrong modules and fail to read signatures.
set "PSModulePath="
rem A variable with this name would hide the real exit codes.
set "ERRORLEVEL="

rem The checks cannot save a report in a folder with [ in its path.
if not "%HERE:[=%"=="%HERE%" goto badfolder

if /i "%~1"=="/refresh" goto refresh
for %%S in (hardware-check error-and-apps-report suspicious-process-check) do call :lookup %%S
if defined MISSING goto missing

if /i "%~1"=="/noadmin" goto noadmin
"%SYS%\fltmc.exe" >nul 2>&1
if not errorlevel 1 goto admin
if /i "%~1"=="/elevated" goto noadmin

echo Asking for administrator rights...
echo The checks run in a new window. This one closes by itself afterwards.
rem Starts cmd.exe with one more pair of quotes: started directly, a .bat with a quoted argument is not found.
rem The user name goes along, to notice when another account gives the rights.
rem The exit code of the new window is passed on: 0 all completed, 2 a check failed, 4 completed with outdated scripts.
rem Exit 1 means no rights, or the new window could not find this file, as on a mapped network drive.
"%PS%" -NoProfile -Command "$q=[char]34; $a='/d /c '+$q+$q+$env:SELF+$q+' /elevated '+$q+$env:USERDOMAIN+'\'+$env:USERNAME+$q+$q; try { $p=Start-Process -FilePath ($env:SystemRoot+'\System32\cmd.exe') -ArgumentList $a -Verb RunAs -PassThru -ErrorAction Stop } catch { exit 1 }; try { $null=$p.Handle; $p.WaitForExit(); exit $p.ExitCode } catch { exit 3 }"
if not "%ERRORLEVEL%"=="1" exit /b %ERRORLEVEL%
echo Could not run with administrator rights.

:noadmin
echo Running without administrator rights: some details will be missing.

:admin
if /i not "%~1"=="/elevated" goto checks
if /i "%~2"=="%USERDOMAIN%\%USERNAME%" goto checks
echo WARNING: running as another account, "%USERDOMAIN%\%USERNAME%".
echo Startup entries and apps that belong only to "%~2" are not in the reports.
echo The reports may list those of the account above instead.
echo To include them, also run this as "%~2" with /noadmin.

:checks
echo.
call :check 1 hardware-check
call :check 2 error-and-apps-report
call :check 3 suspicious-process-check
echo.
if defined FAILED goto failed
if defined OUTDATED goto outdated
echo All 3 checks completed.
echo Reports: "%HERE%"
pause
exit /b 0

:failed
echo Not every check completed. FAILED:%FAILED%
echo Reports from the others: "%HERE%"
if defined OUTDATED echo OUTDATED:%OUTDATED%. To update: run-all-checks.bat /refresh
pause
exit /b 2

:outdated
echo The checks ran, but not with the published versions. OUTDATED:%OUTDATED%
echo Run this, then check again: run-all-checks.bat /refresh
echo Reports: "%HERE%"
pause
exit /b 4

:lookup
if not exist "%HERE%%~1.ps1" set "MISSING=%MISSING% %~1"
exit /b 0

:missing
echo Nothing was checked. MISSING:%MISSING%
if exist "%CASES%\hardware-check\hardware-check.ps1" echo Run this first: run-all-checks.bat /refresh
if not exist "%CASES%\hardware-check\hardware-check.ps1" echo Copy the whole folder again, with all three .ps1 files.
pause
exit /b 2

:badfolder
echo Cannot save reports here: the folder path contains [ or ].
echo Move this folder somewhere without [ ] in its path, then try again.
echo Folder: "%HERE%"
pause
exit /b 2

:refresh
rem Show the path without the ..\ in it. A link to another folder is not followed.
for %%I in ("%CASES%") do set "CASES=%%~fI"
for %%S in (hardware-check error-and-apps-report suspicious-process-check) do call :findsource %%S
if defined FAILED goto nosource
echo This replaces the three scripts in "%HERE%"
echo with copies of:
for %%S in (hardware-check error-and-apps-report suspicious-process-check) do echo   "%CASES%\%%S\%%S.ps1"
echo The checks run them as administrator: continue only if you trust that folder.
rem Only Y gives 1. No answer at all gives 255.
"%SYS%\choice.exe" /c YN /n /m "Copy them? [Y/N] "
if not "%ERRORLEVEL%"=="1" goto cancelled
for %%S in (hardware-check error-and-apps-report suspicious-process-check) do call :copyone %%S
if defined FAILED exit /b 2
echo The three scripts are now the published versions.
exit /b 0

:findsource
if exist "%CASES%\%~1\%~1.ps1" exit /b 0
echo FAILED: not found: "%CASES%\%~1\%~1.ps1"
set "FAILED=1"
exit /b 1

:nosource
echo Nothing was copied. /refresh works only in the Portfolio's folder.
exit /b 2

:cancelled
echo Nothing was copied.
exit /b 1

:copyone
copy /y "%CASES%\%~1\%~1.ps1" "%HERE%%~1.ps1" >nul
if not errorlevel 1 exit /b 0
echo FAILED: could not copy %~1.ps1
set "FAILED=1"
exit /b 1

:check
echo [%~1/3] %~2...
rem Never run or copy code from outside this folder here: this part runs as administrator.
if not exist "%CASES%\%~2\%~2.ps1" goto run
"%SYS%\fc.exe" /b "%CASES%\%~2\%~2.ps1" "%HERE%%~2.ps1" >nul 2>&1
if errorlevel 1 set "OUTDATED=%OUTDATED% %~2"
:run
if not exist "%HERE%%~2.ps1" goto checkfailed
set "SCRIPT=%HERE%%~2.ps1"
set "REPORT=*_0%~1_*.txt"
rem Completed means a new report was saved without an error. A crash gives a negative number, so compare with 0.
"%PS%" -NoProfile -ExecutionPolicy Bypass -Command "function Get-Reports { [IO.Directory]::GetFiles($env:HERE, $env:REPORT) | ForEach-Object { $_ + [IO.File]::GetLastWriteTimeUtc($_).Ticks } }; $old = @(Get-Reports); & $env:SCRIPT; $new = @(Get-Reports | Where-Object { $old -notcontains $_ }); if ($new.Count -eq 0 -or ($Error | Where-Object { $_.FullyQualifiedErrorId -like '*OutFileCommand' })) { exit 1 }; exit 0"
if not "%ERRORLEVEL%"=="0" goto checkfailed
exit /b 0
:checkfailed
echo FAILED: %~2
set "FAILED=%FAILED% %~2"
exit /b 1
