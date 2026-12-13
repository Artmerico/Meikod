@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo    Instalando o Meikam
echo ============================================
where py >nul 2>nul && (set PY=py) || (set PY=python)
%PY% --version >nul 2>nul
if errorlevel 1 (
  echo [ERRO] Python nao encontrado. Instale o Python 3.11 em python.org
  echo        e marque "Add Python to PATH".
  pause
  exit /b 1
)
echo [1/2] Instalando as bibliotecas...
%PY% -m pip install --upgrade pip
%PY% -m pip install flask opencv-python numpy pyvirtualcam keyboard comtypes sounddevice av
echo.
echo [2/2] Registrando a camera virtual (clique SIM no aviso do Windows)...
call "%~dp0REGISTRAR_CAMERA.bat"
echo.
echo PRONTO! Agora use o INICIAR.bat
pause
