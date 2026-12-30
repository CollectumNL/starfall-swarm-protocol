$root = Join-Path $PSScriptRoot 'dist'
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add('http://localhost:8000/')
$listener.Start()
Write-Output "Serving $root on http://localhost:8000"

$mime = @{
    '.html' = 'text/html; charset=utf-8'
    '.js'   = 'text/javascript; charset=utf-8'
    '.mp3'  = 'audio/mpeg'
    '.css'  = 'text/css'
    '.png'  = 'image/png'
    '.json' = 'application/json'
}

while ($listener.IsListening) {
    try {
        $ctx = $listener.GetContext()
        $path = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
        if ($path -eq '') { $path = 'index.html' }
        $file = Join-Path $root ($path -replace '/', [System.IO.Path]::DirectorySeparatorChar)
        if ((Resolve-Path $file -ErrorAction SilentlyContinue) -and (Get-Item $file).FullName.StartsWith($root) -and (Test-Path $file -PathType Leaf)) {
            $bytes = [System.IO.File]::ReadAllBytes($file)
            $ext = [System.IO.Path]::GetExtension($file)
            $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }
            $ctx.Response.ContentLength64 = $bytes.Length
            $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            $ctx.Response.StatusCode = 404
        }
        $ctx.Response.OutputStream.Close()
    } catch {
        Write-Output "Error: $_"
    }
}
