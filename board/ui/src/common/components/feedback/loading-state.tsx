export function LoadingState({ label = '화면을 불러오는 중입니다.' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto my-6 w-full max-w-5xl rounded-2xl border border-border bg-background p-6 sm:p-8"
    >
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <div aria-hidden="true" className="mt-4 grid gap-3 motion-safe:animate-pulse">
        {[0, 1, 2].map((row) => (
          <div key={row} className="h-10 rounded bg-secondary" />
        ))}
      </div>
    </div>
  )
}
