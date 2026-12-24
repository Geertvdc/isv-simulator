#!/usr/bin/env bash
# Screenshots of docs scenes as PNG, with a dev server of its own that is always stopped again.
#   shoot.sh <vite port> <cdp port> <out dir> <shot name>... [--low] [--size=1440x900]
# A shot name is what `npm run screenshots -- --only=` takes: levels/monorepo, mechanics/lifts.
# Vite allows one dev server per project, so runs in one worktree take turns: a second one waits (up to 5 minutes).
# Writes <out>/<name>.png (levels/monorepo -> monorepo.png, with --low monorepo-low.png).
set -euo pipefail

usage() { sed -n '2,6p' "$0" >&2; exit 2; }
[ $# -ge 4 ] || usage
port=$1 cdp=$2 out=$3
shift 3
cd "$(dirname "${BASH_SOURCE[0]}")/../../../.."

names=() extra=() suffix=''
for a in "$@"; do
  case $a in
    --low) extra+=(--query=quality=low); suffix="$suffix-low" ;;
    --size=*x*) s=${a#--size=}; extra+=("--width=${s%x*}" "--height=${s#*x}"); suffix="$suffix-$s" ;;
    -*) usage ;;
    *) names+=("$a") ;;
  esac
done
[ ${#names[@]} -gt 0 ] || usage

mkdir -p "$out"
raw=$(mktemp -d)
# Take turns. The lock is a symlink to the holder's pid, so taking it is atomic and a dead holder's is taken over.
lock=node_modules/.shoot-lock
for i in $(seq 301); do
  ln -s "$$" "$lock" 2>/dev/null && break
  holder=$(readlink "$lock" || true)
  if [ -n "$holder" ] && ! kill -0 "$holder" 2>/dev/null; then rm -f "$lock"; continue; fi
  [ "$i" -lt 301 ] || { echo "shoot.sh: still busy after 5 minutes (pid $holder); any PNGs in $out are old" >&2; exit 1; }
  sleep 1
done
npx vite --port "$port" --strictPort >"$raw/vite.log" 2>&1 &
server=$!
stop() { pkill -P "$server" 2>/dev/null || true; kill "$server" 2>/dev/null || true; wait "$server" 2>/dev/null || true; rm -rf "$raw" "$lock"; }
trap stop EXIT

for _ in $(seq 60); do
  kill -0 "$server" 2>/dev/null || { cat "$raw/vite.log" >&2; exit 1; }
  curl -sf -o /dev/null "http://localhost:$port/" && break
  sleep 0.5
done

for name in "${names[@]}"; do
  npm run --silent screenshots -- "--base=http://localhost:$port" "--cdp=$cdp" "--only=$name" "--out=$raw/shots" ${extra[@]+"${extra[@]}"} >"$raw/shot.log" 2>&1 &
  shot=$!
  # A shot takes about 10 seconds; one that hangs must not keep the lock.
  for _ in $(seq 150); do kill -0 "$shot" 2>/dev/null || break; sleep 1; done
  if kill -0 "$shot" 2>/dev/null; then
    pkill -P "$shot" 2>/dev/null || true
    kill "$shot" 2>/dev/null || true
    echo "shoot.sh: $name hung for 150 seconds, stopped it; try again" >&2
    exit 1
  fi
  wait "$shot" || { cat "$raw/shot.log" >&2; exit 1; }
done

found=0
while IFS= read -r f; do
  png="$out/$(basename "${f%.*}")$suffix.png"
  sips -s format png "$f" --out "$png" >/dev/null
  echo "$png"
  found=1
done < <(find "$raw/shots" -type f \( -name '*.webp' -o -name '*.png' \) 2>/dev/null | sort)
[ $found = 1 ] || { cat "$raw/shot.log" >&2; echo "no shot matches: ${names[*]}" >&2; exit 1; }
