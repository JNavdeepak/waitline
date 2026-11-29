import { randomBytes } from "node:crypto";
import { SmsError, type SendSmsInput, type SendSmsResult, type SmsProvider } from "./provider";

export interface MockRule {
  code: string;
  message: string;
  retryable: boolean;
  /** Fail only the first N sends to this number, then succeed. Omit to fail forever. */
  failTimes?: number;
}

/** Keys are phone suffixes, so seed data can trigger failures deterministically. */
export const defaultMockRules: Record<string, MockRule> = {
  "0196": { code: "30008", message: "Unknown delivery error", retryable: true },
  "0129": { code: "21614", message: "'To' number is not a valid mobile number", retryable: false },
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Stand-in for the Twilio Messages API. Nothing ever leaves the process. */
export class TwilioMockProvider implements SmsProvider {
  readonly outbox: SendSmsInput[] = [];
  private sends = new Map<string, number>();

  constructor(private opts: { rules?: Record<string, MockRule>; latencyMs?: number } = {}) {}

  async send(input: SendSmsInput): Promise<SendSmsResult> {
    if (this.opts.latencyMs) await sleep(this.opts.latencyMs);
    const n = (this.sends.get(input.to) ?? 0) + 1;
    this.sends.set(input.to, n);

    const rule = Object.entries(this.opts.rules ?? {}).find(([suffix]) => input.to.endsWith(suffix))?.[1];
    if (rule && (rule.failTimes === undefined || n <= rule.failTimes)) {
      throw new SmsError(rule.code, rule.message, rule.retryable);
    }
    this.outbox.push(input);
    return { sid: `SM${randomBytes(8).toString("hex")}` };
  }
}
