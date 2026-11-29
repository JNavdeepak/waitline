# API contracts

Base URL `/api`. JSON in, JSON out. Timestamps are ISO 8601 UTC.

**Success:** `{ "data": … }`, plus `"meta": { "page", "pageSize", "total" }` on paged lists.
**Error:** `{ "error": { "code", "message", "details"? } }`

The persistent model is defined by `server/prisma/schema.prisma`; see [the ERD](ERD.md). Names are plain text, trimmed and bounded to 2–80 characters. The server validates and normalizes phone input to E.164 before persistence. The client renders user-provided values as text, never as HTML.

| HTTP | `code` | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Body or query failed validation. `details` maps field → messages |
| 404 | `NOT_FOUND` | Unknown id or route |
| 409 | `ALREADY_ON_WAITLIST`, `CLASS_CANCELLED`, `NOT_RETRYABLE` | State conflict |
| 500 | `INTERNAL_ERROR` | Unexpected failure |

## Enums

`ClassStatus` OPEN · SEAT_OPEN · FULL · CANCELLED  
`WaitlistStatus` WAITING · NOTIFIED · CLAIMED · EXPIRED · REMOVED  
`SmsStatus` QUEUED · DELIVERED · FAILED  
`JobStatus` SCHEDULED · RUNNING · COMPLETED · FAILED

## Endpoints

### `GET /health`
`200 { "status": "ok" }`

### `GET /dashboard`
```json
{ "data": {
  "stats": { "totalClasses": 8, "activeWaitlists": 6, "waitingCustomers": 14, "availableSeats": 10, "smsSent": 142, "smsFailed": 6 },
  "openClasses": [ /* ClassDto where status = SEAT_OPEN */ ],
  "recentActivity": [ { "at": "2030-01-07T09:42:11Z", "text": "SMS to +14155550108 delivered" } ],
  "failedNotifications": [ /* up to 5 SmsDto */ ],
  "jobOverview": { "successRate": 0.94, "lastRunAt": "2030-01-07T09:45:00Z", "recent": [ { "id": "…", "status": "COMPLETED" } ] }
} }
```

### `GET /classes`
```json
{ "data": [ { "id": "uuid", "name": "Power Yoga", "startsAt": "2030-01-08T14:00:00Z", "capacity": 24, "booked": 23, "available": 1, "waitlistCount": 3, "status": "SEAT_OPEN" } ] }
```

### `POST /classes/:id/release-seat` (dev only, 404 in production)
Decrements `booked` by one to simulate a cancellation. `200 { data: ClassDto }`

### `GET /waitlist`
Query: `q` (name or phone), `classId`, `status`, `page` (1), `pageSize` (25, max 100).
```json
{ "data": [ { "id": "uuid", "position": 1, "status": "WAITING", "joinedAt": "…", "notifiedAt": null,
    "customer": { "id": "uuid", "name": "Maya Okafor", "phone": "+14155550142" },
    "class": { "id": "uuid", "name": "Power Yoga", "startsAt": "…" } } ],
  "meta": { "page": 1, "pageSize": 25, "total": 14 } }
```

### `POST /waitlist`
```json
{ "name": "Maya Okafor", "phone": "(415) 555-0142", "classId": "uuid" }
```
`201 { data: WaitlistDto }`. The phone is normalised to E.164 (10 digits assume +1).
Errors: 400 field errors · 404 class · 409 `ALREADY_ON_WAITLIST` · 409 `CLASS_CANCELLED`.

### `GET /waitlist/:id`
`200 { data: WaitlistDto & { notifications: SmsDto[] } }` (newest first)

### `DELETE /waitlist/:id`
`204`. Marks the entry `REMOVED` and moves everyone behind it up one position.

### `GET /notifications`
Query: `status`, `page`, `pageSize`.
```json
{ "data": [ { "id": "uuid", "jobId": "uuid", "to": "+14155550196",
    "message": "Hi Tomás, a spot opened in Mobility Lab (Thu 8:00 AM). Reply YES within 15 minutes to claim it.",
    "status": "FAILED", "attempts": 3, "lastError": "30008 Unknown delivery error", "createdAt": "…" } ],
  "meta": { "page": 1, "pageSize": 25, "total": 7 } }
```

### `POST /notifications/:id/retry`
One manual send attempt. `200 { data: SmsDto }` with the new status (`DELIVERED` or still `FAILED`).
Errors: 404 · 409 `NOT_RETRYABLE` if the message is not `FAILED`.

### `GET /jobs`
Latest 50, newest first.
```json
{ "data": [ { "id": "uuid", "jobNumber": "JOB-00042", "className": null, "trigger": "MANUAL", "status": "COMPLETED",
    "startedAt": "…", "finishedAt": "…", "durationMs": 1830, "sent": 2, "failed": 1, "retryCount": 2,
    "errorDetails": "+14155550196: 30008 Unknown delivery error" } ] }
```

### `POST /jobs/run`
```json
{ "classId": "uuid (optional, omit for all classes with open seats)" }
```
Runs the job synchronously and returns `201 { data: JobDto }`. 404 if `classId` does not exist.

The run is synchronous so the UI can show its outcome immediately. The endpoint accepts only an optional UUID `classId`; malformed values return `400 VALIDATION_ERROR`. An unsuccessful mock send is recorded in the response and database rather than treated as a transport error.

## Job behaviour

1. For each non-cancelled, future class with open seats, take the next `WAITING` customers in `position` order who opted in to SMS, one per open seat.
2. Create an `SmsNotification`, send through the provider, retry **transient** errors up to `SMS_MAX_ATTEMPTS` (default 3) with linear backoff. **Permanent** errors (Twilio 21xxx) are not retried.
3. On success: message `DELIVERED`, entry `NOTIFIED`. On failure: message `FAILED` with `lastError`, entry stays `WAITING` so it is first in line next run.
4. Job status: `FAILED` if every message failed, otherwise `COMPLETED`. `errorDetails` lists each failure.

## Twilio mock

`TwilioMockProvider` implements `SmsProvider`. Nothing is sent. Numbers ending `0196` fail with transient `30008`, numbers ending `0129` fail with permanent `21614`. To go live, implement `SmsProvider.send` with the Twilio SDK and pass it to `createApp`. No other code changes.

This assignment keeps the mock as the only provider. The final sentence above describes the provider boundary for the API contract; live Twilio integration is outside this project's scope.
