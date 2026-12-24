#!/bin/bash
# sheet.sh <out.jpg> <columns> <cell width> files...: contact sheet
out=$1; col=$2; w=$3; shift 3; n=$#; args=(); for f in "$@"; do args+=(-i "$f"); done
fc=""; for ((i=0;i<n;i++)); do fc+="[$i]scale=$w:-2,setsar=1,pad=iw+8:ih+8:4:4:white[v$i];"; done
if [ $n = 1 ]; then ffmpeg -y -loglevel error -i "$1" -vf scale=$w:-2 "$out"; exit; fi
lay=""; for ((i=0;i<n;i++)); do c=$((i%col)); r=$((i/col)); x=0; for ((k=0;k<c;k++)); do x="$x+w0"; done; y=0; for ((k=0;k<r;k++)); do y="$y+h0"; done; lay+="$x"_"$y|"; fc+=""; done
for ((i=0;i<n;i++)); do fc+="[v$i]"; done
ffmpeg -y -loglevel error "${args[@]}" -filter_complex "${fc}xstack=inputs=$n:layout=${lay%|}:fill=white" -q:v 3 "$out"
