#!/usr/bin/env bash
# Builds web-friendly copies of every image in public/design and public/photography.
# Originals are never modified. Output goes to public/optimized/<same path>.
#
#   Still images (jpg/png) -> <name>.jpg|png        page version, max 1600px
#                             <name>.full.jpg|png   enlarged version, max 2800px
#   Animated GIFs          -> <name>.mp4            page version, 600px wide loop
#                             <name>.full.mp4       enlarged version, full size loop
#                             <name>.poster.jpg     first frame, shown while loading
#
# Run after adding or changing images:   npm run optimize
# (then commit public/optimized and data/media-manifest.json)
# Files that are already up to date are skipped.
# Requires: ffmpeg (brew install ffmpeg) and macOS `sips`.

set -euo pipefail
cd "$(dirname "$0")/../public"

OUT=optimized
PAGE_MAX=1600
FULL_MAX=2800

is_stale() { # is_stale <output> <source>
  [[ ! -f "$1" || "$2" -nt "$1" ]]
}

resize_still() { # resize_still <src> <dst> <maxdim> <quality>
  local src=$1 dst=$2 max=$3 q=$4 fmt
  is_stale "$dst" "$src" || return 0
  mkdir -p "$(dirname "$dst")"
  [[ $dst == *.png ]] && fmt=png || fmt=jpeg
  local w h
  w=$(sips -g pixelWidth "$src" | awk '/pixelWidth/{print $2}')
  h=$(sips -g pixelHeight "$src" | awk '/pixelHeight/{print $2}')
  if (( w > max || h > max )); then
    sips -s format "$fmt" -s formatOptions "$q" -Z "$max" "$src" --out "$dst" >/dev/null
  elif [[ $fmt == png ]]; then
    # already small enough: copy as-is (re-saving would undo palette/size savings)
    cp "$src" "$dst"
  else
    sips -s format "$fmt" -s formatOptions "$q" "$src" --out "$dst" >/dev/null
  fi
  echo "  $dst"
}

encode_gif() { # encode_gif <src> <base>
  local src=$1 base=$2
  mkdir -p "$(dirname "$base")"
  if is_stale "$base.mp4" "$src"; then
    ffmpeg -nostdin -loglevel error -y -i "$src" -an -movflags +faststart -pix_fmt yuv420p \
      -vf "scale=600:-2:flags=lanczos" -c:v libx264 -preset slow -crf 26 "$base.mp4"
    echo "  $base.mp4"
  fi
  if is_stale "$base.full.mp4" "$src"; then
    ffmpeg -nostdin -loglevel error -y -i "$src" -an -movflags +faststart -pix_fmt yuv420p \
      -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libx264 -preset slow -tune animation -crf 25 "$base.full.mp4"
    echo "  $base.full.mp4"
  fi
  if is_stale "$base.poster.jpg" "$src"; then
    ffmpeg -nostdin -loglevel error -y -i "$src" -frames:v 1 -vf "scale=600:-2" -q:v 4 "$base.poster.jpg"
    echo "  $base.poster.jpg"
  fi
}

find design photography -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' -o -iname '*.gif' \) |
  sort | while read -r src; do
    base="$OUT/${src%.*}"
    ext=$(echo "${src##*.}" | tr '[:upper:]' '[:lower:]')
    case $ext in
      gif) encode_gif "$src" "$base" ;;
      png) resize_still "$src" "$base.png" $PAGE_MAX 80
           resize_still "$src" "$base.full.png" $FULL_MAX 90 ;;
      *)   resize_still "$src" "$base.jpg" $PAGE_MAX 72
           resize_still "$src" "$base.full.jpg" $FULL_MAX 82 ;;
    esac
  done

# List of optimized files, read by data/media.ts (avoids filesystem lookups at
# runtime, which would bundle all of public/ into Vercel's server functions).
MANIFEST=../data/media-manifest.json
{
  echo "["
  find "$OUT" -type f ! -name '.DS_Store' | sort | sed 's#^#  "/#; s#$#",#' | sed '$ s/,$//'
  echo "]"
} > "$MANIFEST"

echo "Done. Optimized media: $(du -sh "$OUT" | cut -f1)  (manifest: data/media-manifest.json)"
