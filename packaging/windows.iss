#ifndef AppVersion
  #error Pass the package version with /DAppVersion
#endif

[Setup]
AppId=ClinicalToolsSuiteDesktop
AppName=Clinical Tools Suite
AppVersion={#AppVersion}
AppVerName=Clinical Tools Suite {#AppVersion}
DefaultDirName={localappdata}\Programs\ClinicalToolsSuite
DefaultGroupName=Clinical Tools Suite
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
UninstallDisplayIcon={app}\ClinicalToolsSuite.exe
OutputDir=..\dist\installers
OutputBaseFilename=Clinical-Tools-Suite-{#AppVersion}-setup-x64
SetupIconFile=..\assets\icon.ico
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
DisableProgramGroupPage=yes

[Files]
Source: "..\dist\desktop\ClinicalToolsSuite-win32-x64\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\Clinical Tools Suite"; Filename: "{app}\ClinicalToolsSuite.exe"

[Run]
Filename: "{app}\ClinicalToolsSuite.exe"; Description: "Launch Clinical Tools Suite"; Flags: nowait postinstall skipifsilent
