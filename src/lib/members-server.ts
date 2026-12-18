import "server-only";

import { createClient } from "@/lib/supabase/server";
import { MEMBER_COLUMNS, type Member } from "@/lib/members";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 본인 회원 한 명. 없거나 남의 회원이면(RLS) null */
export async function getMember(id: string): Promise<Member | null> {
  if (!UUID_RE.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("members").select(MEMBER_COLUMNS).eq("id", id).maybeSingle();
  if (error) {
    console.error("members select failed", error.code);
    throw new Error("회원 정보를 불러오지 못했어요.");
  }
  return (data as Member | null) ?? null;
}
