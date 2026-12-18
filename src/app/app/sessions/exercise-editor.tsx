"use client";

import { useState } from "react";
import { inputStyles } from "@/components/ui";
import { emptyExercise, EXERCISE_FIELDS, EXERCISE_MAX, type ExerciseDraft } from "@/lib/sessions";

type Row = ExerciseDraft & { key: string };

let counter = 0;
const newKey = () => `ex-${Date.now()}-${counter++}`;

const smallButton =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-box border border-sand bg-surface px-3 text-sub font-medium text-ink hover:bg-ivory disabled:opacity-40";

/**
 * 운동 항목 편집기 (추가·삭제·순서 바꾸기). 결과는 숨은 입력칸 name에 JSON으로 담는다.
 * 운동명·목적·선택 이유는 항상, 나머지(강도·큐잉·대체안)는 펼쳐서 적는다.
 */
export function ExerciseEditor({ name, initial, suggestions, max = EXERCISE_MAX, addLabel = "+ 운동 추가", emptyText }: {
  name: string;
  initial: ExerciseDraft[];
  suggestions: string[];
  max?: number;
  addLabel?: string;
  emptyText?: string;
}) {
  const [rows, setRows] = useState<Row[]>(() => initial.map((e) => ({ ...e, key: e.id ?? newKey() })));
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const listId = `${name}-names`;

  const update = (key: string, field: keyof ExerciseDraft, value: string) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  const move = (index: number, delta: number) =>
    setRows((rs) => {
      const next = [...rs];
      const [item] = next.splice(index, 1);
      next.splice(index + delta, 0, item);
      return next;
    });
  const remove = (key: string) => setRows((rs) => rs.filter((r) => r.key !== key));
  const add = () => {
    const key = newKey();
    setRows((rs) => [...rs, { ...emptyExercise(), key }]);
  };

  const serialized = JSON.stringify(
    rows.map((r) => {
      const rest: Partial<Row> = { ...r };
      delete rest.key;
      return rest;
    }),
  );

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name={name} value={serialized} />
      <datalist id={listId}>
        {suggestions.map((s) => <option key={s} value={s} />)}
      </datalist>

      {rows.length === 0 && emptyText && <p className="text-sub text-muted">{emptyText}</p>}

      <ol className="flex flex-col gap-3">
        {rows.map((row, index) => {
          const expanded = open.has(row.key) || Boolean(row.dosage_note || row.cueing_note || row.alternative_note);
          return (
            <li key={row.key} className="rounded-card border border-sand bg-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sub font-bold text-primary-dark">{index + 1}번 운동</span>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className={smallButton} aria-label={`${index + 1}번 운동 위로`}>↑</button>
                  <button type="button" onClick={() => move(index, 1)} disabled={index === rows.length - 1} className={smallButton} aria-label={`${index + 1}번 운동 아래로`}>↓</button>
                  <button type="button" onClick={() => remove(row.key)} className={`${smallButton} text-caution-dark`} aria-label={`${index + 1}번 운동 삭제`}>삭제</button>
                </div>
              </div>
              <div className="mt-3 flex flex-col gap-3">
                {EXERCISE_FIELDS.map((f) => {
                  const optionalField = f.key === "dosage_note" || f.key === "cueing_note" || f.key === "alternative_note";
                  if (optionalField && !expanded) return null;
                  const id = `${row.key}-${f.key}`;
                  return (
                    <div key={f.key} className="flex flex-col gap-1.5">
                      <label htmlFor={id} className="text-sub font-medium text-ink">{f.label}</label>
                      {f.key === "exercise_name" ? (
                        <input id={id} value={row[f.key]} maxLength={f.max} list={listId} autoComplete="off" onChange={(e) => update(row.key, f.key, e.target.value)} className={inputStyles} />
                      ) : (
                        <textarea id={id} value={row[f.key]} maxLength={f.max} rows={2} onChange={(e) => update(row.key, f.key, e.target.value)} className={`${inputStyles} py-3`} placeholder={"hint" in f ? f.hint : undefined} />
                      )}
                    </div>
                  );
                })}
                {!expanded && (
                  <button type="button" onClick={() => setOpen((s) => new Set(s).add(row.key))} className="inline-flex min-h-11 items-center self-start text-sub font-medium text-primary-dark">
                    + 강도·반복, 큐잉, 대체안 적기
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {rows.length < max && (
        <button type="button" onClick={add} className="inline-flex min-h-12 items-center justify-center rounded-button border border-dashed border-primary bg-surface text-[15px] font-bold text-primary-dark">
          {addLabel}
        </button>
      )}
    </div>
  );
}
