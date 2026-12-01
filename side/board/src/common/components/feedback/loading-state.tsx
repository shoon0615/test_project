export function LoadingState({ label = '화면을 불러오는 중입니다.' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="mx-auto w-full max-w-5xl p-6">
      <p>{label}</p>
      <div aria-hidden="true" className="mt-4 grid gap-3 motion-safe:animate-pulse">
        {[0, 1, 2].map((row) => (
          <div key={row} className="h-10 rounded bg-secondary" />
        ))}
      </div>
    </div>
  )
}
