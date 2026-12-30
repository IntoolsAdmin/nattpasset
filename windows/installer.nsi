; Installerar för den inloggade användaren, utan administratörsrättigheter
Unicode true
SetCompressor /SOLID /FINAL lzma
SetCompressorDictSize 64
!include MUI2.nsh
!include FileFunc.nsh
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Nattpasset"
Name "Nattpasset"
OutFile "${OUT}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Nattpasset"
BrandingText " "
!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "sida.bmp"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Nattpasset.exe"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Swedish"
VIProductVersion "${VER}.0"
VIAddVersionKey /LANG=${LANG_SWEDISH} "ProductName" "Nattpasset"
VIAddVersionKey /LANG=${LANG_SWEDISH} "FileDescription" "Installerar Nattpasset"
VIAddVersionKey /LANG=${LANG_SWEDISH} "FileVersion" "${VER}"
VIAddVersionKey /LANG=${LANG_SWEDISH} "LegalCopyright" "Nattpasset"

; Programfilen går inte att ta bort medan spelet körs
!macro CloseGame un
Function ${un}CloseGame
  again:
  IfFileExists "$INSTDIR\Nattpasset.exe" 0 done
  ClearErrors
  Delete "$INSTDIR\Nattpasset.exe"
  IfErrors 0 done
  MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Nattpasset är igång. Stäng spelet och försök igen." /SD IDCANCEL IDRETRY again
  Abort
  done:
FunctionEnd
!macroend
!insertmacro CloseGame ""
!insertmacro CloseGame "un."

Section
  Call CloseGame
  RMDir /r "$INSTDIR\resources"
  SetOutPath "$INSTDIR"
  File /r "${SRC}\*.*"
  WriteUninstaller "$INSTDIR\Avinstallera.exe"
  CreateShortcut "$SMPROGRAMS\Nattpasset.lnk" "$INSTDIR\Nattpasset.exe"
  CreateShortcut "$DESKTOP\Nattpasset.lnk" "$INSTDIR\Nattpasset.exe"
  WriteRegStr HKCU "${KEY}" "DisplayName" "Nattpasset"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VER}"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\Nattpasset.exe"
  WriteRegStr HKCU "${KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Avinstallera.exe"'
  WriteRegStr HKCU "${KEY}" "QuietUninstallString" '"$INSTDIR\Avinstallera.exe" /S'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKCU "${KEY}" "EstimatedSize" $0
SectionEnd

Section Uninstall
  Call un.CloseGame
  Delete "$SMPROGRAMS\Nattpasset.lnk"
  Delete "$DESKTOP\Nattpasset.lnk"
  RMDir /r "$INSTDIR"
  RMDir /r "$APPDATA\Nattpasset" ; sparade inställningar
  DeleteRegKey HKCU "${KEY}"
SectionEnd
