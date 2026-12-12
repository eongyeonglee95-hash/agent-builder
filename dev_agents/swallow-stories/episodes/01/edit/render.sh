#!/bin/bash
# Run with bash edit/render.sh in episodes/01, using the original drawings and local draft audio.
set -euo pipefail
cd "$(dirname "$0")/.."
work=${1:-$(mktemp -d "${TMPDIR:-/private/tmp}/swallow.XXXXXX")}
mkdir -p "$work" cuts
swiftc -module-cache-path "$work/modules" -O edit/Film.swift -o "$work/film"
python3 edit/sound.py "$work"
"$work/film" cuts | ffmpeg -hide_banner -loglevel error -y -f rawvideo -pixel_format bgra -video_size 1080x1920 -framerate 30 -i pipe:0 \
    -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -an -c:v libx264 -threads 6 -preset fast -crf 17 \
    -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart "$work/picture.mp4"
for mix in full music; do
    filter=anull
    if [[ "$mix" = music ]]; then filter="volume=11.5dB,alimiter=limit=0.77:attack=5:release=80:level=false:latency=true"; fi
    ffmpeg -loglevel error -y -i "$work/picture.mp4" -i "$work/$mix.wav" -c:v copy -c:a aac -b:a 192k -ar 48000 \
        -af "$filter" -metadata title="제비네 육아툰 01  국공립 부심" -movflags +faststart "EP01-$mix.mp4"
    ffmpeg -loglevel error -y -i "EP01-$mix.mp4" -vf "scale=720:1280:flags=lanczos" -c:v libx264 -threads 6 -crf 21 -preset fast \
        -maxrate 2150k -bufsize 3000k -c:a aac -b:a 128k -movflags +faststart "$work/EP01-$mix-preview.mp4"
done
ffmpeg -loglevel error -y -start_number 1 -i cuts/cut%02d.jpg -vf "scale=405:720:flags=lanczos,tile=4x3:padding=7:margin=9:color=0xFFF6DE" -frames:v 1 -q:v 2 EP01-board.jpg
echo "Complete. Review copies in $work"
