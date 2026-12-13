@REM Licensed to the Apache Software Foundation (ASF) under one
@echo off
setlocal
set "WRAPPER_DIR=%~dp0"
set "JAVA_EXE=%JAVA_HOME%\bin\java.exe"
if not exist "%JAVA_EXE%" set "JAVA_EXE=java"
set "MAVEN_HOME_DIR=%USERPROFILE%\.m2\wrapper\dists\apache-maven-3.9.9"
if not exist "%MAVEN_HOME_DIR%\bin\mvn.cmd" (
  echo Downloading Apache Maven 3.9.9...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference='SilentlyContinue'; New-Item -ItemType Directory -Force -Path '%USERPROFILE%\.m2\wrapper\dists' | Out-Null; $zip='%TEMP%\apache-maven-3.9.9-bin.zip'; Invoke-WebRequest -Uri 'https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.9/apache-maven-3.9.9-bin.zip' -OutFile $zip; Expand-Archive -Path $zip -DestinationPath '%USERPROFILE%\.m2\wrapper\dists' -Force; Remove-Item $zip -Force"
)
call "%MAVEN_HOME_DIR%\bin\mvn.cmd" %*
exit /b %ERRORLEVEL%
