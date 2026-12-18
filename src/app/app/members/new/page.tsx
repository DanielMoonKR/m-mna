import type { Metadata } from "next";
import { Suspense } from "react";
import { requireActiveExpert } from "@/lib/auth";
import { todayInKorea, type MemberFormValues } from "@/lib/members";
import { createMember } from "../actions";
import { MemberForm } from "../member-form";

export const metadata: Metadata = { title: "회원 추가 | MomFlow Pro" };

async function NewMember() {
  await requireActiveExpert("/app/members/new");
  const today = todayInKorea();
  const defaults: MemberFormValues = {
    displayName: "",
    stage: "",
    pregnancyWeek: "",
    postpartumMonth: "",
    goals: "",
    exerciseHistory: "",
    memberNotes: "",
    coachNotes: "",
    generalConsent: false,
    generalConsentDate: today,
    generalConsentMethod: "",
    healthConsent: false,
    healthConsentDate: today,
    healthConsentMethod: "",
  };
  return <MemberForm action={createMember} defaults={defaults} submitLabel="회원 저장" cancelHref="/app/members" />;
}

export default function NewMemberPage() {
  return (
    <>
      <p className="text-sub font-medium text-primary-dark">회원</p>
      <h1 className="text-h1 mt-1">회원 추가</h1>
      <p className="text-body mt-2 text-muted">수업 준비에 필요한 최소한의 정보만 적어 주세요.</p>
      <div className="mt-7">
        <Suspense fallback={<p className="text-body text-muted">불러오는 중…</p>}>
          <NewMember />
        </Suspense>
      </div>
    </>
  );
}
