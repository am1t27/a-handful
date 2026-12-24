#!/bin/bash
# Everything, once: controls, levels, papers, freeze, and the screenshot matrix. Slow only when other jobs hold the GPU lock.
cd "$(dirname "$0")/../../.."; U=http://localhost:4170/hum-and-tierce/; T=sites/hum-and-tierce/tests; W=previews/wip; P=previews/hum-and-tierce
s(){ node tools/shot.mjs "$@" 2>/dev/null | grep -v -E "saved|ANGLE"; }
echo "== levels"; s $U --size 1440x900 --wait 200 --script $T/levels.mjs
echo "== touch"; s $U --size 390x844 --touch --wait 200 --script $T/touch.mjs
for v in "1440x900" "390x844 --touch"; do echo "== use $v"; s $U --size $v --wait 200 --scale .5 --script $T/use.mjs --out $W/ht-u; done
echo "== use nogl"; s "$U?nogl" --size 1440x900 --wait 200 --scale .5 --script $T/use.mjs --out $W/ht-u
echo "== lip"; s $U --size 1470x690,390x844 --wait 200 --scale .5 --script $T/lip.mjs --out $W/ht-u
echo "== extremes"; s $U --size 1440x900,390x844 --wait 200 --scale .4 --script $T/extremes.mjs --out $W/ht-u
echo "== contact"; s $U --size 1440x900,390x844 --wait 100 --script $T/contact.mjs
echo "== typing"; s $U --size 1440x900 --wait 100 --scale .5 --script $T/typing.mjs --out $W/ht-u
echo "== place"; PART=size s $U --size 1440x900 --wait 100 --script $T/round3.mjs
echo "== hitch"; s $U --size 1440x900 --wait 100 --script $T/hitch.mjs
echo "== first"; s $U --size 1440x900 --wait 100 --script $T/first.mjs; s $U --size 1440x900 --wait 100 --script $T/release.mjs
echo "== sent"; s $U --size 1440x900 --wait 100 --scale .5 --script $T/sent.mjs --out $W/ht-u; PART=gift s $U --size 1440x900,390x844 --wait 100 --script $T/round3.mjs --out $P/sent
echo "== papers"; s $U --size 1440x900 --wait 200 --script $T/papers.mjs
echo "== freeze"; s "$U?freeze=0.6" --size 1440x900 --wait 200 --scale .7 --out $W/ht-freeze
export WAIT=600 STOPS=drawing-room:0,loam:0.15,loam:0.62,pour:0.3,pour:0.72,pour:1,tuning:0.4,tower:0.6,weather:0.6,weather:1,commission:1
echo "== course"; PART=course s $U --size 1440x900 --wait 200 --script $T/round3.mjs --out $P/tower
echo "== clip"; s $U --size 1440x900 --wait 200 --script $T/clip.mjs
echo "== shapes"; s $U --size 1440x900 --wait 200 --script $T/shapes.mjs --out $P/shape; s $U --size 390x844 --touch --wait 200 --script $T/shapes.mjs --out $P/shape
echo "== shots"; s $U --size 1440x900 --wait 200 --script $T/tour.mjs --out $P/desktop; s $U --size 390x844,768x1024,360x800 --touch --wait 200 --script $T/tour.mjs --out $P/mobile
s $U --size 1920x1080,1280x800 --wait 200 --script $T/tour.mjs --out $P/desktop; s $U --size 1440x900 --wait 200 --script $T/act.mjs --out $P/motion
echo "== finished"
