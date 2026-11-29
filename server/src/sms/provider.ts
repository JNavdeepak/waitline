export interface SendSmsInput {
  to: string;
  body: string;
}
export interface SendSmsResult {
  sid: string;
}

/** `retryable` mirrors Twilio's split between transient (30xxx) and permanent (21xxx) errors. */
export class SmsError extends Error {
  constructor(public code: string, message: string, public retryable: boolean) {
    super(message);
  }
}

export interface SmsProvider {
  send(input: SendSmsInput): Promise<SendSmsResult>;
}
