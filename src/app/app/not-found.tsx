import { ButtonLink, Card } from "@/components/ui";

export default function AppNotFound() {
  return (
    <Card className="mt-6 text-center">
      <p className="text-section">찾을 수 없어요</p>
      <p className="text-sub mt-1.5 text-muted">삭제됐거나 볼 수 있는 권한이 없는 기록이에요.</p>
      <ButtonLink href="/app/members" variant="secondary" className="mt-4 w-full">회원 목록으로</ButtonLink>
    </Card>
  );
}
