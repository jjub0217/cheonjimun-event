# 천지문 겨울방학 비문학 실전 진단 (채용 과제)

시선추적 기반 수능 국어 비문학 학습 앱 "천지문"의 랜딩페이지와 이벤트 신청 기능입니다.
채용 과제용으로 만든 페이지이며 실제 이벤트가 아닙니다.

> 작업 중입니다. 의도, API 설계, CI/CD 설명은 완성 시점에 이 문서에 정리합니다.

- 설계: [docs/design.md](./docs/design.md)
- 결정 기록: [docs/decisions.md](./docs/decisions.md)
- 작업 계획: [docs/plan.md](./docs/plan.md)

## 실행 방법

Node.js 22.12 이상이 필요합니다.

```bash
npm ci
npm run dev        # 개발 서버
npm run lint       # 코드 규칙 검사
npm run typecheck  # 타입 검사
npm test           # 테스트
npm run build      # 운영용 빌드
```
