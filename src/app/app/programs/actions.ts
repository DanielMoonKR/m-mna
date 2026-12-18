"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentExpert } from "@/lib/auth";
import {
  CHANGE_NOTE_MAX,
  parseTags,
  PROGRAM_COLUMNS,
  PURPOSE_MAX,
  readContent,
  sameExercises,
  TITLE_MAX,
  toContent,
  type Program,
  type ProgramContent,
} from "@/lib/programs";
import { nullIfEmpty, parseExercises, UUID_RE } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";

export type FormState = {
  status: "idle" | "error";
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
  attempt?: number;
};
export type ActionState = { status: "idle" | "error"; message?: string };

type Supabase = Awaited<ReturnType<typeof createClient>>;

const SAVE_FAILED = "저장하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.";

function err(prev: FormState, message: string, extra: Partial<FormState> = {}): FormState {
  return { status: "error", message, attempt: (prev.attempt ?? 0) + 1, ...extra };
}

async function activeExpertOrRedirect(next: string) {
  const expert = await getCurrentExpert();
  if (!expert) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (expert.status !== "active") redirect("/app");
  return expert;
}

/** 감사 기록: 행동과 ID만 (프로그램 내용은 넣지 않는다) */
async function audit(supabase: Supabase, action: string, entityId: string) {
  const { error } = await supabase
    .from("audit_events")
    .insert({ action, entity_type: "programs", entity_id: entityId, metadata_minimal: {} });
  if (error) console.error("audit insert failed", action, error.code);
}

function done(path: string): never {
  revalidatePath("/app", "layout");
  redirect(path);
}

/** 다음 버전 번호로 버전을 추가한다. 동시에 저장해 번호가 겹치면 한 번 더 시도 */
async function addVersion(supabase: Supabase, programId: string, content: ProgramContent, note: string | null): Promise<number | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data: last, error: readError } = await supabase
      .from("program_versions")
      .select("version_no")
      .eq("program_id", programId)
      .order("version_no", { ascending: false })
      .limit(1);
    if (readError) return null;
    const next = (last?.[0]?.version_no ?? 0) + 1;
    const { error } = await supabase
      .from("program_versions")
      .insert({ program_id: programId, version_no: next, content_json: content, change_note: note });
    if (!error) return next;
    if (error.code !== "23505") {
      console.error("program_versions insert failed", error.code);
      return null;
    }
  }
  return null;
}

// ---------------------------------------------------------------------
// 저장: 새 프로그램이면 1버전, 기존이면 바뀐 내용으로 새 버전 (PROG-01·02)
// ---------------------------------------------------------------------
export async function saveProgram(programId: string | null, prev: FormState, formData: FormData): Promise<FormState> {
  if (programId !== null && !UUID_RE.test(programId)) redirect("/app/programs");
  await activeExpertOrRedirect(programId ? `/app/programs/${programId}/edit` : "/app/programs/new");

  const values: Record<string, string> = {
    title: String(formData.get("title") ?? "").trim(),
    purpose: String(formData.get("purpose") ?? "").trim(),
    tags: String(formData.get("tags") ?? "").trim(),
    changeNote: String(formData.get("changeNote") ?? "").trim(),
    exercises: String(formData.get("exercises") ?? "[]"),
  };
  const errors: Record<string, string> = {};
  if (!values.title) errors.title = "프로그램 이름을 적어 주세요.";
  else if (values.title.length > TITLE_MAX) errors.title = `${TITLE_MAX}자 이내로 적어 주세요.`;
  if (values.purpose.length > PURPOSE_MAX) errors.purpose = `${PURPOSE_MAX.toLocaleString()}자 이내로 적어 주세요.`;
  if (values.changeNote.length > CHANGE_NOTE_MAX) errors.changeNote = `${CHANGE_NOTE_MAX.toLocaleString()}자 이내로 적어 주세요.`;
  const tags = parseTags(values.tags);
  if (!tags.ok) errors.tags = tags.message;
  const parsed = parseExercises(values.exercises);
  if (!parsed.ok) errors.exercises = parsed.message;
  else if (parsed.items.length === 0) errors.exercises = "운동을 하나 이상 넣어 주세요.";
  if (Object.keys(errors).length > 0 || !tags.ok || !parsed.ok) {
    return err(prev, "입력한 내용을 확인해 주세요.", { errors, values });
  }

  const meta = { title: values.title, purpose: nullIfEmpty(values.purpose), audience_tags: tags.tags };
  const content = toContent(parsed.items, meta);
  const supabase = await createClient();

  if (programId === null) {
    const { data, error } = await supabase.from("programs").insert(meta).select("id").single();
    if (error || !data) {
      console.error("programs insert failed", error?.code);
      return err(prev, SAVE_FAILED, { values });
    }
    const version = await addVersion(supabase, data.id, content, nullIfEmpty(values.changeNote) ?? "처음 저장");
    if (!version) {
      // 버전 없는 빈 프로그램이 남지 않도록 지운다
      await supabase.from("programs").delete().eq("id", data.id);
      return err(prev, SAVE_FAILED, { values });
    }
    await audit(supabase, "program_created", data.id);
    done(`/app/programs/${data.id}?saved=created`);
  }

  const { data: current, error: readError } = await supabase
    .from("programs")
    .select(PROGRAM_COLUMNS)
    .eq("id", programId)
    .maybeSingle();
  if (readError) return err(prev, SAVE_FAILED, { values });
  if (!current) return err(prev, "프로그램을 찾을 수 없어요.", { values });
  const program = current as Program;

  const { data: latestRows } = await supabase
    .from("program_versions")
    .select("content_json")
    .eq("program_id", programId)
    .order("version_no", { ascending: false })
    .limit(1);
  const latest = latestRows?.[0] ? readContent(latestRows[0].content_json) : { exercises: [] };

  const metaChanged =
    program.title !== meta.title ||
    (program.purpose ?? null) !== meta.purpose ||
    program.audience_tags.join("\u0000") !== meta.audience_tags.join("\u0000");
  const exercisesChanged = !sameExercises(latest.exercises, content.exercises);
  if (!metaChanged && !exercisesChanged) done(`/app/programs/${programId}?saved=nochange`);

  if (metaChanged) {
    const { error } = await supabase.from("programs").update(meta).eq("id", programId);
    if (error) {
      console.error("programs update failed", error.code);
      return err(prev, SAVE_FAILED, { values });
    }
  }
  const version = await addVersion(supabase, programId, content, nullIfEmpty(values.changeNote));
  if (!version) return err(prev, SAVE_FAILED, { values });
  if (!metaChanged) {
    // 운동만 바뀌어도 목록에서 최근 수정 순으로 올라오게 한다
    await supabase.from("programs").update({ title: program.title }).eq("id", programId);
  }
  await audit(supabase, "program_version_added", programId);
  done(`/app/programs/${programId}?saved=version`);
}

// ---------------------------------------------------------------------
// 복제: 최신 버전을 새 프로그램의 1버전으로
// ---------------------------------------------------------------------
export async function copyProgram(programId: string, prev: ActionState): Promise<ActionState> {
  if (!UUID_RE.test(programId)) redirect("/app/programs");
  await activeExpertOrRedirect(`/app/programs/${programId}`);
  void prev;
  const supabase = await createClient();
  const { data: src } = await supabase.from("programs").select(PROGRAM_COLUMNS).eq("id", programId).maybeSingle();
  if (!src) return { status: "error", message: "프로그램을 찾을 수 없어요." };
  const program = src as Program;
  const { data: latestRows } = await supabase
    .from("program_versions")
    .select("version_no, content_json")
    .eq("program_id", programId)
    .order("version_no", { ascending: false })
    .limit(1);
  const latest = latestRows?.[0];
  if (!latest) return { status: "error", message: "복제할 버전이 없어요." };

  const suffix = " (복사본)";
  const title = program.title.slice(0, 100 - suffix.length) + suffix;
  const meta = { title, purpose: program.purpose, audience_tags: program.audience_tags };
  const { data, error } = await supabase.from("programs").insert(meta).select("id").single();
  if (error || !data) {
    console.error("programs copy insert failed", error?.code);
    return { status: "error", message: SAVE_FAILED };
  }
  const content = { ...readContent(latest.content_json), ...meta };
  const note = `「${program.title}」 ${latest.version_no}버전에서 복제`.slice(0, 1000);
  if (!(await addVersion(supabase, data.id, content, note))) {
    await supabase.from("programs").delete().eq("id", data.id);
    return { status: "error", message: SAVE_FAILED };
  }
  await audit(supabase, "program_copied", data.id);
  done(`/app/programs/${data.id}?saved=copied`);
}

// ---------------------------------------------------------------------
// 보관 / 다시 사용
// ---------------------------------------------------------------------
export async function setProgramStatus(programId: string, status: "active" | "archived"): Promise<ActionState> {
  if (!UUID_RE.test(programId)) redirect("/app/programs");
  await activeExpertOrRedirect(`/app/programs/${programId}`);
  const supabase = await createClient();
  const { data, error } = await supabase.from("programs").update({ status }).eq("id", programId).select("id");
  if (error || !data?.length) {
    console.error("programs status update failed", error?.code);
    return { status: "error", message: SAVE_FAILED };
  }
  await audit(supabase, status === "archived" ? "program_archived" : "program_restored", programId);
  done(`/app/programs/${programId}?saved=${status}`);
}

// ---------------------------------------------------------------------
// 삭제 (모든 버전 함께, 이미 만든 수업은 그대로)
// ---------------------------------------------------------------------
export async function deleteProgram(programId: string, prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!UUID_RE.test(programId)) redirect("/app/programs");
  await activeExpertOrRedirect(`/app/programs/${programId}`);
  void prev;
  if (formData.get("confirm") !== "delete") return { status: "error", message: "삭제를 확인해 주세요." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("programs").delete().eq("id", programId).select("id");
  if (error || !data?.length) {
    console.error("programs delete failed", error?.code);
    return { status: "error", message: "삭제하지 못했어요. 다시 시도해 주세요." };
  }
  await audit(supabase, "program_deleted", programId);
  done("/app/programs?saved=deleted");
}
