// 신청 폼(3-6)과 신청 취소 화면(3-9)이 함께 쓰는 요청 보내기.

// 응답을 이만큼 기다린 뒤에도 오지 않으면 "응답을 받지 못함"으로 본다(D49, plan.md 3-6).
// 아직 재 보지 않고 둔 값이다. 3-10에서 신청과 취소를 각각 세 번 재 본 뒤 고친다.
export const RESPONSE_WAIT_MS = 10_000;

// 서버가 돌려준 것(상태 코드와 본문), 또는 응답을 받지 못함(연결 끊김, 응답을 읽지 못함)
export type Reply = { kind: "response"; status: number; body: unknown } | { kind: "noResponse" };

// JSON을 POST로 보낸다. RESPONSE_WAIT_MS가 지나도 응답이 없으면 onWaitTooLong을 한 번 부른다.
// 그래도 요청은 끊지 않는다. 서버에서는 이미 처리됐을 수 있어서, 늦게 온 응답도 화면이 받아 쓸 수 있게 한다(D49).
export async function postJson(url: string, body: unknown, onWaitTooLong: () => void): Promise<Reply> {
  const timer = setTimeout(onWaitTooLong, RESPONSE_WAIT_MS);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json: unknown = await response.json();
    return { kind: "response", status: response.status, body: json };
  } catch {
    return { kind: "noResponse" };
  } finally {
    clearTimeout(timer);
  }
}
