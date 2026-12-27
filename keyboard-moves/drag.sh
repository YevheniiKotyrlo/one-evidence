# What a finger does on /keyboard-drag, for the phone's own shell: it drags the open keyboard down, stops, lets go above
# its half, then swipes it all the way down and up again.
# Usage: adb shell sh < drag.sh
sleep 2
input motionevent DOWN 800 700
for at in $(seq 1 24); do input motionevent MOVE 800 $((700 + (300 * at + 12) / 24)); done
sleep 1
input motionevent UP 800 1000
sleep 1
input swipe 800 700 800 1500 900
sleep 1
input swipe 800 1500 800 700 900
sleep 1
