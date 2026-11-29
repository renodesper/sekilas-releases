#!/bin/zsh
# Pushes how full the start-up disk is. Uses no network and no extra tools: df and awk ship with macOS.
set -eu

# On APFS the user's files live on the Data volume; the read-only system volume at / is always nearly full.
read -r used avail <<< "$(df -k /System/Volumes/Data | awk 'NR == 2 { print $3, $4 }')"
percent=$(( used * 100 / (used + avail) ))
free_gb=$(( avail / 1024 / 1024 ))

tint=green
(( percent >= 80 )) && tint=orange
(( percent >= 90 )) && tint=red

sekilas set "$SEKILAS_WIDGET_ID" --json "{\"template\":\"gauge\",\"percent\":$percent,\"label\":\"$free_gb GB free\",\"tint\":\"$tint\"}"
