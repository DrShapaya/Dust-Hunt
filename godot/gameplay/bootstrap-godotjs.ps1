# First checkout only (engine-specific generated API lives in .godot, not in source control).
param([Parameter(Mandatory=$true)][string]$Godot)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Godot=(Resolve-Path -LiteralPath $Godot).Path
$scratch=Join-Path ([System.IO.Path]::GetTempPath()) ('dusthunt-godot-api-'+[Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $scratch | Out-Null
Push-Location $scratch
try{
    & $Godot --headless --dump-extension-api
    if($LASTEXITCODE -ne 0){throw 'Godot API dump failed'}
    & $Godot --headless --path $root --import
    if($LASTEXITCODE -ne 0){throw 'Godot addon import failed'}
    & $Godot --headless --editor --path $root --godotjs-api-generate (Join-Path $scratch 'extension_api.json')
    if($LASTEXITCODE -ne 0 -or -not(Test-Path (Join-Path $root '.godot/.api_dumping/header.capi'))){throw 'GodotJS API generation failed'}
    & $Godot --headless --path $root --fixed-fps 30 --script res://gameplay/test_kernel.gd -- flag
    if($LASTEXITCODE -ne 0){throw 'Physics smoke failed'}
}finally{Pop-Location}
