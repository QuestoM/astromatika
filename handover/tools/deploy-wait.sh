#!/bin/bash
# usage: deploy-wait.sh SHA [max-minutes] — follows the workflow run of a commit on main and prints each job as it finishes
sha=$1; max=${2:-60}; end=$(( $(date +%s) + max*60 )); prev=""
while [ $(date +%s) -lt $end ]; do
  run=$(gh api "repos/QuestoM/astromatika/actions/runs?head_sha=$sha&per_page=20" --jq '[.workflow_runs[] | select(.event=="push")][0] | "\(.id) \(.status) \(.conclusion // "")"' 2>/dev/null)
  id=${run%% *}
  if [ -n "$id" ] && [ "$id" != "null" ]; then
    jobs=$(gh api "repos/QuestoM/astromatika/actions/runs/$id/jobs?per_page=50" --jq '.jobs[] | "\(.name): \(.status) \(.conclusion // "")"' 2>/dev/null | sort)
    cur=$(grep ': completed ' <<<"$jobs")
    comm -13 <(echo "$prev") <(echo "$cur") | grep . | sed "s/^/$(date -u +%H:%M) /"
    prev=$cur
    case "$run" in *" completed "*) echo "RUN $run at $(date -u +%H:%M)"; exit 0;; esac
  fi
  sleep 45
done
echo "TIMED OUT at $(date -u +%H:%M): $run"; echo "$jobs"
