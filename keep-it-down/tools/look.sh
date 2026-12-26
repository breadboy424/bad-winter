#!/bin/bash
# tools/look.sh dir face|room name... : draw a few close-ups or rooms into dir and put them on one sheet, dir/look.png
cd "$(dirname $0)/.."; d=$1; k=$2; shift 2; mkdir -p $d; [ $k = room ] && { t=rooms; w=640; h=270; } || { t=shots; w=960; h=540; }
printf '%s\n' "$@" | xargs -P2 -n1 node tools/$t.js $d; R=$PWD; cd $d; node $R/tools/png1.js $w $h look.png $(printf '%s.idx ' "$@")
