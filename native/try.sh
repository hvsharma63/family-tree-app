# Installs the APK on a virtual phone, opens it twice and fails if it crashes.
set -e
mkdir -p screens
adb install family-tree.apk
adb logcat -c
adb shell am start -W -n app.familytree.mobile/.MainActivity
sleep 12
adb exec-out screencap -p > screens/first.png
adb shell am force-stop app.familytree.mobile
adb shell am start -W -n app.familytree.mobile/.MainActivity
sleep 6
adb exec-out screencap -p > screens/second.png
adb logcat -d > screens/log.txt
adb shell pidof app.familytree.mobile
! grep -E "FATAL EXCEPTION|Uncaught (Type|Reference|Syntax)Error" screens/log.txt
