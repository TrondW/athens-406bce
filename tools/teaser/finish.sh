#!/bin/zsh
# finish.sh [FOLDER]  run in the work folder: the 4K master, the 1080p version, and the check of both
set -e
T=${0:A:h}; M=${1:-..}; mkdir -p prev
python3.11 $T/edit.py shots $M/new-4k.mp4 --crf 16 --parts 4 2>/dev/null
mv $M/new-4k.mp4 $M/athens-406bce-teaser-4k.mp4
A=(-y -v error -i $M/athens-406bce-teaser-4k.mp4 -vf scale=1920:1080:flags=lanczos -c:v libx264 -preset slow -profile:v high -b:v 3350k -maxrate 6500k -bufsize 9000k -passlogfile prev/pass)
taskpolicy -a ffmpeg $A -pass 1 -an -f null -
taskpolicy -a ffmpeg $A -pass 2 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 224k -movflags +faststart $M/new-1080p.mp4
mv $M/new-1080p.mp4 $M/athens-406bce-teaser-1080p.mp4; rm -f prev/pass-0.log prev/pass-0.log.mbtree
for f in 4k 1080p; do python3.11 $T/final.py $M/athens-406bce-teaser-$f.mp4 2>&1 | sed 's/np.float64(\([0-9.]*\))/\1/g' | cut -c1-330; done
