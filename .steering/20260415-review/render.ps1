# WhackAMole 状態別スクリーンショット生成
# XAML の {Binding} を各状態に応じてハードコードに置換してレンダリング。
Add-Type -AssemblyName PresentationCore
Add-Type -AssemblyName PresentationFramework
Add-Type -AssemblyName WindowsBase

$base = "c:\Users\umezy\StudioProjects\mole1"
$xamlPath = "$base\scripts\WhackAMole.xaml"
$outDir = "$base\.steering\20260415-review\screenshots"
$scale = 2
$w = 390; $h = 844

New-Item -ItemType Directory -Path $outDir -Force | Out-Null

$raw = Get-Content -Raw $xamlPath

function Render($xaml, $path) {
    try {
        $sr = [System.IO.StringReader]::new($xaml)
        $xr = [System.Xml.XmlReader]::Create($sr)
        $el = [System.Windows.Markup.XamlReader]::Load($xr)
        $el.Measure([System.Windows.Size]::new($w, $h))
        $el.Arrange([System.Windows.Rect]::new(0, 0, $w, $h))
        $el.UpdateLayout()
        $dpi = 96 * $scale
        $bmp = [System.Windows.Media.Imaging.RenderTargetBitmap]::new(
            $w * $scale, $h * $scale, $dpi, $dpi,
            [System.Windows.Media.PixelFormats]::Pbgra32)
        $bmp.Render($el)
        $enc = [System.Windows.Media.Imaging.PngBitmapEncoder]::new()
        $enc.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($bmp))
        $fs = [System.IO.File]::Create($path)
        $enc.Save($fs)
        $fs.Close(); $xr.Close(); $sr.Close()
        Write-Host "OK: $path"
    } catch {
        Write-Host "FAIL: $path - $($_.Exception.Message)"
    }
}

# 画像パス絶対化（WPF レンダリング用）— file:/// URI
$absImg = "file:///" + ($base + "\image\").Replace('\', '/')
$prepped = $raw -replace 'Source="image/', ('Source="' + $absImg) `
                -replace 'ImageSource="image/', ('ImageSource="' + $absImg)

# 画面 State を切り替えるヘルパー
function SetState($xaml, [hashtable]$map) {
    $out = $xaml
    foreach ($k in $map.Keys) {
        $pattern = 'Visibility="\{Binding ' + $k + ', Converter=\{StaticResource BoolToVis\}[^"]*\}"'
        $v = if ($map[$k]) { 'Visibility="Visible"' } else { 'Visibility="Collapsed"' }
        $out = [regex]::Replace($out, $pattern, $v)
    }
    return $out
}

function SetText($xaml, [hashtable]$map) {
    $out = $xaml
    foreach ($k in $map.Keys) {
        $pattern = 'Text="\{Binding ' + $k + '\}"'
        $v = 'Text="' + $map[$k] + '"'
        $out = [regex]::Replace($out, $pattern, $v)
    }
    return $out
}

function SetOpacity($xaml, [hashtable]$map) {
    $out = $xaml
    foreach ($k in $map.Keys) {
        $pattern = 'Opacity="\{Binding ' + $k + '[^"]*\}"'
        $v = 'Opacity="' + $map[$k] + '"'
        $out = [regex]::Replace($out, $pattern, $v)
    }
    return $out
}

# 1. Title
$xTitle = SetState $prepped @{
    gameFieldVisible = $false
    titleVisible = $true
    gameOverVisible = $false
    PauseOverlayVisible = $false
    PauseButtonVisible = $false
}
# Countdownは非表示にする
$xTitle = $xTitle -replace 'Opacity="\{Binding CountdownOp\}"', 'Opacity="0"'
Render $xTitle "$outDir\title.png"

# 2. Playing 序盤 (TIME=27, 1匹出現, Combo/LV表示)
$xP1 = SetState $prepped @{
    gameFieldVisible = $true
    titleVisible = $false
    gameOverVisible = $false
    PauseOverlayVisible = $false
    PauseButtonVisible = $true
    Mole00Visible = $false; Mole01Visible = $false; Mole02Visible = $false
    Mole03Visible = $false; Mole04Visible = $true;  Mole05Visible = $false
    Mole06Visible = $false; Mole07Visible = $false; Mole08Visible = $false
    Chest00Visible = $false; Chest01Visible = $false; Chest02Visible = $false
    Chest03Visible = $false; Chest04Visible = $false; Chest05Visible = $false
    Chest06Visible = $false; Chest07Visible = $false; Chest08Visible = $false
    ChestOpen00Visible = $false; ChestOpen01Visible = $false; ChestOpen02Visible = $false
    ChestOpen03Visible = $false; ChestOpen04Visible = $false; ChestOpen05Visible = $false
    ChestOpen06Visible = $false; ChestOpen07Visible = $false; ChestOpen08Visible = $false
    Whacked00Visible = $false; Whacked01Visible = $false; Whacked02Visible = $false
    Whacked03Visible = $false; Whacked04Visible = $false; Whacked05Visible = $false
    Whacked06Visible = $false; Whacked07Visible = $false; Whacked08Visible = $false
}
$xP1 = SetText $xP1 @{
    TimeText = '27'; Score = '1,000'; LevelText = 'LV.1'
    ComboText = ''; HitText = ''; RewardText = ''; BonusGemsText = ''; RankText = ''; CountdownText = ''
}
$xP1 = SetOpacity $xP1 @{
    ComboOp = '0'; HitTextOp = '0'; RewardOp = '0'; HurryOp = '0'; CountdownOp = '0'; CountdownReadyOp = '0'
    PlayButtonOpacity = '1'
}
Render $xP1 "$outDir\playing_1.png"

# 3. Playing 中盤 (TIME=15, 3匹+1チェスト, Combo 5)
$xP2 = SetState $prepped @{
    gameFieldVisible = $true
    titleVisible = $false
    gameOverVisible = $false
    PauseOverlayVisible = $false
    PauseButtonVisible = $true
    Mole00Visible = $true;  Mole01Visible = $false; Mole02Visible = $false
    Mole03Visible = $false; Mole04Visible = $false; Mole05Visible = $true
    Mole06Visible = $false; Mole07Visible = $true;  Mole08Visible = $false
    Chest00Visible = $false; Chest01Visible = $false; Chest02Visible = $true
    Chest03Visible = $false; Chest04Visible = $false; Chest05Visible = $false
    Chest06Visible = $false; Chest07Visible = $false; Chest08Visible = $false
    ChestOpen00Visible = $false; ChestOpen01Visible = $false; ChestOpen02Visible = $false
    ChestOpen03Visible = $false; ChestOpen04Visible = $false; ChestOpen05Visible = $false
    ChestOpen06Visible = $false; ChestOpen07Visible = $false; ChestOpen08Visible = $false
    Whacked00Visible = $false; Whacked01Visible = $false; Whacked02Visible = $false
    Whacked03Visible = $false; Whacked04Visible = $false; Whacked05Visible = $false
    Whacked06Visible = $false; Whacked07Visible = $false; Whacked08Visible = $false
}
$xP2 = SetText $xP2 @{
    TimeText = '15'; Score = '12,000'; LevelText = 'LV.3'
    ComboText = '5 COMBO!!'; HitText = 'AMAZING!!'; RewardText = ''; BonusGemsText = ''; RankText = ''; CountdownText = ''
}
$xP2 = SetOpacity $xP2 @{
    ComboOp = '1'; HitTextOp = '1'; RewardOp = '0'; HurryOp = '0'; CountdownOp = '0'; CountdownReadyOp = '0'
    PlayButtonOpacity = '1'
}
# HitTextの座標を固定
$xP2 = $xP2 -replace 'Canvas.Left="\{Binding HitTextX\}"', 'Canvas.Left="155"'
$xP2 = $xP2 -replace 'Canvas.Top="\{Binding HitTextY\}"', 'Canvas.Top="300"'
# HitText scale transforms
$xP2 = $xP2 -replace 'ScaleX="\{Binding ComboScaleX\}"', 'ScaleX="1"'
$xP2 = $xP2 -replace 'ScaleY="\{Binding ComboScaleY\}"', 'ScaleY="1"'
$xP2 = $xP2 -replace 'ScaleX="\{Binding HurryScale\}"', 'ScaleX="1"'
$xP2 = $xP2 -replace 'ScaleY="\{Binding HurryScale\}"', 'ScaleY="1"'
$xP2 = $xP2 -replace 'Angle="\{Binding HurryAngle\}"', 'Angle="0"'
$xP2 = $xP2 -replace 'X="\{Binding HurryShiftX\}"', 'X="0"'
Render $xP2 "$outDir\playing_2.png"

# 4. Playing 終盤 (TIME=4, HURRY UP, 5匹同時 + Combo 10)
$xP3 = SetState $prepped @{
    gameFieldVisible = $true
    titleVisible = $false
    gameOverVisible = $false
    PauseOverlayVisible = $false
    PauseButtonVisible = $true
    Mole00Visible = $true;  Mole01Visible = $true;  Mole02Visible = $false
    Mole03Visible = $false; Mole04Visible = $true;  Mole05Visible = $true
    Mole06Visible = $true;  Mole07Visible = $false; Mole08Visible = $false
    Chest00Visible = $false; Chest01Visible = $false; Chest02Visible = $false
    Chest03Visible = $false; Chest04Visible = $false; Chest05Visible = $false
    Chest06Visible = $false; Chest07Visible = $false; Chest08Visible = $false
    ChestOpen00Visible = $false; ChestOpen01Visible = $false; ChestOpen02Visible = $false
    ChestOpen03Visible = $false; ChestOpen04Visible = $false; ChestOpen05Visible = $false
    ChestOpen06Visible = $false; ChestOpen07Visible = $false; ChestOpen08Visible = $false
    Whacked00Visible = $false; Whacked01Visible = $false; Whacked02Visible = $false
    Whacked03Visible = $false; Whacked04Visible = $false; Whacked05Visible = $false
    Whacked06Visible = $false; Whacked07Visible = $false; Whacked08Visible = $false
}
$xP3 = SetText $xP3 @{
    TimeText = '4'; Score = '38,000'; LevelText = 'LV.7'
    ComboText = '10 COMBO!!'; HitText = ''; RewardText = ''; BonusGemsText = ''; RankText = ''; CountdownText = ''
}
$xP3 = SetOpacity $xP3 @{
    ComboOp = '1'; HitTextOp = '0'; RewardOp = '0'; HurryOp = '1'; CountdownOp = '0'; CountdownReadyOp = '0'
    PlayButtonOpacity = '1'
}
$xP3 = $xP3 -replace 'ScaleX="\{Binding ComboScaleX\}"', 'ScaleX="1"'
$xP3 = $xP3 -replace 'ScaleY="\{Binding ComboScaleY\}"', 'ScaleY="1"'
$xP3 = $xP3 -replace 'ScaleX="\{Binding HurryScale\}"', 'ScaleX="1.1"'
$xP3 = $xP3 -replace 'ScaleY="\{Binding HurryScale\}"', 'ScaleY="1.1"'
$xP3 = $xP3 -replace 'Angle="\{Binding HurryAngle\}"', 'Angle="3"'
$xP3 = $xP3 -replace 'X="\{Binding HurryShiftX\}"', 'X="0"'
$xP3 = $xP3 -replace 'Canvas.Left="\{Binding HitTextX\}"', 'Canvas.Left="-200"'
$xP3 = $xP3 -replace 'Canvas.Top="\{Binding HitTextY\}"', 'Canvas.Top="-200"'
$xP3 = $xP3 -replace 'Canvas.Left="\{Binding RewardX\}"', 'Canvas.Left="-200"'
$xP3 = $xP3 -replace 'Canvas.Top="\{Binding RewardY\}"', 'Canvas.Top="-200"'
Render $xP3 "$outDir\playing_3.png"

# 5. Result (GameOver)
$xR = SetState $prepped @{
    gameFieldVisible = $false
    titleVisible = $false
    gameOverVisible = $true
    PauseOverlayVisible = $false
    PauseButtonVisible = $false
}
$xR = SetText $xR @{
    TimeText = '0'; Score = '52,000'; LevelText = ''
    ComboText = ''; HitText = ''; RewardText = ''; BonusGemsText = '+68 GEMS  /  +9,999 EXP'; RankText = 'SSS'; CountdownText = ''
}
$xR = SetOpacity $xR @{
    ComboOp = '0'; HitTextOp = '0'; RewardOp = '0'; HurryOp = '0'; CountdownOp = '0'; CountdownReadyOp = '0'
    PlayButtonOpacity = '1'
}
Render $xR "$outDir\result.png"

Write-Host "=== Done ==="
