Add-Type -AssemblyName PresentationCore
Add-Type -AssemblyName PresentationFramework
Add-Type -AssemblyName WindowsBase

$base = "C:\Users\umezy\StudioProjects\mole1"
$xamlPath = "$base\scripts\WhackAMole.xaml"
$raw = Get-Content $xamlPath -Raw
# Convert relative image paths to absolute file URIs so WPF can resolve them
$imgBase = ($base -replace '\\','/') + '/image/'
$raw = $raw -replace 'ImageSource="image/', ("ImageSource=`"file:///$imgBase")
$raw = $raw -replace 'Source="image/', ("Source=`"file:///$imgBase")
$outDir = "$base\.steering\20260414-review\screenshots"
$scale = 2

New-Item -ItemType Directory -Path $outDir -Force | Out-Null

$ns = 'xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"'

function Render($xaml, $path, $w, $h) {
    try {
        $sr = [System.IO.StringReader]::new($xaml)
        $xr = [System.Xml.XmlReader]::Create($sr)
        $el = [System.Windows.Markup.XamlReader]::Load($xr)
        $el.Measure([System.Windows.Size]::new($w, $h))
        $el.Arrange([System.Windows.Rect]::new(0, 0, $w, $h))
        $el.UpdateLayout()
        $dpi = 96 * $scale
        $bmp = [System.Windows.Media.Imaging.RenderTargetBitmap]::new($w * $scale, $h * $scale, $dpi, $dpi, [System.Windows.Media.PixelFormats]::Pbgra32)
        $bmp.Render($el)
        $enc = [System.Windows.Media.Imaging.PngBitmapEncoder]::new()
        $enc.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($bmp))
        $fs = [System.IO.File]::Create($path)
        $enc.Save($fs); $fs.Close(); $xr.Close(); $sr.Close()
        Write-Host "OK: $path"
    } catch {
        Write-Host "FAIL: $path -- $($_.Exception.Message)"
    }
}

# Shared substitutions for playing screen: replace all Binding values with literals so it renders a realistic snapshot
function PatchPlaying($text, $visibleMoleSlots, $visibleChestSlots, $chestOpenSlots, $whackedSlots, $showHurry, $showCombo, $comboText, $hitText, $showReward, $rewardText, $rewardX, $rewardY, $score, $time, $level) {
    $t = $text
    # Mole visibility
    for ($i = 0; $i -lt 9; $i++) {
        $slot = ('{0:D2}' -f $i)
        $vis = if ($visibleMoleSlots -contains $i) { 'Visible' } else { 'Collapsed' }
        $t = $t -replace "Visibility=`"\{Binding Mole${slot}Visible[^`"]*`"", "Visibility=`"$vis`""
        $cVis = if ($visibleChestSlots -contains $i) { 'Visible' } else { 'Collapsed' }
        $t = $t -replace "Visibility=`"\{Binding Chest${slot}Visible[^`"]*`"", "Visibility=`"$cVis`""
        $coVis = if ($chestOpenSlots -contains $i) { 'Visible' } else { 'Collapsed' }
        $t = $t -replace "Visibility=`"\{Binding ChestOpen${slot}Visible[^`"]*`"", "Visibility=`"$coVis`""
        $wVis = if ($whackedSlots -contains $i) { 'Visible' } else { 'Collapsed' }
        $t = $t -replace "Visibility=`"\{Binding Whacked${slot}Visible[^`"]*`"", "Visibility=`"$wVis`""
    }
    # Screen visibility
    $t = $t -replace 'Visibility="\{Binding gameFieldVisible[^"]*"', 'Visibility="Visible"'
    $t = $t -replace 'Visibility="\{Binding titleVisible[^"]*"', 'Visibility="Collapsed"'
    $t = $t -replace 'Visibility="\{Binding gameOverVisible[^"]*"', 'Visibility="Collapsed"'
    $t = $t -replace 'Visibility="\{Binding PauseButtonVisible[^"]*"', 'Visibility="Visible"'
    $t = $t -replace 'Visibility="\{Binding PauseOverlayVisible[^"]*"', 'Visibility="Collapsed"'
    $t = $t -replace 'Opacity="\{Binding CountdownReadyOp\}"', 'Opacity="0"'
    # HUD texts
    $t = $t -replace 'Text="\{Binding Score\}"', "Text=`"$score`""
    $t = $t -replace 'Text="\{Binding TimeText\}"', "Text=`"$time`""
    $t = $t -replace 'Text="\{Binding LevelText\}"', "Text=`"$level`""
    $t = $t -replace 'Text="\{Binding ComboText\}"', "Text=`"$comboText`""
    $t = $t -replace 'Text="\{Binding HitText\}"', "Text=`"$hitText`""
    $t = $t -replace 'Text="\{Binding RewardText\}"', "Text=`"$rewardText`""
    $t = $t -replace 'Text="\{Binding RankText\}"', 'Text=""'
    $t = $t -replace 'Text="\{Binding BonusGemsText\}"', 'Text=""'
    $t = $t -replace 'Text="\{Binding CountdownText\}"', 'Text=""'
    # Opacity bindings
    $hurryOp = if ($showHurry) { '1' } else { '0' }
    $comboOp = if ($showCombo) { '1' } else { '0' }
    $hitOp = if ($hitText -ne '') { '1' } else { '0' }
    $rewardOp = if ($showReward) { '1' } else { '0' }
    $t = $t -replace 'Opacity="\{Binding HurryOp\}"', "Opacity=`"$hurryOp`""
    $t = $t -replace 'Opacity="\{Binding ComboOp\}"', "Opacity=`"$comboOp`""
    $t = $t -replace 'Opacity="\{Binding HitTextOp\}"', "Opacity=`"$hitOp`""
    $t = $t -replace 'Opacity="\{Binding RewardOp\}"', "Opacity=`"$rewardOp`""
    $t = $t -replace 'Opacity="\{Binding CountdownOp\}"', 'Opacity="0"'
    # Particle bindings (hide particles in static shot)
    for ($i = 0; $i -lt 12; $i++) {
        $pn = ('{0:D2}' -f $i)
        $t = $t -replace "Opacity=`"\{Binding P${pn}Op\}`"", 'Opacity="0"'
        $t = $t -replace "Canvas.Left=`"\{Binding P${pn}X\}`"", 'Canvas.Left="-50"'
        $t = $t -replace "Canvas.Top=`"\{Binding P${pn}Y\}`"", 'Canvas.Top="-50"'
    }
    # Floating text positions
    $t = $t -replace 'Canvas.Left="\{Binding HitTextX\}"', 'Canvas.Left="155"'
    $t = $t -replace 'Canvas.Top="\{Binding HitTextY\}"', 'Canvas.Top="320"'
    $t = $t -replace 'Canvas.Left="\{Binding RewardX\}"', "Canvas.Left=`"$rewardX`""
    $t = $t -replace 'Canvas.Top="\{Binding RewardY\}"', "Canvas.Top=`"$rewardY`""
    return $t
}

function PatchTitle($text) {
    $t = $text
    $t = $t -replace 'Visibility="\{Binding gameFieldVisible[^"]*"', 'Visibility="Collapsed"'
    $t = $t -replace 'Visibility="\{Binding titleVisible[^"]*"', 'Visibility="Visible"'
    $t = $t -replace 'Visibility="\{Binding gameOverVisible[^"]*"', 'Visibility="Collapsed"'
    $t = $t -replace 'Visibility="\{Binding PauseButtonVisible[^"]*"', 'Visibility="Collapsed"'
    $t = $t -replace 'Visibility="\{Binding PauseOverlayVisible[^"]*"', 'Visibility="Collapsed"'
    $t = $t -replace 'Opacity="\{Binding CountdownOp\}"', 'Opacity="0"'
    $t = $t -replace 'Opacity="\{Binding CountdownReadyOp\}"', 'Opacity="0"'
    return $t
}

function PatchGameOver($text, $score) {
    $t = $text
    $t = $t -replace 'Visibility="\{Binding gameFieldVisible[^"]*"', 'Visibility="Collapsed"'
    $t = $t -replace 'Visibility="\{Binding titleVisible[^"]*"', 'Visibility="Collapsed"'
    $t = $t -replace 'Visibility="\{Binding gameOverVisible[^"]*"', 'Visibility="Visible"'
    $t = $t -replace 'Visibility="\{Binding PauseButtonVisible[^"]*"', 'Visibility="Collapsed"'
    $t = $t -replace 'Visibility="\{Binding PauseOverlayVisible[^"]*"', 'Visibility="Collapsed"'
    $t = $t -replace 'Text="\{Binding Score\}"', "Text=`"$score`""
    $t = $t -replace 'Text="\{Binding RankText\}"', 'Text="SSS+"'
    $t = $t -replace 'Text="\{Binding BonusGemsText\}"', 'Text="+68 GEMS  /  +9,999 EXP"'
    $t = $t -replace 'Opacity="\{Binding CountdownOp\}"', 'Opacity="0"'
    $t = $t -replace 'Opacity="\{Binding CountdownReadyOp\}"', 'Opacity="0"'
    return $t
}

function PatchPaused($text, $score, $time, $level) {
    # 先に Pause overlay 表示 を実値化 → PatchPlaying による Collapsed 上書きを回避
    $t = $text
    $t = $t -replace 'Visibility="\{Binding PauseOverlayVisible[^"]*"', 'Visibility="Visible"'
    $t = PatchPlaying $t @(0, 4) @() @() @() $false $false '' '' $false '' -100 -100 $score $time $level
    return $t
}

function PatchCountdown($text) {
    # PatchPlaying を経由せずに必要な置換だけ行う
    $t = $text
    # Mole / Chest / ChestOpen / Whacked: すべて Collapsed
    for ($i = 0; $i -lt 9; $i++) {
        $slot = ('{0:D2}' -f $i)
        $t = $t -replace "Visibility=`"\{Binding Mole${slot}Visible[^`"]*`"", 'Visibility="Collapsed"'
        $t = $t -replace "Visibility=`"\{Binding Chest${slot}Visible[^`"]*`"", 'Visibility="Collapsed"'
        $t = $t -replace "Visibility=`"\{Binding ChestOpen${slot}Visible[^`"]*`"", 'Visibility="Collapsed"'
        $t = $t -replace "Visibility=`"\{Binding Whacked${slot}Visible[^`"]*`"", 'Visibility="Collapsed"'
    }
    # Screen visibility
    $t = $t -replace 'Visibility="\{Binding gameFieldVisible[^"]*"', 'Visibility="Visible"'
    $t = $t -replace 'Visibility="\{Binding titleVisible[^"]*"', 'Visibility="Collapsed"'
    $t = $t -replace 'Visibility="\{Binding gameOverVisible[^"]*"', 'Visibility="Collapsed"'
    $t = $t -replace 'Visibility="\{Binding PauseButtonVisible[^"]*"', 'Visibility="Collapsed"'
    $t = $t -replace 'Visibility="\{Binding PauseOverlayVisible[^"]*"', 'Visibility="Collapsed"'
    # HUD
    $t = $t -replace 'Text="\{Binding Score\}"', 'Text="0"'
    $t = $t -replace 'Text="\{Binding TimeText\}"', 'Text="30"'
    $t = $t -replace 'Text="\{Binding LevelText\}"', 'Text="LV.1"'
    $t = $t -replace 'Text="\{Binding ComboText\}"', 'Text=""'
    $t = $t -replace 'Text="\{Binding HitText\}"', 'Text=""'
    $t = $t -replace 'Text="\{Binding RewardText\}"', 'Text=""'
    $t = $t -replace 'Text="\{Binding RankText\}"', 'Text=""'
    $t = $t -replace 'Text="\{Binding BonusGemsText\}"', 'Text=""'
    # Opacity
    $t = $t -replace 'Opacity="\{Binding HurryOp\}"', 'Opacity="0"'
    $t = $t -replace 'Opacity="\{Binding ComboOp\}"', 'Opacity="0"'
    $t = $t -replace 'Opacity="\{Binding HitTextOp\}"', 'Opacity="0"'
    $t = $t -replace 'Opacity="\{Binding RewardOp\}"', 'Opacity="0"'
    # Particle
    for ($i = 0; $i -lt 12; $i++) {
        $pn = ('{0:D2}' -f $i)
        $t = $t -replace "Opacity=`"\{Binding P${pn}Op\}`"", 'Opacity="0"'
        $t = $t -replace "Canvas.Left=`"\{Binding P${pn}X\}`"", 'Canvas.Left="-50"'
        $t = $t -replace "Canvas.Top=`"\{Binding P${pn}Y\}`"", 'Canvas.Top="-50"'
    }
    $t = $t -replace 'Canvas.Left="\{Binding HitTextX\}"', 'Canvas.Left="-100"'
    $t = $t -replace 'Canvas.Top="\{Binding HitTextY\}"', 'Canvas.Top="-100"'
    $t = $t -replace 'Canvas.Left="\{Binding RewardX\}"', 'Canvas.Left="-100"'
    $t = $t -replace 'Canvas.Top="\{Binding RewardY\}"', 'Canvas.Top="-100"'
    # Countdown 表示
    $t = $t -replace 'Opacity="\{Binding CountdownOp\}"', 'Opacity="1"'
    $t = $t -replace 'Opacity="\{Binding CountdownReadyOp\}"', 'Opacity="1"'
    $t = $t -replace 'Text="\{Binding CountdownText\}"', 'Text="3"'
    return $t
}

# === Render ===

# Title
$title = PatchTitle $raw
Render $title "$outDir\title.png" 390 844

# Playing 1 (early): 2 moles visible, no combo
$p1 = PatchPlaying $raw @(0, 4) @() @() @() $false $false '' '' $false '' -100 -100 0 '28' 'LV.1'
Set-Content "$outDir\_p1_debug.xaml" $p1
Render $p1 "$outDir\playing_1.png" 390 844

# Playing 2 (mid): combo+hit text, several moles
$p2 = PatchPlaying $raw @(1, 3, 5, 7) @(4) @() @() $false $true '5 COMBO!!' 'GREAT!!' $false '' -100 -100 500 '18' 'LV.11'
Render $p2 "$outDir\playing_2.png" 390 844

# Playing 3 (late): HURRY, many moles, reward popup
$p3 = PatchPlaying $raw @(0, 2, 3, 6, 8) @() @(4) @(1) $true $true '12 COMBO!!' '' $true 'JACKPOT!! +20,000' 95 485 12000 '3' 'LV.25'
Render $p3 "$outDir\playing_3.png" 390 844

# Game over
$go = PatchGameOver $raw 8500
Render $go "$outDir\result.png" 390 844

# Pause overlay
$paused = PatchPaused $raw 5000 '15' 'LV.5'
Render $paused "$outDir\paused.png" 390 844

# Countdown (Get Ready!)
$cd = PatchCountdown $raw
Set-Content "$outDir\_cd_debug.xaml" $cd
Render $cd "$outDir\countdown.png" 390 844

Write-Host "=== Done ==="
