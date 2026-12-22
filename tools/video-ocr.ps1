param([int]$Part)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Storage.Streams.IRandomAccessStreamWithContentType,Windows.Storage.Streams,ContentType=WindowsRuntime]
$ocr=[Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language,Windows.Globalization,ContentType=WindowsRuntime]::new('en-US'))
$asTask=([System.WindowsRuntimeSystemExtensions].GetMethods()|Where-Object {$_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Length -eq 1 -and $_.GetGenericArguments().Length -eq 1})[0]
function Wait-Operation($op,$type){$task=$asTask.MakeGenericMethod($type).Invoke($null,@($op));$task.GetAwaiter().GetResult()}
$root=(Resolve-Path .cache/video-audit).Path
$out=[IO.StreamWriter]::new("$pwd\.cache\frame-$Part.tsv",$false)
$out.AutoFlush=$true
try{
foreach($item in Get-ChildItem -LiteralPath $root -File -Recurse){
if (([int]$item.BaseName % 3) -ne $Part){continue}; if($item.Extension -notin '.png','.jpg','.jpeg') {continue}
try{
$f=Wait-Operation ([Windows.Storage.StorageFile]::GetFileFromPathAsync($item.FullName)) ([Windows.Storage.StorageFile])
$stream=Wait-Operation ($f.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
$dec=Wait-Operation ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bmp=Wait-Operation ($dec.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$r=Wait-Operation ($ocr.RecognizeAsync($bmp)) ([Windows.Media.Ocr.OcrResult])
$out.WriteLine($item.FullName.Substring($root.Length+1)+"`t"+$r.Text)
}finally{if($bmp){$bmp.Dispose()};if($stream){$stream.Dispose()}}
}
}finally{$out.Dispose()}


