#!/usr/bin/env bash
set -eu
mkdir -p docs/media
for f in .cache/{xeriat-banner,route-map,port-dickson,cockpit,myvi,civic-fc,kuala-lumpur,mountain-road,kelantan,kota-bharu,night-driving,monsoon,telemetry}.jpg; do
  ffmpeg -y -loglevel error -i "$f" -c:v libwebp -quality 89 "docs/media/$(basename "$f" .jpg).webp"
done
for i in {0..5}; do
  ffmpeg -y -loglevel error -i ".cache/clip$i.webm" -t 6 -vf 'fps=24,format=yuv420p' -c:v libx264 -preset fast -crf 19 -c:a aac -b:a 128k ".cache/part$i.mp4"
  echo "file 'part$i.mp4'"
done > .cache/list
ffmpeg -y -loglevel error -f concat -safe 0 -i .cache/list -c copy -movflags faststart docs/media/gameplay-preview.mp4
ffmpeg -y -loglevel error -i docs/media/gameplay-preview.mp4 -vf 'fps=3,scale=480:-2' -loop 0 -quality 68 docs/media/gameplay-preview.webp
