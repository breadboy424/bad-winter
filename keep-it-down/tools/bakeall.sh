#!/bin/bash
# tools/bakeall.sh dir : draw every close-up and every room, four at a time
cd "$(dirname $0)/.."; mkdir -p $1/shots $1/rooms; (node -e "for (const k in require('./tools/shots.js')) for (const v of ['', '.o', '.b']) console.log('tools/shots.js $1/shots ' + k + v); for (const k in require('./tools/rooms.js')) console.log('tools/rooms.js $1/rooms ' + k)") | xargs -P4 -L1 node && echo ALL DONE
