import { describe, expect, it } from "vitest";
import { SESSION_CARDS, seatStatus } from "../app/_components/landing/schedule-data";

describe("5구역 회차 카드의 자리 줄(design-landing.md 3장 5구역)", () => {
  it("신청 기간 안에 신청이 없으면 '이제 막 열렸어요'로 적고 막대는 비운다(이슈 #174)", () => {
    expect(seatStatus(30, "open")).toEqual({ text: "이제 막 열렸어요 · 남은 자리 30", percent: 0, full: false });
  });

  it.each(["notStarted", "closed"] as const)("신청 기간 밖(%s)에 신청이 없으면 '0명 신청'으로 적는다(D81)", (period) => {
    expect(seatStatus(30, period)).toEqual({ text: "0명 신청 · 남은 자리 30", percent: 0, full: false });
  });

  it("한 명이라도 신청하면 신청한 수로 적는다", () => {
    expect(seatStatus(29, "open")).toEqual({ text: "1명 신청 · 남은 자리 29", percent: (1 / 30) * 100, full: false });
  });

  it("신청이 있으면 신청한 수와 남은 자리를 함께 적는다", () => {
    expect(seatStatus(8, "open")).toEqual({ text: "22명 신청 · 남은 자리 8", percent: (22 / 30) * 100, full: false });
  });

  it("남은 자리가 0이면 마감으로 적고 막대를 끝까지 채운다", () => {
    expect(seatStatus(0, "open")).toEqual({ text: "30명 신청 · 마감", percent: 100, full: true });
  });

  it("세 회차 카드는 서버 회차 id와 같은 순서이고 날짜와 요일을 나눠 적는다", () => {
    expect(SESSION_CARDS.map((card) => [card.id, card.date, card.weekday])).toEqual([
      ["2027-01-09", "1월 9일", "토"],
      ["2027-01-16", "1월 16일", "토"],
      ["2027-01-23", "1월 23일", "토"],
    ]);
  });
});
