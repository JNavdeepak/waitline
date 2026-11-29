import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "../components/Toast";
import { logSuccessfulInteraction } from "./analytics";
import { api } from "./api";
import type { ClassDto, JobDto, SmsDto } from "./types";

/** Every mutation refreshes all queries: the screens are small and the data changes together. */
function useAction<V, R>(fn: (v: V) => Promise<R>, onOk: (r: R, v: V) => string, kind: (r: R) => "success" | "error" = () => "success") {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: fn,
    onSuccess: (r, v) => {
      const resultKind = kind(r);
      toast(onOk(r, v), resultKind);
      logSuccessfulInteraction(resultKind === "success");
      void qc.invalidateQueries();
    },
    onError: (e: Error) => toast(e.message, "error"),
  });
}

export const useRunJob = () =>
  useAction((classId?: string) => api.post<JobDto>("/jobs/run", { classId }),
    (j) => `${j.jobNumber}: ${j.sent} sent, ${j.failed} failed`,
    (j) => (j.failed > 0 && j.sent === 0 ? "error" : "success"));

export const useRetrySms = () =>
  useAction((id: string) => api.post<SmsDto>(`/notifications/${id}/retry`),
    (s) => (s.status === "DELIVERED" ? "Message delivered" : `Retry failed: ${s.lastError ?? "unknown error"}`),
    (s) => (s.status === "DELIVERED" ? "success" : "error"));

export const useRemoveEntry = () => useAction((id: string) => api.del(`/waitlist/${id}`), () => "Removed from waitlist");

export const useReleaseSeat = () =>
  useAction((id: string) => api.post<ClassDto>(`/classes/${id}/release-seat`), (c) => `${c.name} now has ${c.available} open seat${c.available === 1 ? "" : "s"}`);
