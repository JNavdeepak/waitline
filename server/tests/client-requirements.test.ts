import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "../../client/src/lib/api";
import { logSuccessfulInteraction } from "../../client/src/lib/analytics";
import { isValidPhoneInput, sanitizeText } from "../../client/src/lib/sanitize";
import { EMPTY_STATE_MESSAGE, LOADING_MESSAGE } from "../../client/src/lib/uiMessages";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("waitlist interface requirements", () => {
  it("shows an explicit empty state instead of a blank list", () => {
    expect(EMPTY_STATE_MESSAGE).toBe("No data found");
  });

  it("exposes loading feedback to assistive technology", () => {
    expect(LOADING_MESSAGE).toBe("Loading…");
  });

  it("sanitizes untrusted text before it is stored", () => {
    expect(sanitizeText('<script>alert("x")</script> Maya' + String.fromCharCode(0))).toBe('alert("x") Maya');
  });

  it("accepts a formatted phone with 10 to 15 digits and rejects malformed text", () => {
    expect(isValidPhoneInput("+1 415 555 0142")).toBe(true);
    expect(isValidPhoneInput("abc4155550142")).toBe(false);
    expect(isValidPhoneInput("415/555/0142")).toBe(false);
  });
});

describe("connectivity feedback", () => {
  it("turns a network failure into a user-facing retryable error", async () => {
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("connection reset")));

    await expect(api.get("/health")).rejects.toMatchObject({
      status: 0, code: "NETWORK", message: "Can’t reach the server. Check the connection and try again.",
    });
  });

  it("times out a stalled request with retry guidance", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubGlobal("fetch", vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    })));

    const expectation = expect(api.get("/health")).rejects.toMatchObject({
      status: 0, code: "TIMEOUT", message: "The server is taking too long. Check the connection and try again.",
    });
    await vi.advanceTimersByTimeAsync(30_000);
    await expectation;
  });

  it("blocks mutations while offline", async () => {
    vi.stubGlobal("navigator", { onLine: false });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(api.post("/jobs/run")).rejects.toMatchObject({ status: 0, code: "OFFLINE" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("analytics", () => {
  it("logs the required event only for successful primary actions", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});

    logSuccessfulInteraction(false);
    expect(log).not.toHaveBeenCalled();

    logSuccessfulInteraction(true);
    expect(log).toHaveBeenCalledOnce();
    expect(log).toHaveBeenCalledWith("[Analytics] User interacted with Class Waitlist SMS Notification Job (Twilio Mock)");
  });
});
