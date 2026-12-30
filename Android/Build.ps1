# PowerShell 7, JDK 17+ and Android SDK Platform / Build Tools 36.
param(
 [string] $JavaHome=$env:JAVA_HOME,
 [string] $Platform="$env:ANDROID_HOME/platforms/android-36",
 [string] $BuildTools="$env:ANDROID_HOME/build-tools/36.0.0",
 [string] $Output="$PSScriptRoot/out",
 [string] $KeyFolder="$PSScriptRoot/.local-test-keys"
)
$ErrorActionPreference='Stop'
function Invoke-ChadBuildTool([string]$Exe,[string[]]$Parameters){
 & $Exe @Parameters
 if($LASTEXITCODE -ne 0){throw "$Exe failed with exit code $LASTEXITCODE"}
}
$jdk="$JavaHome/bin"
$jar="$Platform/android.jar"
$main="$PSScriptRoot/app/src/main"
$intermediate="$Output/work-$([Guid]::NewGuid().ToString('N'))"
$null=New-Item -ItemType Directory -Force -Path "$intermediate/classes","$intermediate/dex",$KeyFolder
$ks="$KeyFolder/chadbb-test.p12"
$authFile="$KeyFolder/test-password"
$apk="$Output/ChadBB-Android.apk"
Invoke-ChadBuildTool "$BuildTools/aapt2.exe" @('compile','--dir',"$main/res",'-o',"$intermediate/resources.zip")
Invoke-ChadBuildTool "$BuildTools/aapt2.exe" @('link','-I',$jar,'-o',"$intermediate/app.apk",'--manifest',"$main/AndroidManifest.xml",'-A',"$main/assets","$intermediate/resources.zip")
Invoke-ChadBuildTool "$jdk/javac.exe" @('-encoding','UTF-8','--release','8','-classpath',$jar,'-d',"$intermediate/classes","$main/java/net/dist/chadbb/MainActivity.java")
Invoke-ChadBuildTool "$jdk/jar.exe" @('cf',"$intermediate/classes.jar",'-C',"$intermediate/classes",'.')
Invoke-ChadBuildTool "$jdk/java.exe" @('-cp',"$BuildTools/lib/d8.jar",'com.android.tools.r8.D8','--min-api','26','--lib',$jar,'--output',"$intermediate/dex","$intermediate/classes.jar")
$zip=[System.IO.Compression.ZipFile]::Open("$intermediate/app.apk",'Update')
try{$null=[System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,"$intermediate/dex/classes.dex",'classes.dex')}finally{$zip.Dispose()}
Invoke-ChadBuildTool "$BuildTools/zipalign.exe" @('-p','4',"$intermediate/app.apk","$intermediate/aligned.apk")
if(!(Test-Path -LiteralPath $ks)){
 if(Test-Path -LiteralPath $authFile){throw 'This folder already holds a password. Choose a fresh KeyFolder or restore its test key.'}
 [System.IO.File]::WriteAllText($authFile,[Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32)))
 Invoke-ChadBuildTool "$jdk/keytool.exe" @('-genkeypair','-storetype','PKCS12','-keystore',$ks,'-storepass:file',$authFile,'-alias','chadbbtest','-keyalg','RSA','-keysize','2048','-validity','10000','-dname','CN=ChadBB Private Test')
}
Invoke-ChadBuildTool "$jdk/java.exe" @('-jar',"$BuildTools/lib/apksigner.jar",'sign','--ks',$ks,'--ks-pass',"file:$authFile",'--out',$apk,"$intermediate/aligned.apk")
Invoke-ChadBuildTool "$jdk/java.exe" @('-jar',"$BuildTools/lib/apksigner.jar",'verify','--verbose',$apk)
Invoke-ChadBuildTool "$BuildTools/zipalign.exe" @('-c','-p','4',$apk)
Invoke-ChadBuildTool "$BuildTools/aapt2.exe" @('dump','badging',$apk)
Get-FileHash -LiteralPath $apk
