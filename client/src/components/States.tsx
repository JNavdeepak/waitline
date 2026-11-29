import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { EMPTY_STATE_MESSAGE, LOADING_MESSAGE } from "../lib/uiMessages";

export const Skeleton = ({ rows = 6 }: { rows?: number }) => (
  <div className="card grid gap-u p-u" role="status" aria-label={LOADING_MESSAGE} aria-busy="true">
    <span className="sr-only">{LOADING_MESSAGE}</span>
    {Array.from({ length: rows }, (_, i) => <div key={i} className="h-8 animate-pulse rounded bg-soft" />)}
  </div>
);

export const EmptyState = ({ title, text, action }: { title: string; text: string; action?: ReactNode }) => (
  <div className="px-u py-16 text-center">
    <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-accent/10 font-mono text-2xl text-accent" aria-hidden>∅</div>
    <h2 className="mt-u text-lg">{title}</h2>
    <p className="mt-1 text-mute">{EMPTY_STATE_MESSAGE}</p>
    <p className="mb-u mt-1 text-mute">{text}</p>
    {action}
  </div>
);

export const ErrorState = ({ message, onRetry, busy = false }: { message: string; onRetry: () => void; busy?: boolean }) => (
  <div role="alert" className="px-u py-16 text-center">
    <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-danger/10 text-2xl text-danger" aria-hidden>!</div>
    <h2 className="mt-u text-lg">Couldn’t load this page</h2>
    <p className="mb-u mt-1 text-mute">{message}</p>
    <button className="btn" disabled={busy} aria-busy={busy} onClick={onRetry}>{busy ? "Retrying…" : "Try again"}</button>
  </div>
);

/** Renders skeleton → error → empty → content for any query, so each page only writes the happy path. */
export function QueryState<T>({ q, isEmpty, empty, children }: { q: UseQueryResult<T>; isEmpty?: (d: T) => boolean; empty?: ReactNode; children: (d: T) => ReactNode }) {
  if (q.isPending) return <Skeleton />;
  if (q.isError) return <div className="card"><ErrorState message={q.error.message} onRetry={() => void q.refetch()} busy={q.isFetching} /></div>;
  if (isEmpty?.(q.data)) return <div className="card">{empty}</div>;
  return <>{children(q.data)}</>;
}
