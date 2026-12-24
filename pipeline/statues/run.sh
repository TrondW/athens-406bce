#!/bin/sh
# run.sh WORK OUT [=]FIGURE:FINISH[,FINISH] ... : carve, build (with = only paint again), paint and pack, one heavy job at a time.
# With + before a god of the gable (gods.py) his stone is carved anew first.
# FIGURE without a finish stops after the build: then try the colours with proof.py.
A="taskpolicy -a"; command -v taskpolicy >/dev/null || A=   # macOS holds what a background job starts to a tenth of a core
D=$(cd "$(dirname "$0")" && pwd); W=$1; O=$2; shift 2
for j in "$@"; do while [ "$j" != "${j#.}" ]; do j=${j#.}; done
  case $j in +gable-w-*) j=${j#+}; n=${j%%:*}; $A python3.11 "$D/gables_west.py" "$W/gable" $(echo ${n#gable-} | tr a-z A-Z) || exit 1;;
  +gable-*) j=${j#+}; n=${j%%:*}; $A python3.11 "$D/gables.py" "$W/gable" $(echo ${n#gable-} | tr a-z A-Z) || exit 1;; esac
  n=${j%%:*}
  if [ "$n" = "${n#=}" ]; then
    $A python3.11 "$D/ready.py" "$W" $n || exit 1
    rm -f "$W/$n"/lod*.npz
    $A "${BLENDER:-/Volumes/Loadstar/Code/athens-work/bin/blend}" -b --factory-startup -P "$D/build.py" -- "$W" $n 2>&1 | grep --line-buffered -E "^  [a-z]|FIGURE|Error|, line|surface"
    [ -f "$W/$n/lod2.npz" ] || { echo "STOPPED: $n was not built"; exit 1; }
  fi
  case $j in *:*) ;; *) continue;; esac
  j=${j#=}; n=${n#=}
  $A python3.11 "$D/paint.py" "$W" "$O" $(echo "${j#*:}" | tr , '\n' | sed "s/^/$n:/") || exit 1
done; echo ALL
