# sheet.sh OUT.jpg N id…   N frames of each shot at 4K, small, one row per shot
o=$1;n=$2;shift 2;t=$(mktemp -d);i=0;a=();f=""
for id in "$@";do d=$(ffprobe -v error -select_streams v -show_entries stream=nb_frames -of csv=p=0 shots/$id.mp4|tr -d ,);s=$(( (d-1)/(n-1) ));ffmpeg -y -loglevel error -i shots/$id.mp4 -vf "select='not(mod(n,$s))',scale=$((2400/n)):-2,tile=${n}x1" -frames:v 1 -q:v 3 $t/$i.jpg;a+=(-i $t/$i.jpg);f="$f[$i]";i=$((i+1));done
[ $i -gt 1 ] && ffmpeg -y -loglevel error "${a[@]}" -filter_complex "${f}vstack=$i" -frames:v 1 -q:v 3 $o || cp $t/0.jpg $o
