@echo off
setlocal
cd /d "%~dp0..\..\..\.."
call "%~dp0env-results.bat"
node tools/whitebox-demo/node_modules/@playwright/test/cli.js test --config applications/12306/test/team-02/assessment.config.cjs %*
exit /b %errorlevel%
