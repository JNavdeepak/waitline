# Entity relationship diagram

```mermaid
erDiagram
  FITNESS_CLASS ||--o{ WAITLIST_ENTRY : "has queue"
  CUSTOMER ||--o{ WAITLIST_ENTRY : "joins"
  WAITLIST_ENTRY ||--o{ SMS_NOTIFICATION : "is texted via"
  NOTIFICATION_JOB ||--o{ SMS_NOTIFICATION : "sends"
  FITNESS_CLASS ||--o{ NOTIFICATION_JOB : "scopes (optional)"

  FITNESS_CLASS {
    uuid id PK
    text name
    timestamptz starts_at
    int capacity
    int booked
    bool cancelled
  }
  CUSTOMER {
    uuid id PK
    text name
    text phone UK "E.164"
    bool sms_opt_in
  }
  WAITLIST_ENTRY {
    uuid id PK
    uuid class_id FK
    uuid customer_id FK
    int position
    enum status "WAITING NOTIFIED CLAIMED EXPIRED REMOVED"
    timestamptz joined_at
    timestamptz notified_at
  }
  NOTIFICATION_JOB {
    uuid id PK
    int number UK "shown as JOB-00042"
    uuid class_id FK "nullable = all classes"
    enum trigger "MANUAL SCHEDULED"
    enum status "SCHEDULED RUNNING COMPLETED FAILED"
    timestamptz started_at
    timestamptz finished_at
    int sent
    int failed
    int retry_count
    text error_details
  }
  SMS_NOTIFICATION {
    uuid id PK
    uuid job_id FK "nullable"
    uuid entry_id FK
    text to_phone
    text body
    enum status "QUEUED DELIVERED FAILED"
    int attempts
    text last_error
    text provider_sid
  }
```

## Rules the schema encodes

- A customer appears once per class: `UNIQUE (class_id, customer_id)` on `waitlist_entries`. Re-joining after removal reuses the row.
- Queue order is `position` within a class. Removing someone decrements everyone behind them.
- A class's **open seats** for a job = `capacity - booked - count(entries with status NOTIFIED)`. A notified customer holds a seat until they claim it or it expires, so a second run never over-notifies.
- Class status shown in the UI (`OPEN`, `SEAT_OPEN`, `FULL`, `CANCELLED`) is derived, not stored.
- Deleting a class cascades to its waitlist and messages. Deleting a job keeps its messages (`job_id` set to null).
