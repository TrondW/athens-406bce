#!/bin/sh
D=$(dirname "$0"); W="$1"; O="$2"; shift 2
${BLENDER:-/Volumes/Loadstar/Code/athens-work/bin/blend} -b --factory-startup -P "$D/preview.py" -- "$W" "$O" "$@" >"$O.log" 2>&1; grep -E "Error|File" "$O.log" | head -5
montage $(ls "$O"_*.png | sort -V) -tile 4x -geometry +2+2 "$O"; rm -f "$O"_*.png
