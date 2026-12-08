import { useEffect, useSyncExternalStore } from "react";
import { SESSION_IDS, type SessionId } from "@/lib/applications/event";
import type { PeriodStatus } from "@/lib/applications/service";

// 5구역 카드와 6구역 폼이 함께 보는 "신청 기간과 남은 자리"(D67, D68, plan.md 3-12).
// 서버가 처음 그린 값은 캐시로 굳을 수 있어서, 브라우저가 GET /api/sessions로 한 번 더 읽는다.
// 두 구역은 서로 떨어진 서버 컴포넌트 안에 있어서, React 상태 대신 이 파일 안의 값 하나를 같이 본다.
//
// API는 두 번까지만 부른다. 페이지가 열릴 때 한 번, SESSION_FULL을 처음 받았을 때 한 번이다(plan.md 3-12).
// 불러오지 못하면 아무것도 바꾸지 않는다. 화면은 처음 그린 값을 그대로 둔다.
//
// 서버에서 그릴 때는 이 값을 바꾸지 않는다. 바꾸는 함수는 모두 브라우저의 useEffect와 클릭 뒤에서만 불린다.
// 서버는 늘 빈 값(EMPTY)을 읽으므로, 요청끼리 값이 섞이지 않는다.

export type Seats = { period: PeriodStatus; remaining: Record<SessionId, number> };

type State = {
  // API에서 받은 값. 아직 못 받았거나 받지 못했으면 null
  fetched: Seats | null;
  // 신청 API가 SESSION_FULL로 거절한 회차. API가 자리가 남았다고 해도 마감으로 둔다(D68).
  fullByServer: readonly SessionId[];
};

const EMPTY: State = { fetched: null, fullByServer: [] };
let state: State = EMPTY;
let started = false;
let refetched = false;
// 보낸 GET마다 번호를 붙인다. 응답은 보낸 순서대로 온다는 보장이 없어서, 이미 쓴 응답보다
// 먼저 보낸 요청의 응답이 늦게 오면 버린다(#140 AI 리뷰).
let lastSent = 0;
let lastApplied = 0;
const listeners = new Set<() => void>();

function setState(next: State) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const PERIODS: readonly PeriodStatus[] = ["notStarted", "open", "closed"];

// 응답 본문 { period, remaining }을 읽는다. 모양이 하나라도 다르면 null(처음 값을 둔다).
export function readSeats(body: unknown): Seats | null {
  if (typeof body !== "object" || body === null) return null;
  const { period, remaining } = body as Record<string, unknown>;
  if (!PERIODS.includes(period as PeriodStatus)) return null;
  if (typeof remaining !== "object" || remaining === null) return null;
  const seats = remaining as Record<string, unknown>;
  const valid = SESSION_IDS.every((id) => {
    const value = seats[id];
    return typeof value === "number" && Number.isInteger(value) && value >= 0;
  });
  if (!valid) return null;
  const picked = Object.fromEntries(SESSION_IDS.map((id) => [id, seats[id] as number])) as Record<SessionId, number>;
  return { period: period as PeriodStatus, remaining: picked };
}

async function load() {
  const order = ++lastSent;
  try {
    const response = await fetch("/api/sessions", { cache: "no-store" });
    if (response.status !== 200) return;
    const seats = readSeats(await response.json());
    if (!seats || order < lastApplied) return;
    lastApplied = order;
    setState({ ...state, fetched: seats });
  } catch {
    // 연결이 끊겼거나 본문이 JSON이 아니면 처음 그린 값을 둔다
  }
}

// 페이지가 열릴 때 부른다. 두 구역이 모두 불러도 요청은 한 번만 간다.
function startLoad() {
  if (started) return;
  started = true;
  void load();
}

// 신청 API가 SESSION_FULL을 돌려준 회차를 마감으로 바꾸고, 처음 한 번만 API를 다시 부른다(D68)
export function markSessionFull(id: SessionId) {
  if (!state.fullByServer.includes(id)) setState({ ...state, fullByServer: [...state.fullByServer, id] });
  if (refetched) return;
  refetched = true;
  void load();
}

// 테스트에서 화면마다 처음 상태로 돌린다
export function resetLiveSeats() {
  state = EMPTY;
  started = false;
  refetched = false;
  lastSent = 0;
  lastApplied = 0;
}

// 서버가 처음 그린 값(initial)을 받아, 지금 화면에 쓸 값을 돌려준다.
// API 값이 오면 그것을 쓰고, SESSION_FULL로 거절된 회차는 0으로 덮는다.
// 값이 바뀌어도 화면 읽기 프로그램에 알리지 않는다. 숫자가 조용히 바뀌는 것으로 충분하다(plan.md 3-12).
export function useLiveSeats(initial: Seats): Seats {
  const current = useSyncExternalStore(subscribe, () => state, () => EMPTY);
  useEffect(startLoad, []);

  const base = current.fetched ?? initial;
  if (current.fullByServer.length === 0) return base;
  const remaining = { ...base.remaining };
  for (const id of current.fullByServer) remaining[id] = 0;
  return { period: base.period, remaining };
}
