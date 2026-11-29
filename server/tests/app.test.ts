import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { TwilioMockProvider } from "../src/sms/twilioMock";

// Validation and routing run before any DB access, so a stub client is enough here.
const app = createApp({ db: {} as never, provider: new TwilioMockProvider() });

describe("API surface", () => {
  it("GET /api/health", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("POST /api/waitlist rejects an invalid body with field errors", async () => {
    const res = await request(app).post("/api/waitlist").send({ name: "M", phone: "12" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(Object.keys(res.body.error.details)).toEqual(expect.arrayContaining(["name", "phone", "classId"]));
  });

  it("GET /api/waitlist rejects a bad status filter", async () => {
    const res = await request(app).get("/api/waitlist?status=BOGUS");
    expect(res.status).toBe(400);
  });

  it("POST /api/jobs/run rejects a malformed classId", async () => {
    const res = await request(app).post("/api/jobs/run").send({ classId: "nope" });
    expect(res.status).toBe(400);
  });

  it("unknown API routes return a JSON 404", async () => {
    const res = await request(app).get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});
