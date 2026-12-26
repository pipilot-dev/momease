#!/usr/bin/env bash
# Runs inside the emulator. Never fails the step early: flow.py writes out/ and decides the exit code.
mkdir -p out
adb install -r -g universal.apk || { echo "INSTALL FAILED"; adb shell getprop ro.product.cpu.abilist; exit 1; }
adb shell settings put secure show_ime_with_hard_keyboard 0
exec python3 .github/emulator-check/flow.py
