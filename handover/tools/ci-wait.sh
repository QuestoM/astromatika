#!/bin/bash
# usage: ci-wait.sh SHA [max-minutes]  — prints each check as it finishes, exits when all are done
sha=$1; max=${2:-45}; end=$(( $(date +%s) + max*60 )); prev=""
while [ $(date +%s) -lt $end ]; do
  s=$(gh api "repos/QuestoM/astromatika/commits/$sha/check-runs?per_page=100" --jq '.check_runs[] | "\(.name): \(.status) \(.conclusion // "")"' 2>/dev/null | sort)
  if [ -n "$s" ]; then
    cur=$(grep -v ': queued \|: in_progress \|: pending \|: waiting ' <<<"$s")
    comm -13 <(echo "$prev") <(echo "$cur") | grep . 
    prev=$cur
    if [ "$s" = "$cur" ] && [ $(wc -l <<<"$s") -ge 3 ]; then echo "ALL DONE at $(date -u +%H:%M)"; exit 0; fi
  fi
  sleep 40
done
echo "TIMED OUT at $(date -u +%H:%M)"; echo "$s"
