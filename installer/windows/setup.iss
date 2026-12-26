; Build with build.cjs --compile <payload>; no global Node/PostgreSQL installation.
#ifndef PayloadDir
  #error PayloadDir must name a complete verified production payload
#endif
#ifndef ProgramBytes
  #error ProgramBytes must include actual payload and staging requirements
#endif
#ifndef VCRedistFile
  #error VCRedistFile must name the verified Microsoft VC++ x64 Redistributable
#endif
#ifndef AppVersionValue
  #error AppVersionValue must identify the verified release
#endif
[Setup]
AppId=AccountExpress.SinglePC
AppName=AccountExpress
AppVersion={#AppVersionValue}
DefaultDirName={localappdata}\Programs\AccountExpress
DefaultGroupName=AccountExpress
DisableProgramGroupPage=yes
DisableDirPage=no
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=.checks\output
OutputBaseFilename=AccountExpress-Setup
Compression=lzma2/fast
SolidCompression=yes
WizardStyle=modern
CreateUninstallRegKey=yes
Uninstallable=yes
AllowNoIcons=yes
CloseApplications=no
RestartApplications=no
SetupLogging=yes
SetupMutex=AccountExpress.SinglePC.Setup

[Languages]
Name: "es"; MessagesFile: "compiler:Languages\Spanish.isl"
Name: "en"; MessagesFile: "compiler:Default.isl"

[CustomMessages]
es.DataTitle=Carpeta de datos
es.DataDescription=Elegí dónde guardar tus datos contables.
es.DataPrompt=Los datos se conservan al desinstalar y deben estar fuera de la carpeta del programa.
es.InvalidDestination=No se puede instalar en esas carpetas. Revisá que estén vacías, separadas, sean locales y tengan espacio y permisos de escritura.
es.ConfigureFailed=No se pudo configurar la instalación. Los datos existentes no se sobrescribieron.
es.VCRuntimeNeeded=Falta Microsoft Visual C++ Runtime x64. Se abrirá el instalador oficial de Microsoft; completalo para continuar.
es.VCRuntimeFailed=No se pudo instalar o verificar Microsoft Visual C++ Runtime x64. No se instalaron los archivos de AccountExpress.
es.VCRuntimeRestart=Microsoft Visual C++ requiere reiniciar Windows. Reiniciá y volvé a ejecutar AccountExpress Setup.
en.VCRuntimeNeeded=Microsoft Visual C++ Runtime x64 is required. Its official installer will open; complete it to continue.
en.VCRuntimeFailed=Microsoft Visual C++ Runtime x64 could not be installed or verified. AccountExpress program files were not installed.
en.VCRuntimeRestart=Microsoft Visual C++ requires a Windows restart. Restart Windows and run AccountExpress Setup again.
es.StartApp=Iniciar AccountExpress
es.StopFirst=Cerrá AccountExpress antes de desinstalar. No se pudo detener la instancia propia de forma segura.
en.DataTitle=Data directory
en.DataDescription=Choose where to store your accounting data.
en.DataPrompt=Data is retained on uninstall and must be separate from the program directory.
en.InvalidDestination=Cannot install in these directories. They must be empty, separate, local, writable and have sufficient free space.
en.ConfigureFailed=Installation configuration failed. Existing data was not overwritten.
en.StartApp=Start AccountExpress
en.StopFirst=Close AccountExpress before uninstalling. The owned runtime could not be stopped safely.

es.MailTitle=Autorizacion de correo
es.MailDescription=Ingresa el codigo individual recibido de AccountExpress.
es.MailPrompt=Codigo de autorizacion:
es.MailInvalid=El codigo de autorizacion es incorrecto o vencido.
en.MailTitle=Mail authorization
en.MailDescription=Enter the individual authorization code you received from AccountExpress.
en.MailPrompt=Authorization code:
en.MailInvalid=The authorization code is invalid or expired.

es.AlreadyInstalled=Esta misma version de Account Express ya esta instalada. No es necesario reinstalarla. No se modifico ningun archivo ni dato.
en.AlreadyInstalled=This version of Account Express is already installed. No reinstallation is necessary. No files or data were changed.
es.UpgradeFailed=La actualizacion no pudo verificarse. Se conserva la base original. Revise el registro de instalacion.
en.UpgradeFailed=The update could not be verified. The original database is preserved. Review the setup log.
es.UpgradeDetected=Se detecto una version anterior de Account Express. Se verificara y actualizara una copia de la base antes de sustituirla.
en.UpgradeDetected=An earlier Account Express version was detected. A verified database copy will be updated before switching.
es.RecoveredUpdate=Se recupero la actualizacion anterior. Vuelva a abrir el instalador para actualizar.
en.RecoveredUpdate=The interrupted update was recovered. Open setup again to update.
es.AmbiguousInstallation=No se pudo identificar una instalacion compatible. No se sobrescribiran datos existentes.
en.AmbiguousInstallation=No compatible installation could be identified. Existing data will not be overwritten.

[Files]
Source: "{#VCRedistFile}"; DestName: "vc_redist.x64.exe"; Flags: dontcopy
Source: "{#PayloadDir}\*"; DestDir: "{app}"; Flags: recursesubdirs createallsubdirs ignoreversion
Source: "{#PayloadDir}\relay-code.cjs"; Flags: dontcopy
Source: "{#PayloadDir}\runtime\node\node.exe"; Flags: dontcopy
Source: "{#PayloadDir}\preflight.cjs"; Flags: dontcopy
Source: "{#PayloadDir}\runtime.cjs"; Flags: dontcopy
Source: "{#PayloadDir}\upgrade.cjs"; Flags: dontcopy
Source: "{#PayloadDir}\payload.json"; Flags: dontcopy

[Icons]
Name: "{group}\AccountExpress"; Filename: "{app}\start.cmd"; WorkingDir: "{app}"
Name: "{group}\Detener AccountExpress"; Filename: "{app}\stop.cmd"; WorkingDir: "{app}"
Name: "{group}\Desinstalar AccountExpress"; Filename: "{uninstallexe}"

[Run]
Filename: "{app}\start.cmd"; Description: "{cm:StartApp}"; Flags: postinstall shellexec nowait skipifsilent; Check: FreshInstall

[UninstallDelete]
; Only the installation pointer is generated in app; never recursively remove {app} or data.
Type: files; Name: "{app}\.accountexpress-install.json"

[Code]
var
  DataPage: TInputDirWizardPage;
  MailPage: TInputQueryWizardPage;
  RelayTemp: String;
  PreflightExtracted: Boolean;
  InstallMode, RegisteredDir, UpgradeApp: String;
  UpgradePrepared: Boolean;

procedure ExtractHelpers();
begin
  if not PreflightExtracted then begin
    ExtractTemporaryFile('node.exe');
    ExtractTemporaryFile('preflight.cjs');
    ExtractTemporaryFile('relay-code.cjs');
    ExtractTemporaryFile('runtime.cjs');
    ExtractTemporaryFile('upgrade.cjs');
    ExtractTemporaryFile('payload.json');
    PreflightExtracted := True;
  end;
end;

function UpgradeCommand(const Command, ProgramDir: String; const WithOptions, DiscoverData: Boolean): Boolean;
var
  Args: String;
  ExitCode: Integer;
begin
  ExtractHelpers();
  Args := '"' + ExpandConstant('{tmp}\upgrade.cjs') + '" ' + Command + ' --program-dir "' + RemoveBackslashUnlessRoot(ProgramDir) + '"';
  if WithOptions then begin
    Args := Args + ' --candidate "' + ExpandConstant('{tmp}\payload.json') + '" --program-bytes {#ProgramBytes} --data-bytes 536870912';
    if RegisteredDir <> '' then Args := Args + ' --registered-dir "' + RegisteredDir + '"';
    if not DiscoverData then Args := Args + ' --data-dir "' + RemoveBackslashUnlessRoot(DataPage.Values[0]) + '"';
    if Command = '--detect' then Args := Args + ' --result-file "' + ExpandConstant('{tmp}\install-mode.txt') + '"';
  end;
  Result := Exec(ExpandConstant('{tmp}\node.exe'), Args, ExpandConstant('{tmp}'), SW_HIDE, ewWaitUntilTerminated, ExitCode);
  Result := Result and (ExitCode = 0);
end;

function DetectMode(const DiscoverData: Boolean): Boolean;
var
  Lines: TArrayOfString;
begin
  DeleteFile(ExpandConstant('{tmp}\install-mode.txt'));
  Result := UpgradeCommand('--detect', WizardDirValue(), True, DiscoverData);
  if Result then Result := LoadStringsFromFile(ExpandConstant('{tmp}\install-mode.txt'), Lines);
  if Result then Result := GetArrayLength(Lines) >= 3;
  if not Result then begin InstallMode := 'blocked'; Exit; end;
  InstallMode := Lines[0];
  if InstallMode <> 'fresh' then begin
    UpgradeApp := Lines[1];
    if Lines[2] <> '' then DataPage.Values[0] := Lines[2];
  end;
end;

procedure InitializeWizard();
begin
  DataPage := CreateInputDirPage(wpSelectDir, CustomMessage('DataTitle'), CustomMessage('DataDescription'), CustomMessage('DataPrompt'), False, '');
  DataPage.Add('');
  DataPage.Values[0] := ExpandConstant('{param:DATADIR|{localappdata}\AccountExpress-data}');
  MailPage := CreateInputQueryPage(DataPage.ID, CustomMessage('MailTitle'), CustomMessage('MailDescription'), '');
  MailPage.Add(CustomMessage('MailPrompt'), True);
  RelayTemp := ExpandConstant('{tmp}\mail-authorization.txt');
  InstallMode := 'fresh';
  RegQueryStringValue(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Uninstall\AccountExpress.SinglePC_is1', 'InstallLocation', RegisteredDir);
  RegisteredDir := RemoveBackslashUnlessRoot(RegisteredDir);
  if (RegisteredDir <> '') and (ExpandConstant('{param:DIR|}') = '') then WizardForm.DirEdit.Text := RegisteredDir;
  if (RegisteredDir <> '') or FileExists(WizardDirValue() + '\.accountexpress-install.json') or FileExists(WizardDirValue() + '.aeng-upgrade.json') then begin
    DetectMode(True);
    if not WizardSilent() then begin
      if InstallMode = 'same' then MsgBox(CustomMessage('AlreadyInstalled'), mbInformation, MB_OK);
      if InstallMode = 'upgrade' then MsgBox(CustomMessage('UpgradeDetected'), mbInformation, MB_OK);
    end;
  end;
end;

function FreshInstall(): Boolean;
begin
  Result := InstallMode = 'fresh';
end;

function ShouldSkipPage(PageID: Integer): Boolean;
begin
  Result := (InstallMode <> 'fresh') and ((PageID = DataPage.ID) or (PageID = MailPage.ID));
end;

function ValidateDestinations(): Boolean;
begin
  if (RegisteredDir <> '') or FileExists(WizardDirValue() + '\.accountexpress-install.json') or FileExists(WizardDirValue() + '.aeng-upgrade.json') then
    Result := DetectMode(True)
  else Result := DetectMode(False);
end;

function ValidateRelayFile(const FileName: String): Boolean;
var
  ExitCode: Integer;
begin
  Result := Exec(ExpandConstant('{tmp}\node.exe'), '"' + ExpandConstant('{tmp}\relay-code.cjs') + '" "' + FileName + '"', ExpandConstant('{tmp}'), SW_HIDE, ewWaitUntilTerminated, ExitCode);
  Result := Result and (ExitCode = 0);
end;

function ValidateMail(): Boolean;
var
  CodeFile: String;
begin
  Result := False;
  DeleteFile(RelayTemp);
  if WizardSilent() then begin
    { Explicit local file only: same validator and a temporary snapshot, never a token on the command line. }
    CodeFile := ExpandConstant('{param:MAILCODEFILE|}');
    if Length(CodeFile) < 3 then Exit;
    if (CodeFile[2] <> ':') or (CodeFile[3] <> '\') or (Pos('"', CodeFile) <> 0) then Exit;
    if not ValidateRelayFile(CodeFile) then Exit;
    if not CopyFile(CodeFile, RelayTemp, True) then Exit;
    Result := ValidateRelayFile(RelayTemp);
    if not Result then DeleteFile(RelayTemp);
    Exit;
  end;
  if Length(MailPage.Values[0]) > 5500 then Exit;
  if not SaveStringToFile(RelayTemp, MailPage.Values[0], False) then Exit;
  Result := ValidateRelayFile(RelayTemp);
  DeleteFile(RelayTemp);
end;

function NextButtonClick(CurPageID: Integer): Boolean;
begin
  Result := True;
  { Silent validation is centralized in PrepareToInstall, without interactive prompts. }
  if WizardSilent() then Exit;
  if CurPageID = wpSelectDir then begin
    if (RegisteredDir <> '') or FileExists(WizardDirValue() + '\.accountexpress-install.json') or FileExists(WizardDirValue() + '.aeng-upgrade.json') then begin
      Result := DetectMode(True);
      if not Result then MsgBox(CustomMessage('AmbiguousInstallation'), mbError, MB_OK);
    end else InstallMode := 'fresh';
  end;
  if CurPageID = DataPage.ID then begin
    Result := ValidateDestinations();
    if not Result then MsgBox(CustomMessage('InvalidDestination'), mbError, MB_OK);
  end;
  if CurPageID = MailPage.ID then begin
    Result := ValidateMail();
    if not Result then MsgBox(CustomMessage('MailInvalid'), mbError, MB_OK);
  end;
end;

function VCRuntimePresent(): Boolean;
var
  Runtime, CppRuntime: Int64;
  Required: Int64;
begin
  Required := PackVersionComponents(14, 52, 37025, 0);
  Result := GetPackedVersion(ExpandConstant('{sys}\vcruntime140.dll'), Runtime) and
            GetPackedVersion(ExpandConstant('{sys}\msvcp140.dll'), CppRuntime);
  if Result then
    Result := (ComparePackedVersion(Runtime, Required) >= 0) and
              (ComparePackedVersion(CppRuntime, Required) >= 0);
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  ExitCode: Integer;
begin
  Result := '';
  if not ValidateDestinations() then begin
    Result := CustomMessage('InvalidDestination');
    Exit;
  end;
  if InstallMode = 'same' then begin Result := CustomMessage('AlreadyInstalled'); Exit; end;
  if InstallMode = 'recover' then begin
    if UpgradeCommand('--recover', UpgradeApp, False, False) then Result := CustomMessage('RecoveredUpdate')
    else Result := CustomMessage('UpgradeFailed');
    Exit;
  end;
  if InstallMode = 'fresh' then begin
    if not ValidateMail() then begin
      Result := CustomMessage('MailInvalid');
      Exit;
    end;
  end;
  if VCRuntimePresent() then begin
    if InstallMode = 'upgrade' then begin
      UpgradePrepared := UpgradeCommand('--prepare', UpgradeApp, True, False);
      if not UpgradePrepared then Result := CustomMessage('UpgradeFailed');
    end;
    Exit;
  end;
  Result := CustomMessage('VCRuntimeFailed');
  if WizardSilent() then Exit;
  if MsgBox(CustomMessage('VCRuntimeNeeded'), mbInformation, MB_OKCANCEL) <> IDOK then Exit;
  ExtractTemporaryFile('vc_redist.x64.exe');
  if not ShellExec('runas', ExpandConstant('{tmp}\vc_redist.x64.exe'), '/install /norestart',
                   ExpandConstant('{tmp}'), SW_SHOW, ewWaitUntilTerminated, ExitCode) then Exit;
  Log('Microsoft VC++ Redistributable exit code: ' + IntToStr(ExitCode));
  if (ExitCode = 3010) or (ExitCode = 1641) then begin
    NeedsRestart := True;
    Result := CustomMessage('VCRuntimeRestart');
    Exit;
  end;
  if (ExitCode = 0) and VCRuntimePresent() then begin
    Result := '';
    if InstallMode = 'upgrade' then begin
      UpgradePrepared := UpgradeCommand('--prepare', UpgradeApp, True, False);
      if not UpgradePrepared then Result := CustomMessage('UpgradeFailed');
    end;
  end;
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  ExitCode: Integer;
begin
  if (CurStep = ssDone) and (InstallMode = 'upgrade') then begin
    if not UpgradeCommand('--commit', UpgradeApp, False, False) then RaiseException(CustomMessage('UpgradeFailed'));
    Exit;
  end;
  if CurStep = ssPostInstall then begin
    if InstallMode = 'upgrade' then begin
      if not UpgradePrepared or not UpgradeCommand('--finish', UpgradeApp, False, False) then RaiseException(CustomMessage('UpgradeFailed'));
      UpgradePrepared := False;
      Exit;
    end;
    { Silent mode uses only the validated snapshot from PrepareToInstall. }
    if not WizardSilent() then begin
      if not SaveStringToFile(RelayTemp, MailPage.Values[0], False) then RaiseException(CustomMessage('ConfigureFailed'));
    end;
    try
      if not ValidateRelayFile(RelayTemp) then RaiseException(CustomMessage('ConfigureFailed'));
      if not Exec(ExpandConstant('{app}\runtime\node\node.exe'), '"' + ExpandConstant('{app}\launcher.cjs') + '" --configure --data-dir "' + RemoveBackslashUnlessRoot(DataPage.Values[0]) + '" --relay-code-file "' + RelayTemp + '"', ExpandConstant('{app}'), SW_HIDE, ewWaitUntilTerminated, ExitCode) then
        RaiseException(CustomMessage('ConfigureFailed'));
      if ExitCode <> 0 then RaiseException(CustomMessage('ConfigureFailed'));
    finally
      DeleteFile(RelayTemp);
      MailPage.Values[0] := '';
    end;
  end;
end;

procedure DeinitializeSetup();
begin
  if (UpgradeApp <> '') and FileExists(UpgradeApp + '.aeng-upgrade.json') then begin
    if not UpgradeCommand('--recover', UpgradeApp, False, False) then Log('Account Express recovery requires attention; original data remains protected');
  end;
  if RelayTemp <> '' then DeleteFile(RelayTemp);
end;

function InitializeUninstall(): Boolean;
var
  ExitCode: Integer;
begin
  Result := Exec(ExpandConstant('{app}\runtime\node\node.exe'), '"' + ExpandConstant('{app}\launcher.cjs') + '" --stop', ExpandConstant('{app}'), SW_HIDE, ewWaitUntilTerminated, ExitCode);
  Result := Result and (ExitCode = 0);
  if not Result then MsgBox(CustomMessage('StopFirst'), mbError, MB_OK);
end;

{ Only remove empty directories from the known application-owned cache.
  Never follow reparse points, delete cache files or recurse into data. }
function PlainDirectory(const Dir: String): Boolean;
var
  Info: TFindRec;
begin
  Result := False;
  if FindFirst(Dir, Info) then begin
    Result := (Info.Attributes and FILE_ATTRIBUTE_DIRECTORY <> 0) and
              (Info.Attributes and $400 = 0);
    FindClose(Info);
  end;
end;

procedure RemoveEmptyCacheDirectories(const Dir: String);
var
  Info: TFindRec;
begin
  if not PlainDirectory(Dir) then Exit;
  if FindFirst(Dir + '\*', Info) then begin
    repeat
      if (Info.Name <> '.') and (Info.Name <> '..') and
         (Info.Attributes and FILE_ATTRIBUTE_DIRECTORY <> 0) and
         (Info.Attributes and $400 = 0) then
        RemoveEmptyCacheDirectories(Dir + '\' + Info.Name);
    until not FindNext(Info);
    FindClose(Info);
  end;
  RemoveDir(Dir);
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var
  AppDir, ModulesDir: String;
begin
  if CurUninstallStep <> usPostUninstall then Exit;
  AppDir := ExpandConstant('{app}');
  ModulesDir := AppDir + '\node_modules';
  if PlainDirectory(AppDir) and PlainDirectory(ModulesDir) then begin
    RemoveEmptyCacheDirectories(ModulesDir + '\.cache');
    RemoveDir(ModulesDir);
  end;
  if PlainDirectory(AppDir) then RemoveDir(AppDir);
end;