import { z } from "zod";
import { normalizePhone } from "./phone";
import { sanitizeText } from "./sanitize";

export const addWaitlistSchema = z.object({
  name: z.string().transform((value) => sanitizeText(value).trim()).pipe(z.string().min(2, "Enter the customer's full name").max(80)),
  phone: z
    .string()
    .refine((p) => normalizePhone(p) !== null, "Enter a valid phone number, e.g. +1 415 555 0142")
    .transform((p) => normalizePhone(p) as string),
  classId: z.string().uuid("Choose a class"),
});

export const listWaitlistQuery = z.object({
  q: z.string().trim().optional(),
  classId: z.string().uuid().optional(),
  status: z.enum(["WAITING", "NOTIFIED", "CLAIMED", "EXPIRED", "REMOVED"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export const listSmsQuery = z.object({
  status: z.enum(["QUEUED", "DELIVERED", "FAILED"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export const runJobSchema = z.object({ classId: z.string().uuid().optional() });
