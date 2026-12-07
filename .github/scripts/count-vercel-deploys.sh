#!/usr/bin/env bash
# 최근 24시간에 이 저장소에서 난 Vercel 배포 수를 센다(이슈 #101, D62).
# Vercel 대시보드 대신 깃허브에 남은 커밋 상태("Vercel is deploying")를 센다.
# 같은 계정의 다른 프로젝트 배포는 세지 못한다.
# 쓰는 법: bash .github/scripts/count-vercel-deploys.sh [시작 시각]
#   푸시 전에는 시작 시각 없이 돌린다. 최근 24시간을 센다. 한도가 언제 리셋되는지 몰라서(D53)
#   수가 가장 크게 나오는 셈을 쓴다(D62).
#   시작 시각(예: 2026-12-07T02:12:00Z)은 지난 일을 따져 볼 때만 넣는다.
set -euo pipefail
repo="jjub0217/cheonjimun-event"
since="${1:-$(date -u -v-24H +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || date -u -d '24 hours ago' +%Y-%m-%dT%H:%M:%SZ)}"

# 지운 브랜치의 커밋도 보이게 PR 머리 커밋까지 가져온다
git fetch -q origin '+refs/heads/*:refs/remotes/origin/*' '+refs/pull/*/head:refs/remotes/pr/*'
shas=$(git log --all --since="$since" --format=%H | sort -u)

deploys=0; limited=0
# 푸시하지 않은 로컬 커밋이 섞여도 멈추지 않는다. 깃허브에 없는 커밋의 상태를 물으면
# 404가 아니라 빈 목록과 종료 코드 0이 돌아온다(12-07 직접 재현, PR #102 댓글).
for h in $shas; do
  out=$(gh api "repos/$repo/commits/$h/statuses?per_page=100" \
    -q ".[] | select(.context==\"Vercel\" and .created_at >= \"$since\") | .description")
  deploys=$((deploys + $(grep -c '^Vercel is deploying' <<<"$out" || true)))
  limited=$((limited + $(grep -c '^Deployment rate limited' <<<"$out" || true)))
done

echo "기준: $since 이후"
echo "배포 시작: ${deploys}번 / 한도: 100번"
echo "한도로 거절: ${limited}번"
if [ "${deploys}" -ge 80 ]; then
  echo "::warning::80번 이상이다. 고침 푸시를 멈추고 첫 푸시와 main 머지에만 쓴다(D62, conventions.md 4-1장)."
fi
