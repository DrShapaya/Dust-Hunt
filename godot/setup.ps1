param([Parameter(Mandatory=$true)][string]$Godot,[string]$VerifiedArchive)
$ErrorActionPreference='Stop'
# Install this script at godot/setup.ps1. Run only on a trusted local checkout.
$root=(Resolve-Path -LiteralPath $PSScriptRoot).Path
$Godot=(Resolve-Path -LiteralPath $Godot).Path
$addon=Join-Path $root 'addons/godotjs-ext.daylily-zeleen'
$descriptor=Join-Path $addon 'godotjs-ext.gdextension'
$target=Join-Path $addon 'bin/windows'
if (!(Test-Path (Join-Path $root 'project.godot')) -or !(Test-Path $descriptor)) {throw 'Expected Dust Hunt godot/setup.ps1'}
if ((Get-Content -Raw -LiteralPath $descriptor) -notmatch 'compatibility_minimum\s*=\s*"?4\.7"?'){throw 'Custom Godot 4.7 descriptor not found; restore it from Dust Hunt source.'}
$expected=@{
 'godotjs-ext.exe'='5A54FB2A27017A330AC418F8A0E12A927AF1B548908AA72BBC2F3BE406EEE448'
 'godotjs-ext.windows.editor.x86_64.dll'='F0F2B103E94F0AEB6016DD28C6E9E9810A20178BF5A07811D0EB328F4FEEE745'
 'godotjs-ext.windows.template_debug.x86_64.dll'='89E1C18316D637925FB7782BFF2B69C568425252B083D6F99321BCB9369B1D0C'
 'godotjs-ext.windows.template_release.x86_64.dll'='C34D222232475A74E150716D20405C935466C1A88FDF4977298485490BDB6032'
 'node.dll'='317B16BAAEE81DD682AEDD4035EE9ABC5672B3C1FBED14EFF88FACC6431CDB9D'
}
$descriptorHash=(Get-FileHash -LiteralPath $descriptor).Hash
$missing=@()
foreach($name in $expected.Keys){
 $p=Join-Path $target $name
 if(Test-Path -LiteralPath $p){if((Get-FileHash -LiteralPath $p).Hash -ne $expected[$name]){throw "Existing file $name differs from verified release; preserve it and use a clean checkout."}}
 else{$missing+=@($name)}
}
if($missing.Count){
 $tmp=Join-Path ([System.IO.Path]::GetTempPath()) ('DustHuntWindowsAddon_'+[Guid]::NewGuid().ToString('N'))
 New-Item -ItemType Directory -Path $tmp | Out-Null
 $zip=Join-Path $tmp 'godotjs-ext-node-windows-linux-macos.zip'
 $url='https://github.com/Daylily-Zeleen/GodotJS-Ext/releases/download/v1.1.0/godotjs-ext-node-windows-linux-macos.zip'
 if($VerifiedArchive){$zip=(Resolve-Path -LiteralPath $VerifiedArchive).Path}else{Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $zip}
 if((Get-FileHash -LiteralPath $zip).Hash -ne 'D80302CE272270F0E2BD62687B17EE788A99161FA55A5C47B2756D38C0E6E540'){throw "Official package digest mismatch. Nothing installed. Inspect $zip"}
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 $archive=[IO.Compression.ZipFile]::OpenRead($zip)
 try{
  foreach($name in $expected.Keys){
   $entries=@($archive.Entries | Where-Object {$_.Name -eq $name})
   if($entries.Count -ne 1){throw "Missing or ambiguous archive file: $name"}
   $p=Join-Path $tmp $name
   [IO.Compression.ZipFileExtensions]::ExtractToFile($entries[0],$p,$false)
   if((Get-FileHash -LiteralPath $p).Hash -ne $expected[$name]){throw "Unexpected file digest: $name"}
  }
 }finally{$archive.Dispose()}
 New-Item -ItemType Directory -Path $target -Force | Out-Null
 foreach($name in $missing){$p=Join-Path $target $name;if(Test-Path -LiteralPath $p){throw "Target appeared unexpectedly: $name"};[IO.File]::Copy((Join-Path $tmp $name),$p,$false)}
 Write-Host "Official Windows dependency installed. Verified archive retained at $zip"
}
if((Get-FileHash -LiteralPath $descriptor).Hash -ne $descriptorHash){throw 'Custom descriptor changed unexpectedly.'}
& (Join-Path $root 'gameplay/bootstrap-godotjs.ps1') -Godot $Godot
if($LASTEXITCODE -ne 0){throw 'GodotJS bootstrap/smoke failed.'}
Write-Host 'Windows setup complete. Open project.godot in Godot 4.7.2.'
