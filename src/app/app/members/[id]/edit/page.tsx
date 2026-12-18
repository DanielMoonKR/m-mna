import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireActiveExpert } from "@/lib/auth";
import { memberToFormValues } from "@/lib/members";
import { getMember } from "@/lib/members-server";
import { updateMember } from "../../actions";
import { MemberForm } from "../../member-form";

export const metadata: Metadata = { title: "회원 정보 수정 | MomFlow Pro" };

async function EditMember({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireActiveExpert(`/app/members/${id}/edit`);
  const member = await getMember(id);
  if (!member) notFound();

  return (
    <>
      <h1 className="text-h1 mt-1">{member.display_name_or_code}</h1>
      <div className="mt-7">
        <MemberForm
          action={updateMember.bind(null, member.id)}
          defaults={memberToFormValues(member)}
          submitLabel="변경 저장"
          cancelHref={`/app/members/${member.id}`}
        />
      </div>
    </>
  );
}

export default function EditMemberPage({ params }: PageProps<"/app/members/[id]/edit">) {
  return (
    <>
      <p className="text-sub font-medium text-primary-dark">회원 정보 수정</p>
      <Suspense fallback={<p className="text-body mt-2 text-muted">불러오는 중…</p>}>
        <EditMember params={params} />
      </Suspense>
    </>
  );
}
