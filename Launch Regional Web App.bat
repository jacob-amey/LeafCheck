@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || goto :wrong_folder
if not exist "server.py" goto :wrong_folder
if not exist "requirements-lock.txt" goto :wrong_folder
if defined LEAFCHECK_PYTHON goto :custom_runtime

rem Require a positive signal from Python itself. The Windows launcher can
rem return success without starting a runtime when the requested version is missing.
set "LEAFCHECK_PROBE=import sys, sysconfig; sys.exit(77 if sys.implementation.name == 'cpython' and sys.version_info.releaselevel == 'final' and (3, 12) <= sys.version_info[:2] <= (3, 15) and sys.version_info[:3] != (3, 14, 1) and sysconfig.get_platform() == 'win-amd64' and not sysconfig.get_config_var('Py_GIL_DISABLED') else 1)"
set "LEAFCHECK_VENV=%~dp0.venv"
set "LEAFCHECK_RUNTIME=%LEAFCHECK_VENV%\Scripts\python.exe"
if not exist "%LEAFCHECK_RUNTIME%" goto :find_python
"%LEAFCHECK_RUNTIME%" -I -c "%LEAFCHECK_PROBE%" >nul 2>&1
if "%errorlevel%"=="77" goto :check_dependencies

rem Keep an existing environment for a different Python installation intact.
set "LEAFCHECK_VENV=%LEAFCHECK_VENV%\windows-x64"
set "LEAFCHECK_RUNTIME=%LEAFCHECK_VENV%\Scripts\python.exe"
if not exist "%LEAFCHECK_RUNTIME%" goto :find_python
"%LEAFCHECK_RUNTIME%" -I -c "%LEAFCHECK_PROBE%" >nul 2>&1
if "%errorlevel%"=="77" goto :check_dependencies
goto :setup_failed

:find_python
set "PYTHON_MANAGER_AUTOMATIC_INSTALL=false"
for %%V in (3.15 3.14 3.13 3.12) do (
    call :create_environment py.exe -%%V-64
    if errorlevel 2 goto :setup_failed
    if not errorlevel 1 goto :check_dependencies
)
call :create_environment python.exe
if errorlevel 2 goto :setup_failed
if not errorlevel 1 goto :check_dependencies

where.exe /q pymanager.exe
if errorlevel 1 goto :missing_python
echo No compatible Python found. Installing Python 3.14 for the current user...
pymanager.exe install 3.14-64
if errorlevel 1 goto :setup_failed
call :create_environment pymanager.exe exec -V:3.14-64
if errorlevel 1 goto :missing_python

:check_dependencies
set "LEAFCHECK_INSTALLED_LOCK=%LEAFCHECK_VENV%\leafcheck-requirements-lock.txt"
fc.exe /b "%LEAFCHECK_INSTALLED_LOCK%" "requirements-lock.txt" >nul 2>&1
if not errorlevel 1 (
    "%LEAFCHECK_RUNTIME%" -I -c "import torch, PIL" >nul 2>&1
    if not errorlevel 1 goto :launch
)
echo Installing LeafCheck dependencies. The first run may take a few minutes.
"%LEAFCHECK_RUNTIME%" -I -m pip --disable-pip-version-check install -r "requirements-lock.txt"
if errorlevel 1 goto :setup_failed
"%LEAFCHECK_RUNTIME%" -I -c "import torch, PIL"
if errorlevel 1 goto :setup_failed
copy /y "requirements-lock.txt" "%LEAFCHECK_INSTALLED_LOCK%" >nul
if errorlevel 1 goto :setup_failed
goto :launch

:custom_runtime
set "LEAFCHECK_RUNTIME=%LEAFCHECK_PYTHON%"
"%LEAFCHECK_RUNTIME%" -B -c "import torch, PIL"
if not errorlevel 1 goto :launch
echo The configured LEAFCHECK_PYTHON could not load the app dependencies.
goto :finish_error

:launch
if "%LEAFCHECK_OPEN_BROWSER%"=="0" (
    "%LEAFCHECK_RUNTIME%" -B "%~dp0server.py" %*
) else (
    "%LEAFCHECK_RUNTIME%" -B "%~dp0server.py" --open-browser %*
)
set "LEAFCHECK_EXIT=%errorlevel%"
if not "%LEAFCHECK_EXIT%"=="0" pause
exit /b %LEAFCHECK_EXIT%

:wrong_folder
echo Extract LeafCheck and put this launcher beside server.py and requirements-lock.txt.
goto :finish_error

:missing_python
echo LeafCheck supports 64-bit x86 Python 3.12 through 3.15, except 3.14.1.
echo Install Python 3.14 using the Windows installer ^(64-bit^) and select Add python.exe to PATH.
echo Then double-click this launcher again.
start "" "https://www.python.org/downloads/release/python-31410/#files"
goto :finish_error

:setup_failed
echo LeafCheck setup stopped. Check the first error above, then double-click to retry.

:finish_error
pause
exit /b 1

:create_environment
%* -I -c "%LEAFCHECK_PROBE%" >nul 2>&1
if not "%errorlevel%"=="77" exit /b 1
echo Creating the LeafCheck Python environment...
%* -I -m venv "%LEAFCHECK_VENV%"
if errorlevel 1 exit /b 2
if not exist "%LEAFCHECK_RUNTIME%" (
    echo Python did not create "%LEAFCHECK_RUNTIME%".
    exit /b 2
)
"%LEAFCHECK_RUNTIME%" -I -c "%LEAFCHECK_PROBE%" >nul 2>&1
if "%errorlevel%"=="77" exit /b 0
echo The new LeafCheck environment could not start.
exit /b 2
