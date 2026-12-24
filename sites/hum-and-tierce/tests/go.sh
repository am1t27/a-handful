#!/bin/bash
# go.sh <name> <size> <stops> [columns] [cell] [extra shot args]: build is separate; tour + contact sheet
cd "$(dirname "$0")/../../.."; n=$1; sz=$2; st=$3; c=${4:-2}; w=${5:-980}; shift 5
STOPS=$st WAIT=${WAIT:-650} node tools/shot.mjs "http://localhost:4170/hum-and-tierce/${Q:-}" --size $sz --wait 400 --scale ${SCALE:-0.7} --script sites/hum-and-tierce/tests/tour.mjs --out previews/wip/$n "$@" | grep -v saved
f=(); for s in ${st//,/ }; do s=${s/:/-}; f+=(previews/wip/$n-${sz%x*}-${s/./_}.jpg); done
sites/hum-and-tierce/tests/sheet.sh previews/wip/$n.jpg $c $w "${f[@]}"; rm "${f[@]}"
