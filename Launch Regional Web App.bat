@echo off
setlocal
cd /d "%~dp0"
set "LEAFCHECK_RUNTIME=%~dp0.venv\Scripts\python.exe"
if defined LEAFCHECK_PYTHON set "LEAFCHECK_RUNTIME=%LEAFCHECK_PYTHON%"
if not exist "%LEAFCHECK_RUNTIME%" goto setup
"%LEAFCHECK_RUNTIME%" -B -c "import torch, PIL" >nul 2>&1
if errorlevel 1 goto setup
if "%LEAFCHECK_OPEN_BROWSER%"=="0" (
  "%LEAFCHECK_RUNTIME%" -B "%~dp0server.py" %*
) else (
  "%LEAFCHECK_RUNTIME%" -B "%~dp0server.py" --open-browser %*
)
set "LEAFCHECK_RESULT=%errorlevel%"
if not "%LEAFCHECK_RESULT%"=="0" pause
exit /b %LEAFCHECK_RESULT%

:setup
echo LeafCheck needs its own Python environment.
echo Open Terminal in this folder and run:
echo   py -3.14 -m venv .venv
echo   .\.venv\Scripts\python.exe -m pip install -r requirements-lock.txt
echo Then open this launcher again. See Windows first-time setup in README.md.
pause
exit /b 1
