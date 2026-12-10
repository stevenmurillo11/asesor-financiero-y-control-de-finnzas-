: << 'CMDBLOCK'
@echo off
REM Envoltorio multiplataforma para los scripts de hooks.
REM En Windows, cmd.exe ejecuta esta parte: busca bash (Git for Windows) y le pasa el script.
REM En macOS y Linux, bash ignora este bloque (":" no hace nada) y ejecuta la parte de abajo.
REM Uso: run-hook.cmd <nombre-del-script>

if "%~1"=="" (
    echo run-hook.cmd: falta el nombre del script >&2
    exit /b 1
)

setlocal
set "HOOK_DIR=%~dp0"
set "BASH_EXE="

if exist "C:\Program Files\Git\bin\bash.exe" set "BASH_EXE=C:\Program Files\Git\bin\bash.exe"
if not defined BASH_EXE if exist "C:\Program Files (x86)\Git\bin\bash.exe" set "BASH_EXE=C:\Program Files (x86)\Git\bin\bash.exe"
if not defined BASH_EXE if defined LOCALAPPDATA if exist "%LOCALAPPDATA%\Programs\Git\bin\bash.exe" set "BASH_EXE=%LOCALAPPDATA%\Programs\Git\bin\bash.exe"

REM Sin bash, salir en silencio: el plugin sigue funcionando, solo sin el aviso de inicio de sesion.
if not defined BASH_EXE exit /b 0

"%BASH_EXE%" "%HOOK_DIR%%~1" %2 %3 %4 %5 %6 %7 %8 %9
exit /b %ERRORLEVEL%
CMDBLOCK

# macOS y Linux: ejecutar el script indicado con bash.
# Se evita depender del PATH (al iniciar sesión puede venir vacío): se usa $BASH,
# que bash siempre define con su propia ruta.
case "$0" in
  */*|*\\*) SCRIPT_DIR="${0%[/\\]*}" ;;
  *) SCRIPT_DIR="." ;;
esac
SCRIPT_NAME="$1"
shift

if [ -n "${BASH:-}" ]; then
  shell="$BASH"
elif command -v bash >/dev/null 2>&1; then
  shell="bash"
else
  exit 0
fi

exec "$shell" "${SCRIPT_DIR}/${SCRIPT_NAME}" "$@"
