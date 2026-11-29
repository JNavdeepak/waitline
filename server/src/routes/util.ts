import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { PrismaClient } from "@prisma/client";
import type { SmsProvider } from "../sms/provider";

export interface Deps {
  db: PrismaClient;
  provider: SmsProvider;
  smsMaxAttempts?: number;
  studioTz?: string;
}

/** Forwards rejected promises to Express's error handler (Express 4 doesn't do it). */
export const ah =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => void fn(req, res, next).catch(next);
