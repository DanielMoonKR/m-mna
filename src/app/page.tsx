// Sprint 0 빈 시작 화면. 디자인 토큰이 적용되는지 확인하는 용도.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-[390px] flex-1 flex-col px-6 py-10">
      <p className="text-sub font-medium text-muted">mômna</p>
      <h1 className="text-h1 mt-1">MomFlow Pro</h1>
      <p className="text-body mt-3 text-muted">
        산전·산후 운동 전문가를 위한 회원 관리, 수업 설계, 회고 도구를 준비하고
        있어요.
      </p>

      <section className="mt-7 rounded-card border border-sand bg-surface p-4">
        <h2 className="text-section">준비 상태</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-full bg-sage-light px-3 py-1 text-sub font-medium text-sage-dark">
            앱 기반 준비 완료
          </span>
          <span className="rounded-full bg-coral-light px-3 py-1 text-sub font-medium text-coral-dark">
            베타 준비 중
          </span>
        </div>
      </section>

      <button
        type="button"
        disabled
        className="mt-7 h-12 rounded-button bg-sage-dark text-[15px] font-bold text-white disabled:opacity-90"
      >
        곧 시작합니다
      </button>

      <p className="text-caption mt-auto pt-10 text-muted">
        이 서비스의 건강 관련 정보는 참고용이며 의료 진단을 대체하지 않습니다.
      </p>
    </main>
  );
}
