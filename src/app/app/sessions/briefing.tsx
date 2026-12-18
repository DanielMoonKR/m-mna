import Link from "next/link";
import { Card, Chip } from "@/components/ui";
import { formatDate, stageText } from "@/lib/members";
import type { PreviousReflection, SessionMember } from "@/lib/sessions-server";

/** 수업 전 브리핑: 회원 맥락 + 지난 회고의 다음 수업 확인사항 (REF-02) */
export function MemberBriefing({ member, previous }: { member: SessionMember; previous: PreviousReflection | null }) {
  const next = previous
    ? ([
        ["다음 수업에서 확인할 것", previous.check_next_time],
        ["유지할 것", previous.keep_next_time],
        ["조정할 것", previous.change_next_time],
      ] as const).filter(([, v]) => v)
    : [];

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <Link href={`/app/members/${member.id}`} className="truncate text-[16px] font-bold text-ink hover:underline">
          {member.display_name_or_code}
        </Link>
        <Chip>{stageText(member)}</Chip>
      </div>
      {member.goals && <p className="text-sub"><span className="font-medium text-muted">목표 · </span>{member.goals}</p>}
      {member.member_reported_notes && (
        <p className="text-sub"><span className="font-medium text-muted">회원이 말한 불편감 · </span>{member.member_reported_notes}</p>
      )}
      {next.length > 0 && (
        <div className="rounded-box bg-ivory p-3">
          <p className="text-caption font-medium text-primary-dark">지난 회고 ({formatDate(previous!.session_date)})</p>
          <dl className="mt-1.5 flex flex-col gap-1.5">
            {next.map(([label, value]) => (
              <div key={label}>
                <dt className="text-caption font-medium text-muted">{label}</dt>
                <dd className="text-sub whitespace-pre-wrap break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      <p className="text-caption text-muted">지난 기록은 참고용이에요. 오늘 컨디션은 회원에게 다시 확인해 주세요.</p>
    </Card>
  );
}
