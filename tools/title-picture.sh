#!/bin/sh
# Take the loading picture again from the live title view, so the two match.
#   tools/title-picture.sh      writes media/title.jpg
cd "$(dirname "$0")/.." || exit 1
node tools/ui-shots.mjs . shots/title-picture --size 1920x1080 ready wait:2 \
  'js:(document.querySelector("#loading").style.display="none",document.querySelector("#xp").style.display="none",__VISIT.t=0,1)' wait:.4 shot:title &&
  magick shots/title-picture/title.jpg -quality 82 -strip media/title.jpg
