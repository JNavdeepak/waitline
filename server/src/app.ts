import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { HttpError } from "./lib/errors";
import { classesRouter } from "./routes/classes";
import { dashboardRouter } from "./routes/dashboard";
import { jobsRouter, notificationsRouter } from "./routes/notifications";
import type { Deps } from "./routes/util";
import { waitlistRouter } from "./routes/waitlist";

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request", details: err.flatten().fieldErrors } });
  } else if (err instanceof HttpError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
  } else {
    console.error(err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } });
  }
};

export function createApp(deps: Deps & { corsOrigin?: string }) {
  const app = express();
  app.use(cors({ origin: deps.corsOrigin ?? true }));
  app.use(express.json());

  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.use("/api/dashboard", dashboardRouter(deps));
  app.use("/api/classes", classesRouter(deps));
  app.use("/api/waitlist", waitlistRouter(deps));
  app.use("/api/notifications", notificationsRouter(deps));
  app.use("/api/jobs", jobsRouter(deps));

  app.use("/api", (_req, res) => res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } }));
  app.use(errorHandler);
  return app;
}
