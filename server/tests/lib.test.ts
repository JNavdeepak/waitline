import { describe, expect, it } from "vitest";
import { deriveClassStatus } from "../src/lib/classStatus";
import { normalizePhone } from "../src/lib/phone";
import { addWaitlistSchema } from "../src/lib/schemas";

describe("normalizePhone", () => {
  it.each([
    ["(415) 555-0142", "+14155550142"],
    ["+1 415 555 0142", "+14155550142"],
    ["+44 20 7946 0958", "+442079460958"],
  ])("%s -> %s", (input, out) => expect(normalizePhone(input)).toBe(out));
  it.each(["", "12345", "abc", "+1234567890123456"])("rejects %j", (input) => expect(normalizePhone(input)).toBeNull());
  it.each(["abc4155550142", "4155550142<script>", "415/555/0142"])("rejects malformed phone input %j", (input) => expect(normalizePhone(input)).toBeNull());
});

describe("addWaitlistSchema", () => {
  const classId = "3f0b3c1e-5b2e-4f43-9d60-2f6a1d7f3a11";
  it("normalises the phone", () => {
    expect(addWaitlistSchema.parse({ name: " Maya Okafor ", phone: "415-555-0142", classId })).toEqual({ name: "Maya Okafor", phone: "+14155550142", classId });
  });
  it("strips markup and control characters from names before persistence", () => {
    expect(addWaitlistSchema.parse({ name: '<script>alert("x")</script> Maya' + String.fromCharCode(0), phone: "415-555-0142", classId }).name).toBe('alert("x") Maya');
  });
  it("reports field errors", () => {
    const r = addWaitlistSchema.safeParse({ name: "M", phone: "12", classId: "x" });
    expect(r.success).toBe(false);
    if (!r.success) expect(Object.keys(r.error.flatten().fieldErrors).sort()).toEqual(["classId", "name", "phone"]);
  });
});

describe("deriveClassStatus", () => {
  it.each([
    [{ cancelled: true, capacity: 10, booked: 0, waiting: 0 }, "CANCELLED"],
    [{ cancelled: false, capacity: 10, booked: 10, waiting: 4 }, "FULL"],
    [{ cancelled: false, capacity: 10, booked: 9, waiting: 4 }, "SEAT_OPEN"],
    [{ cancelled: false, capacity: 10, booked: 9, waiting: 0 }, "OPEN"],
  ])("%j -> %s", (input, out) => expect(deriveClassStatus(input)).toBe(out));
});
