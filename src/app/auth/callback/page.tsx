import type { Metadata } from "next";
import { CallbackHandler } from "./callback-handler";

export const metadata: Metadata = { title: "확인 중 | MomFlow Pro" };

export default function AuthCallbackPage() {
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-[420px] flex-1 flex-col px-6 py-10">
      <p className="text-section text-primary-dark">mômna</p>
      <div className="mt-8">
        <CallbackHandler />
      </div>
    </main>
  );
}
