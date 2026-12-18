// 공통 화면 요소. 색상은 globals.css 토큰 클래스만 쓴다 (docs/DESIGN_SYSTEM.md).
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const buttonBase =
  "inline-flex min-h-12 items-center justify-center rounded-button px-5 text-[15px] font-bold transition-opacity disabled:opacity-60";

export const buttonStyles = {
  primary: `${buttonBase} bg-primary text-white hover:bg-primary-dark`,
  secondary: `${buttonBase} border border-sand bg-surface text-ink hover:bg-ivory`,
};

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: keyof typeof buttonStyles }) {
  return <Link className={`${buttonStyles[variant]} ${className}`} {...props} />;
}

export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`rounded-card border border-sand bg-surface p-4 ${className}`}>{children}</div>
  );
}

export function Chip({ tone = "stage", children }: { tone?: "stage" | "caution"; children: ReactNode }) {
  const cls =
    tone === "stage" ? "bg-primary-light text-primary-dark" : "bg-caution-light text-caution-dark";
  return (
    <span className={`inline-flex shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-sub font-medium ${cls}`}>
      {children}
    </span>
  );
}

export const inputStyles =
  "block min-h-12 w-full rounded-box border border-sand bg-surface px-3 text-body text-ink placeholder:text-muted focus:border-primary-dark focus:outline-none focus:ring-2 focus:ring-primary-light";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  optional,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sub font-medium text-ink">
        {label}
        {optional && <span className="ml-1 text-muted">(선택)</span>}
      </label>
      {children}
      {hint && !error && <p className="text-caption text-muted">{hint}</p>}
      {error && (
        <p className="text-caption text-caution-dark" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** 폼 결과 안내. 성공은 다홍(primary), 오류는 앰버(caution) */
export function FormMessage({ tone, children }: { tone: "success" | "error"; children: ReactNode }) {
  const cls =
    tone === "success" ? "bg-primary-light text-primary-dark" : "bg-caution-light text-caution-dark";
  return (
    <p className={`rounded-box px-4 py-3 text-sub font-medium ${cls}`} role={tone === "error" ? "alert" : "status"}>
      {children}
    </p>
  );
}

export function Checkbox({
  name,
  id,
  children,
  defaultChecked,
}: {
  name: string;
  id: string;
  children: ReactNode;
  defaultChecked?: boolean;
}) {
  return (
    <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
      <input
        id={id}
        name={name}
        type="checkbox"
        defaultChecked={defaultChecked}
        className="mt-0.5 size-5 shrink-0 accent-primary-dark"
      />
      <span className="text-sub text-ink">{children}</span>
    </label>
  );
}

export const HEALTH_DISCLAIMER =
  "이 서비스의 건강 관련 정보는 참고용이며 의료 진단을 대체하지 않습니다.";
