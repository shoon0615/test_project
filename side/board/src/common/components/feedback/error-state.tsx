'use client'

export type RouteErrorProps = { error: Error & { digest?: string }; retry: () => void }

/** 내부 오류 메시지를 노출하지 않고 재조회와 안전한 복귀 경로를 제공합니다. */
export function ErrorState({ retry, href = '/' }: { retry: () => void; href?: string }) {
  return (
    <main>
      <h1>화면을 불러오지 못했습니다</h1>
      <p role="alert">잠시 후 다시 시도해 주세요.</p>
      <button type="button" onClick={retry}>
        다시 시도
      </button>
      {' · '}
      <a href={href}>목록으로</a>
    </main>
  )
}
