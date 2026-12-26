param(
 [Parameter(Mandatory=$true)][string]$Kernel,
 [Parameter(Mandatory=$true)][string]$ExpectedSha,
 [Parameter(Mandatory=$true)][string]$Out,
 [Parameter(Mandatory=$true)][string]$V8Zip,
 [Parameter(Mandatory=$true)][string]$GodotCpp,
 [Parameter(Mandatory=$true)][string]$SCons,
 [Parameter(Mandatory=$true)][string]$AndroidSdk,
 [string]$NdkVersion='28.2.13676358',
 [int]$Jobs=2
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$src=Join-Path $root 'godot/gameplay/native_src'
$kernel=(Resolve-Path -LiteralPath $Kernel).Path
if((Get-FileHash -LiteralPath $kernel).Hash -ne $ExpectedSha){throw 'Source digest mismatch'}
if(!(Test-Path -LiteralPath $Out)){New-Item -ItemType Directory -Path $Out|Out-Null}
$out=(Resolve-Path -LiteralPath $Out).Path
$env:DUST_V8=Join-Path $out 'v8'
$env:DUST_GODOT_CPP=(Resolve-Path -LiteralPath $GodotCpp).Path
$env:ANDROID_HOME=(Resolve-Path -LiteralPath $AndroidSdk).Path
$llvm=Join-Path $env:ANDROID_HOME "ndk/$NdkVersion/toolchains/llvm/prebuilt/windows-x86_64/bin"
$SCons=(Resolve-Path -LiteralPath $SCons).Path
$oldPythonPath=$env:PYTHONPATH
$useCachedModule=$false
$sconsProbe=& $SCons --version 2>$null
if($LASTEXITCODE -ne 0){
 $cached=Join-Path (Split-Path (Split-Path $SCons -Parent) -Parent) "Lib/site-packages"
 if(!(Test-Path -LiteralPath (Join-Path $cached "SCons/Script"))){throw "SCons launcher failed and no cached Python module"}
 $env:PYTHONPATH=$cached;$useCachedModule=$true; & python -m SCons --version
 if($LASTEXITCODE){throw "Cached SCons module failed"}
}
$archive=(Resolve-Path -LiteralPath $V8Zip).Path
# Only the pinned V8 headers and two desired Android static archives.
$code=@"
import zipfile,pathlib,sys
z=zipfile.ZipFile(sys.argv[1]);out=pathlib.Path(sys.argv[2]).resolve()
for ent in z.infolist():
 p=ent.filename
 if not (p.startswith('v8/include/') or p in ['v8/android.arm64.release/libv8_monolith.a','v8/android.x86_64.release/libv8_monolith.a']) or ent.is_dir():continue
 target=(out/p).resolve()
 assert target.is_relative_to(out)
 if not target.exists() or target.stat().st_size!=ent.file_size:z.extract(ent,out)
"@
& python -c $code $archive $out
if($LASTEXITCODE){throw 'V8 dependency extraction failed'}
if(!(Test-Path -LiteralPath (Join-Path $env:DUST_V8 'include/v8.h'))){throw 'Missing V8 headers'}
$build=Join-Path $out 'native'
if(!(Test-Path -LiteralPath $build)){New-Item -ItemType Directory -Path $build|Out-Null}
foreach($f in 'kernel.cpp','SConstruct','build_profile.json','scatter_bridge.h','scatter_exact.h','scatter_constraints.h'){Copy-Item -LiteralPath (Join-Path $src $f) -Destination (Join-Path $build $f) -Force}
& python (Join-Path $src 'prepare_source.py') $kernel (Join-Path $build 'kernel_source.inc')
if($LASTEXITCODE){throw 'Source preparation failed'}
Push-Location -LiteralPath $build
try{
 foreach($arch in 'arm64','x86_64'){
  $log=Join-Path $out "native-$arch.log"
  $params=@("-j$Jobs","platform=android","target=template_release","arch=$arch","ndk_version=$NdkVersion","android_api_level=26","build_profile=$build/build_profile.json","use_static_cpp=yes","disable_exceptions=yes")
  if($useCachedModule){& python -m SCons @params *> $log}else{& $SCons @params *> $log}
  if($LASTEXITCODE){Get-Content -LiteralPath $log -Tail 30;throw "Native $arch failed"}
  $lib=Join-Path $out "libdust_cpu.$arch.so"
  & (Join-Path $llvm 'llvm-strip.exe') --strip-unneeded (Join-Path $build "out/$arch/dust_cpu.so") -o $lib
  if($LASTEXITCODE){throw "Strip $arch failed"}
  $elf=& (Join-Path $llvm 'llvm-readelf.exe') -h -lW $lib
  $elf|Set-Content -LiteralPath (Join-Path $out "elf-$arch.log")
  $load=$elf|Select-String '^\s*LOAD '
  if($load.Count -lt 3 -or ($load|Where-Object {$_.Line -notmatch '0x4000\s*$'})){throw "16K alignment failure $arch"}
  Write-Output "Built $arch $((Get-FileHash -LiteralPath $lib).Hash)"
 }
}finally{Pop-Location;$env:PYTHONPATH=$oldPythonPath}
$code=@"
import pathlib,sys,hashlib
source=pathlib.Path(sys.argv[1]).read_text(encoding='utf-8-sig').encode('utf-8')
for name in sys.argv[2:]:
 lib=pathlib.Path(name);data=lib.read_bytes()
 assert data.count(source)==1,(str(lib),'embedded source mismatch')
 print('PASS byte-exact JS',lib.name,len(source),hashlib.sha256(source).hexdigest())
"@
& python -c $code $kernel (Join-Path $out 'libdust_cpu.arm64.so') (Join-Path $out 'libdust_cpu.x86_64.so')
if($LASTEXITCODE){throw 'Embedded source verification failed'}
@("source $ExpectedSha","arm64-v8a $((Get-FileHash -LiteralPath (Join-Path $out 'libdust_cpu.arm64.so')).Hash)","x86_64 $((Get-FileHash -LiteralPath (Join-Path $out 'libdust_cpu.x86_64.so')).Hash)")|Set-Content -LiteralPath (Join-Path $out 'library-sha256.txt') -Encoding ascii
