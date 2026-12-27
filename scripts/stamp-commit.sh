#!/bin/sh
# Commit se pehle chalane ke liye: BUILD-STAMP.txt me "commit stamp + sha" likhta hai.
# /version.txt isi ko padhta hai. Vercel function ko build ka waqt nahi milta (bundle ki mtime
# 2018 nikal aati hai), isliye waqt commit ke waqt likha jata hai - aur line me wahi likha hota hai.
# Agar ye file na ho to /version.txt waqt NAHI likhta, jhoota waqt nahi.
set -e
d=$(date -u +%Y-%m-%dT%H:%M:%SZ)
sha=$(git rev-parse --short=12 HEAD 2>/dev/null || echo unknown)
printf 'zama-core %s %s\n' "$d" "$sha" > BUILD-STAMP.txt
echo "BUILD-STAMP.txt: $(cat BUILD-STAMP.txt)"
