const EVENT = "[Analytics] User interacted with Class Waitlist SMS Notification Job (Twilio Mock)";

export function logSuccessfulInteraction(succeeded: boolean): void {
  if (succeeded) console.log(EVENT);
}
