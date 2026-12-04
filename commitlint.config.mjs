// 커밋 메시지 규칙 (docs/decisions.md D15, D19)
// 형식: 타입: 내용(#이슈번호)   예) feat: 신청 입력값 검사 규칙 추가(#5)
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    // 내용이 "API", "README", "D16"처럼 영어 대문자로 시작해도 통과시킨다.
    // 이 규칙은 영어 문장의 대소문자를 맞추려는 것이라 한국어 내용에는 맞지 않는다.
    "subject-case": [0],
  },
};
