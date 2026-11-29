import { PrismaClient } from "@prisma/client";
import { createApp } from "./app";
import { PrismaJobStore } from "./engine/prismaStore";
import { runNotificationJob } from "./engine/notificationEngine";
import { TwilioMockProvider, defaultMockRules } from "./sms/twilioMock";

const db = new PrismaClient();
const provider = new TwilioMockProvider({ rules: defaultMockRules, latencyMs: 150 });
const smsMaxAttempts = Number(process.env.SMS_MAX_ATTEMPTS ?? 3);
const studioTz = process.env.STUDIO_TZ ?? "UTC";

const app = createApp({ db, provider, smsMaxAttempts, studioTz, corsOrigin: process.env.CORS_ORIGIN });
const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => console.log(`Waitline API on http://localhost:${port} (Twilio mock)`));

// Optional built-in scheduler for the demo. Use a real cron/queue in production.
const every = Number(process.env.JOB_INTERVAL_MS ?? 0);
if (every > 0) {
  const engine = { store: new PrismaJobStore(db), provider };
  setInterval(() => {
    runNotificationJob(engine, { trigger: "SCHEDULED", maxAttempts: smsMaxAttempts, backoffMs: 250, timeZone: studioTz }).catch(console.error);
  }, every);
}
