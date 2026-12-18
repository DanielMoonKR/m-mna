import "server-only";

import {
  CONTENT_COLUMNS,
  MODULE_COLUMNS,
  PROGRESS_COLUMNS,
  type EducationContent,
  type EducationModule,
  type Progress,
} from "@/lib/education";
import { UUID_RE } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";

function fail(what: string, code?: string): never {
  console.error(`${what} select failed`, code);
  throw new Error("교육 정보를 불러오지 못했어요.");
}

/** 게시된 모듈과 콘텐츠 목록 (RLS가 게시본만 돌려준다) */
export async function getPublishedModules(): Promise<{ module: EducationModule; contents: EducationContent[] }[]> {
  const supabase = await createClient();
  const [modules, contents] = await Promise.all([
    supabase.from("education_modules").select(MODULE_COLUMNS).order("sort_order").order("created_at"),
    supabase.from("education_contents").select(CONTENT_COLUMNS).order("sort_order").order("created_at"),
  ]);
  if (modules.error) fail("education_modules", modules.error.code);
  if (contents.error) fail("education_contents", contents.error.code);
  const all = (contents.data ?? []) as EducationContent[];
  return ((modules.data ?? []) as EducationModule[]).map((m) => ({
    module: m,
    contents: all.filter((c) => c.module_id === m.id),
  }));
}

export async function getModuleWithContents(moduleId: string) {
  if (!UUID_RE.test(moduleId)) return null;
  const supabase = await createClient();
  const { data: module, error } = await supabase.from("education_modules").select(MODULE_COLUMNS).eq("id", moduleId).maybeSingle();
  if (error) fail("education_modules", error.code);
  if (!module) return null;
  const { data: contents, error: cErr } = await supabase
    .from("education_contents")
    .select(CONTENT_COLUMNS)
    .eq("module_id", moduleId)
    .order("sort_order")
    .order("created_at");
  if (cErr) fail("education_contents", cErr.code);
  return { module: module as EducationModule, contents: (contents ?? []) as EducationContent[] };
}

/** 본인 진도 (콘텐츠 ID → 진도) */
export async function getProgressMap(contentIds?: string[]): Promise<Map<string, Progress>> {
  const supabase = await createClient();
  let q = supabase.from("education_progress").select(PROGRESS_COLUMNS);
  if (contentIds) {
    if (contentIds.length === 0) return new Map();
    q = q.in("content_id", contentIds);
  }
  const { data, error } = await q;
  if (error) fail("education_progress", error.code);
  return new Map(((data ?? []) as Progress[]).map((p) => [p.content_id, p]));
}

/** 홈 '교육 이어보기': 가장 최근에 손댄 진행 중 콘텐츠 */
export async function getContinueLearning(): Promise<{ content: EducationContent; moduleTitle: string } | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("education_progress")
    .select(`content_id, education_contents!inner(${CONTENT_COLUMNS}, education_modules!inner(title))`)
    .eq("status", "in_progress")
    .order("updated_at", { ascending: false })
    .limit(1);
  const row = data?.[0] as unknown as
    | { education_contents: EducationContent & { education_modules: { title: string } | { title: string }[] } }
    | undefined;
  if (!row) return null;
  const c = row.education_contents;
  const m = Array.isArray(c.education_modules) ? c.education_modules[0] : c.education_modules;
  return { content: c, moduleTitle: m?.title ?? "" };
}
