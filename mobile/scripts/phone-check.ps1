# For the disposable 1080 x 2400 API 36 emulator only.
# Start on the completed exhibition with the crown, shades and aqua coat equipped.
$ErrorActionPreference = 'Stop'
$env:FLEX_AVD = 'emulator-5580'
function Invoke-GameSteps {
    node scripts/emulator.cjs @args
    if ($LASTEXITCODE -ne 0) { throw 'Emulator check failed' }
}
function Set-GameText([string]$Value) {
    adb -s emulator-5580 shell input keycombination 113 29
    Invoke-GameSteps "input=$Value" wait=600 key=4 wait=600
}
Invoke-GameSteps 'tap=900,2248' wait=1100 'tap=450,1410' wait=500
Set-GameText 'Kiwi'
Invoke-GameSteps 'swipe=543,1866,538,854,500' wait=600 'tap=460,1525' wait=500
Set-GameText 'Monsoon'
Invoke-GameSteps 'swipe=501,612,546,2032,430' wait=600 'tap=815,1158' wait=380 shot=ultimate wait=2000 stop start wait=1200 'tap=900,2248' wait=1200 shot=create list assert=Kiwi assert=Monsoon
Invoke-GameSteps 'tap=540,2230' wait=1000 click=Rematch wait=1000 shot=rematch list assert=KIWI
