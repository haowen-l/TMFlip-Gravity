# XAML Grid を PNG にレンダリングするスクリプト
param(
    [Parameter(Mandatory=$true)]
    [string]$XamlFile,

    [Parameter(Mandatory=$true)]
    [string]$OutputFile
)

Add-Type -AssemblyName PresentationFramework
Add-Type -AssemblyName PresentationCore
Add-Type -AssemblyName WindowsBase

$xamlContent = Get-Content -Path $XamlFile -Raw -Encoding UTF8
$reader = [System.Xml.XmlReader]::Create([System.IO.StringReader]::new($xamlContent))
$element = [System.Windows.Markup.XamlReader]::Load($reader)

$element.Measure([System.Windows.Size]::new([double]::PositiveInfinity, [double]::PositiveInfinity))
$w = $element.DesiredSize.Width
$h = $element.DesiredSize.Height
$element.Arrange([System.Windows.Rect]::new(0, 0, $w, $h))
$element.UpdateLayout()

$pw = [int][Math]::Ceiling($w)
$ph = [int][Math]::Ceiling($h)

$bitmap = [System.Windows.Media.Imaging.RenderTargetBitmap]::new($pw, $ph, 96, 96, [System.Windows.Media.PixelFormats]::Pbgra32)
$bitmap.Render($element)

$encoder = [System.Windows.Media.Imaging.PngBitmapEncoder]::new()
$encoder.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($bitmap))

$stream = [System.IO.FileStream]::new($OutputFile, [System.IO.FileMode]::Create)
$encoder.Save($stream)
$stream.Close()

Write-Host "OK: $OutputFile (${pw}x${ph})"
