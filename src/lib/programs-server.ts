import "server-only";

import { PROGRAM_COLUMNS, readContent, type Program, type ProgramStatus, type ProgramVersion } from "@/lib/programs";
import { UUID_RE } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";

function fail(what: string, code?: string): never {
  console.error(`${what} select failed`, code);
  throw new Error("프로그램을 불러오지 못했어요.");
}

export type ProgramListItem = Program & { latest_version: number; exercise_count: number };

/** 본인 프로그램 목록 (RLS로 본인 것만). 최신 버전 번호와 운동 수를 함께 */
export async function listPrograms(status: ProgramStatus): Promise<ProgramListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("programs")
    .select(`${PROGRAM_COLUMNS}, program_versions(version_no, content_json)`)
    .eq("status", status)
    .order("updated_at", { ascending: false })
    .limit(200);
  if (error) fail("programs", error.code);
  return (data ?? []).map((row) => {
    const { program_versions, ...program } = row as typeof row & { program_versions: unknown };
    const versions = (program_versions ?? []) as { version_no: number; content_json: unknown }[];
    const latest = versions.reduce<{ version_no: number; content_json: unknown } | null>(
      (a, v) => (!a || v.version_no > a.version_no ? v : a),
      null,
    );
    return {
      ...(program as Program),
      latest_version: latest?.version_no ?? 0,
      exercise_count: latest ? readContent(latest.content_json).exercises.length : 0,
    };
  });
}

/** 프로그램 하나와 모든 버전(최신 먼저). 없거나 남의 것이면 null */
export async function getProgram(id: string): Promise<{ program: Program; versions: ProgramVersion[] } | null> {
  if (!UUID_RE.test(id)) return null;
  const supabase = await createClient();
  const { data: program, error } = await supabase.from("programs").select(PROGRAM_COLUMNS).eq("id", id).maybeSingle();
  if (error) fail("programs", error.code);
  if (!program) return null;
  const { data: versions, error: vError } = await supabase
    .from("program_versions")
    .select("id, version_no, content_json, change_note, created_at")
    .eq("program_id", id)
    .order("version_no", { ascending: false });
  if (vError) fail("program_versions", vError.code);
  return {
    program: program as Program,
    versions: (versions ?? []).map((v) => ({
      id: v.id as string,
      version_no: v.version_no as number,
      content: readContent(v.content_json),
      change_note: v.change_note as string | null,
      created_at: v.created_at as string,
    })),
  };
}

/** 새 수업에서 고를 수 있는 사용 중 프로그램 */
export async function getProgramOptions(): Promise<{ id: string; title: string }[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("programs")
    .select("id, title")
    .eq("status", "active")
    .order("title")
    .limit(200);
  return (data ?? []) as { id: string; title: string }[];
}
