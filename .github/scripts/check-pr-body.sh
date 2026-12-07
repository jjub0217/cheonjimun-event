#!/usr/bin/env bash
# PR 본문이 PR 템플릿을 따르는지 본다(이슈 #97).
# 쓰는 법: PR_BODY="본문" bash .github/scripts/check-pr-body.sh <템플릿 파일>
# 보는 것 셋:
#   1. 템플릿의 "## " 제목이 본문에 한 줄로 그대로 다 있는가
#   2. "AI 리뷰 지적을 하나씩 확인함" 칸이 [x]로 체크돼 있는가(conventions.md 5장, 머지 전에 체크하는 칸)
#   3. "Close #번호"처럼 이슈를 닫는 줄이 있는가(conventions.md 4장)
# AI 리뷰는 PR을 연 뒤에 오므로, PR을 막 열었을 때는 2번에서 실패하는 것이 정상이다.
# 리뷰를 확인하고 칸을 체크해 본문을 저장하면 이 검사가 다시 돌아 통과한다(12-07 사용자 결정).
# 다른 칸(CI, 커밋 메시지, 미리보기)은 체크를 보지 않는다. CI와 커밋 메시지는 따로 필수 검사가 있고,
# 미리보기 칸은 화면이 바뀐 PR에만 해당해 본문만으로 판단할 수 없다.
set -euo pipefail

template="${1:?템플릿 파일 경로가 필요하다}"
# 웹 화면에서 고친 본문은 줄 끝이 \r\n이라 \r을 지운다
body="$(printf '%s' "${PR_BODY:-}" | tr -d '\r')"

failed=0

# 템플릿이 없거나 제목이 하나도 없으면 제목 검사가 아무것도 보지 않고 지나간다. 그래서 그 경우는 실패로 둔다(PR #98 AI 리뷰).
if [ ! -f "$template" ]; then
  echo "::error::템플릿 파일이 없다: $template"
  exit 1
fi
if ! grep -q '^## ' "$template"; then
  echo "::error::템플릿에 \"## \" 제목이 하나도 없다: $template"
  exit 1
fi

# "(선택)"이 붙은 제목(스크린샷)은 빼고 본다. 문서 PR은 그 칸을 지우고 올려 왔다(12-07 PR 46개로 확인).
# 화면이 바뀐 PR의 캡처는 conventions.md 4장 규칙이지만, 화면이 바뀌었는지는 본문만으로 알 수 없어 이 검사가 보지 않는다.
while IFS= read -r heading; do
  if ! grep -qxF -- "$heading" <<<"$body"; then
    echo "::error::템플릿 제목이 빠졌다: $heading"
    failed=1
  fi
done < <(grep '^## ' "$template" | grep -vF '(선택)' | tr -d '\r')

ai_line="AI 리뷰 지적을 하나씩 확인함"
if ! grep -qF -- "$ai_line" <<<"$body"; then
  echo "::error::\"$ai_line\" 칸이 없다(conventions.md 5장)"
  failed=1
elif ! grep -qE -- "^[[:space:]]*[-*] \[[xX]\] $ai_line" <<<"$body"; then
  echo "::error::\"$ai_line\" 칸이 체크되지 않았다. AI 리뷰 지적을 확인한 뒤 [x]로 바꿔 본문을 저장한다(conventions.md 5장)"
  failed=1
fi

# 줄 맨 앞(목록 기호는 허용)에서만 찾는다. 문장 중간의 "fix #3 참고"나 "prefix #3"은 이슈를 닫는 줄이 아니다(PR #98 AI 리뷰).
if ! grep -qiE -- '^[[:space:]]*([-*][[:space:]]+)?(close|closes|closed|fix|fixes|fixed|resolve|resolves|resolved)[[:space:]]+#[0-9]+([^0-9]|$)' <<<"$body"; then
  echo "::error::\"Close #번호\" 줄이 없다(conventions.md 4장)"
  failed=1
fi

if [ "$failed" -ne 0 ]; then
  echo "PR 본문을 .github/PULL_REQUEST_TEMPLATE.md 모양대로 고친 뒤 다시 저장하면 이 검사가 다시 돈다."
  exit 1
fi

echo "PR 본문이 템플릿을 따른다."
