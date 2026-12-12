#!/bin/bash
# Run in this revision only. Never change the first episode's earlier cuts.
set -eu -o pipefail
cd "$(dirname "$0")/.."
work=${1:-$(mktemp -d "${TMPDIR:-/private/tmp}/swallow-v2.XXXXXX")}
mkdir -p "$work" pastel/cuts sitcom/cuts
if [[ ${2:-} != --encode ]]; then
  swiftc -module-cache-path "$work/modules" -O edit/Film.swift -o "$work/film"
  python3 edit/sound.py "$work"
fi
for style in pastel sitcom; do
  "$work/film" "$style/cuts" "$style" | ffmpeg -nostdin -v error -y -f rawvideo -pixel_format bgra -video_size 1080x1920 -framerate 30 -i pipe:0 \
    -i "$work/mix.wav" -vf 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p' -c:v libx264 -threads 6 -preset fast -crf 16 \
    -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart -c:a aac -b:a 192k -ar 48000 \
    -metadata title="제비네 육아툰 01  기다리는 건 우리 애들이었네" "EP01-$style.mp4"
  ffmpeg -loglevel error -y -i "EP01-$style.mp4" -vf "scale=720:1280:flags=lanczos" -c:v libx264 -threads 6 \
    -crf 19 -preset fast -maxrate 2120k -bufsize 2800k -c:a copy -movflags +faststart "$work/EP01-$style-review.mp4"
done
ffmpeg -v error -y -start_number 1 -i 'pastel/cuts/cut%02d.jpg' -start_number 1 -i 'sitcom/cuts/cut%02d.jpg' \
 -filter_complex "[0:v]select='eq(n,1)+eq(n,3)+eq(n,8)+eq(n,11)',scale=360:640:flags=lanczos,tile=4x1:padding=5:color=white[p];[1:v]select='eq(n,1)+eq(n,3)+eq(n,8)+eq(n,11)',scale=360:640:flags=lanczos,tile=4x1:padding=5:color=white[s];[p][s]vstack" \
 -frames:v 1 -q:v 2 EP01-comparison.jpg
