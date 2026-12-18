import Link from "next/link";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-[420px] flex-1 flex-col px-6 py-10">
      <Link href="/" className="flex items-baseline gap-2">
        <span className="text-section text-primary-dark">mômna</span>
        <span className="text-sub font-medium text-muted">MomFlow Pro</span>
      </Link>
      <div className="mt-8 flex flex-1 flex-col">{children}</div>
    </main>
  );
}
