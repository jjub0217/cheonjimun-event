# 작업 계획

> 설계는 [design.md](./design.md), 결정 이유는 [decisions.md](./decisions.md).
> 단계마다 검사(lint, 타입 검사, 테스트, 빌드)를 통과한 뒤 커밋한다. 묶음이 끝나면 PR을 만들고 사용자가 확인 후 머지한다.

## 1일차 12-04(금): 뼈대와 CI/CD

- [x] 1-1. `create-next-app`으로 프로젝트 생성(App Router, TypeScript, Tailwind, ESLint, npm). 기본 화면 문구 정리
- [x] 1-2. `package.json`에 `typecheck`(`next typegen && tsc --noEmit`), `test`(`vitest run`) 명령 추가. `LayoutProps` 같은 타입은 Next.js가 만들어 주므로 `tsc` 전에 `next typegen`을 먼저 돌린다
- [x] 1-3. Vitest 설치와 설정, 첫 테스트 하나(검사 흐름이 도는지 확인용)
- [x] 1-4. `.github/workflows/ci.yml`: Node 24, `npm ci` 뒤 lint, 타입 검사, 테스트, 빌드. 작업 이름 `ci`
- [x] 1-5. 첫 커밋을 `main`에 올리고 공개 저장소 `cheonjimun-event` 생성. 깃허브에서 검사 통과 확인
- [x] 1-6. (사용자) Vercel에서 저장소 가져오기. 배포 주소 https://cheonjimun-event-three.vercel.app (기본 이름 cheonjimun-event.vercel.app은 이미 다른 사람이 쓰고 있어 뒤에 -three가 붙음)
- [x] 1-7. Vercel Deployment Checks에 `ci` 연결(12-04, "Show All Checks"를 켜야 목록에 보임). 확인함: 12-04 PR #3, #4를 연달아 머지했을 때 `ci`가 취소된 #3 머지 배포는 "Checks Failed"로 운영 주소에 연결되지 않았고, `ci`가 통과한 #4 머지 배포가 운영 주소에 연결됐다. 앞 머지의 검사가 취소된 원인은 CI 설정이라 D21에서 고침

## 2일차 12-05(토): 화면

- [ ] 2-1. 디자인 방향(색, 글꼴, 간격, 움직임 원칙)을 `design-visual.md`에 새로 쓰고 사용자 확인(디자인 세션)
- [ ] 2-2. `app/layout.tsx`: 글꼴, 메타데이터(제목, 설명, 공유 미리보기)
- [ ] 2-3. 첫 화면, 문제 제기 구역
- [ ] 2-4. 리포트 미리보기 구역(문단별 체류 막대, 문항별 근거 문단 읽음 표시를 코드로 그림)
- [ ] 2-5. 진행 방식, 일정과 대상, 자주 묻는 질문, 바닥글(과제용 안내 문구)
- [ ] 2-6. 모바일(360px), 태블릿, 데스크톱 폭에서 캡처해 사용자 확인

## 3일차 12-06(일): 폼, API, 테스트

> 테스트를 먼저 쓰고(`test:` 커밋) 실패를 본 뒤 구현한다(`feat:` 커밋). D24

- [ ] 3-1. `lib/applications/event.ts`: 회차, 정원, 신청 기간
- [ ] 3-2. `lib/applications/schema.ts`: 테스트 먼저, 그다음 구현
- [ ] 3-3. `lib/applications/repository.ts`: 저장소 약속과 메모리 구현
- [ ] 3-4. `lib/applications/service.ts`: 테스트 먼저(기간, 중복, 정원), 그다음 구현
- [ ] 3-5. `app/api/applications/route.ts`: 테스트 먼저(상태 코드와 응답 형식 전부), 그다음 구현
- [ ] 3-6. 신청 폼 화면: jsdom과 React Testing Library 설치(공식 문서 확인), 동작 테스트 먼저(칸별 오류 표시, 보내는 중 상태, 성공 화면, 서버 오류 안내), 그다음 구현
- [ ] 3-7. `lib/applications/service.ts` 취소: 테스트 먼저(성공, 없는 번호, 이메일 불일치가 같은 404인지, 이미 취소, 기간 지남, 취소 뒤 재신청, 취소 뒤 남은 자리 하나 늘기), 그다음 구현(D35)
- [ ] 3-8. `app/api/applications/cancel/route.ts`: 테스트 먼저(취소 응답 표의 상태 코드 전부), 그다음 구현(D35)
- [ ] 3-9. 신청 완료 화면에 신청 번호 보여 주기와 취소 화면: 동작 테스트 먼저, 그다음 구현(D35). 취소 화면을 랜딩페이지 안에 둘지 별도 주소로 둘지 먼저 사용자 확인
- [ ] 3-10. 배포 주소에서 실제로 신청해 보고 curl로 오류 응답 확인. 신청 뒤 취소까지 해 보고, 취소한 자리가 돌아오는지와 남은 자리가 요청마다 다시 읽히는지(D31) 눈으로 확인

## 4일차 12-07(월): 다듬기와 README

- [ ] 4-1. 호버, 포커스(키보드로 폼 끝까지 이동), 움직임 줄이기 설정 존중
- [ ] 4-2. 접근성 점검(라벨, 대비, 오류 문구를 화면 읽기 프로그램이 읽는지)
- [ ] 4-3. README: 의도(대상, 톤, 주요 결정), API 설계, CI/CD, 실행 방법, 메모리 저장의 한계. 신청 받는 방식(D2)은 "API 설계"에, 검사와 자동화(D7, D8)는 "CI/CD"에, 스타일(D4)은 "주요 결정" 표에 한 줄로 넣는다. 다섯 항목 전체는 decisions.md 링크로
- [ ] 4-4. 면접 노트 정리

## 예비일 12-08(화)~12-09(수)

- 밀린 단계, 사용자 확인에서 나온 수정, 제출 메일
