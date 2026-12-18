import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { saveModule } from "../actions";
import { ModuleForm } from "../forms";

async function NewModule() {
  await requireAdmin("/admin/education/new");
  return (
    <ModuleForm
      action={saveModule.bind(null, null)}
      defaults={{ title: "", summary: "", objectives: "", audience: "", publish_status: "draft", sort_order: "0" }}
      cancelHref="/admin/education"
      submitLabel="모듈 만들기"
    />
  );
}

export default function NewModulePage() {
  return (
    <>
      <p className="text-sub font-medium text-primary-dark">교육 관리</p>
      <h1 className="text-h1 mt-1">새 모듈</h1>
      <div className="mt-6">
        <Suspense fallback={<p className="text-body text-muted">불러오는 중…</p>}>
          <NewModule />
        </Suspense>
      </div>
    </>
  );
}
