@echo off
rem Gera o Meikam.exe neste PC (o GitHub ja faz isso sozinho; use so se precisar).
cd /d "%~dp0"
where py >nul 2>nul && (set PY=py) || (set PY=python)
%PY% -m pip install -r requirements.txt pyinstaller
%PY% -m PyInstaller --noconfirm --onedir --name Meikam --uac-admin --console --icon web\meikam.ico ^
  --add-data "web;web" --add-data "models;models" --add-data "unitycapture;unitycapture" ^
  --collect-all pyvirtualcam --exclude-module pkg_resources --exclude-module setuptools --exclude-module mediapipe --exclude-module tkinter ^
  meikam.py
copy /y LEIA.txt dist\Meikam\ >nul
echo Pronto: dist\Meikam\Meikam.exe
pause
