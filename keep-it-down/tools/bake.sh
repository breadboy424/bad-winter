#!/bin/sh
# every picture, drawn side by side on all the cores there are, then joined into art/frames.json
cd "$(dirname "$0")/.."; export TMPDIR="${TMPDIR:-/tmp}"; n=$(nproc); rm -f "$TMPDIR"/kd-art/[0-9]*.json; i=0; pids=
while [ $i -lt $n ]; do node tools/art.js $i/$n & pids="$pids $!"; i=$((i+1)); done; for p in $pids; do wait $p || exit 1; done
node -e 'const fs=require("fs"),d=process.env.TMPDIR+"/kd-art/",o={};for(const f of fs.readdirSync(d))if(/^\d+\.json$/.test(f))Object.assign(o,JSON.parse(fs.readFileSync(d+f)));fs.writeFileSync("art/frames.json",JSON.stringify(Object.fromEntries(Object.keys(o).sort().map(k=>[k,o[k]]))));console.log(Object.keys(o).length+" pictures")'
