import type { StoredPost } from '@/domain/posts/model'
import { formatPostTimestamp } from '@/domain/posts/format-date'
import { visibilityLabels } from '../visibility'
import { History, ClipboardList } from 'lucide-react'

export function AdminModerationHistory({ history }: { history: StoredPost['moderationHistory'] }) {
  return (
    <section aria-label="운영 기록" className="grid gap-5">
      <div className="flex items-center gap-2">
        <History className="size-5 text-slate-500" aria-hidden="true" />
        <h2 className="text-base font-bold">운영 기록</h2>
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">
          {history.length}
        </span>
      </div>
      {history.length ? (
        <ol className="grid gap-5">
          {[...history].reverse().map((event) => (
            <li key={event.id} className="border-l-2 border-emerald-200 pl-5">
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                <span className="text-emerald-800">{visibilityLabels[event.visibility]}</span>
                <span>{event.actor}</span>
                <time dateTime={event.createdAt} title={event.createdAt}>
                  <span className="text-xs font-normal text-slate-400">
                    {formatPostTimestamp(event.createdAt)} · KST
                  </span>
                </time>
              </p>
              <p className="mt-2 whitespace-pre-wrap wrap-anywhere text-sm leading-7 text-slate-600">
                {event.reason}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center">
          <ClipboardList className="mx-auto mb-3 size-8 text-slate-300" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-500">운영 기록이 없습니다.</p>
          <p className="mt-1 text-xs text-slate-400">
            숨김·복구를 처리하면 이곳에 이력이 표시됩니다.
          </p>
        </div>
      )}
    </section>
  )
}
