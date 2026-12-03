@echo off
if exist "activate-local.bat" (
    call activate-local.bat
    exit /b 0
)
if not defined WHITEBOX_PYTHON (
    if exist ".venv\Scripts\python.exe" (
        set "WHITEBOX_PYTHON=%CD%\.venv\Scripts\python.exe"
    ) else (
        set "WHITEBOX_PYTHON=python"
    )
)
if not defined PLAYWRIGHT_BROWSERS_PATH if exist ".local-runtime\browsers" set "PLAYWRIGHT_BROWSERS_PATH=%CD%\.local-runtime\browsers"
