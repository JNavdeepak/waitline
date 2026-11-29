# Development prompt log

This is the sequence of instructions available in this development session. The assignment arrived as one user message; the headings below group its exact wording by prompt category. No earlier UI design brief or separate debugging prompt was included in the repository or conversation, so none is reconstructed here.

## 1. Project and UI/UX direction

> PROJECT:\
> Class Waitlist SMS Notification Job (Twilio Mock)\
> TICKET:\
> ENG-135180

> The UI/UX design for ticket ENG-135180 is already completed.
>
> Now I want you to implement the application strictly according to the provided assignment requirements.
>
> - Keep the completed UI/UX design.
> - Do not redesign the application.
> - Make the existing interface functional.
> - Preserve the monochromatic corporate design system.
> - Do not introduce arbitrary hex colors.
> - Maintain consistent 16px/32px spacing.

The source prompt that originally produced the completed design was not present in this session; the statements above are the exact UI instructions supplied here.

## 2. Architecture prompt

> This assignment requires architectural planning.
>
> Create:
> - Definitive database schema.
> - Entity Relationship Diagram (ERD).
> - API contracts.
>
> Use the existing repository's conventions and the Database Schema (Capstone 1) requirements.
>
> Do not introduce unnecessary database entities or complex infrastructure.

## 3. TDD prompt

> Before implementing feature code:
> - Inspect the existing testing configuration.
> - Use Jest or Vitest.
> - Write tests for every required acceptance criterion.
> - Run the tests.
> - Identify expected failing tests.
> - Do not implement production feature logic until the test suite is created.

## 4. Implementation prompt

> Implement only the minimum functionality necessary for the assignment:
> - The interface must be accessible and usable.
> - Primary user interactions must work.
> - Data must follow a consistent structure.
> - The class waitlist notification workflow must be demonstrated using Twilio Mock.
> - Simulate notification results without sending real SMS.
> - Provide appropriate success and failure feedback.
> - Store and display relevant application data using the agreed database architecture.
>
The same user message also supplied empty-state, connectivity, invalid-input, accessibility, analytics, XSS, and scope constraints; implementation followed those supplied requirements without adding real Twilio, authentication, payments, CRM features, or job infrastructure.

The following acceptance and scope text is reproduced from that same prompt, in its original order:

> EMPTY STATES:
> - Empty lists must display "No data found".
> - Empty search results must display a helpful message.
> - Never display a blank content area.
>
> BAD CONNECTIVITY:
> - Display a visible loading indicator during asynchronous operations.
> - Handle slow responses and network failures gracefully.
> - Prevent duplicate submissions.
> - Display user-friendly error messages.
> - Allow safe retries where appropriate.
>
> INVALID INPUTS:
> - Validate required fields.
> - Validate malformed inputs.
> - Prevent invalid form submissions.
> - Highlight invalid fields with red borders.
> - Display accessible validation messages.
>
> Target 100% Lighthouse accessibility.
> - Appropriate ARIA labels.
> - Keyboard navigation.
> - Accessible buttons and inputs.
> - Visible focus indicators.
> - Correct form labels.
> - Accessible validation errors.
> - Sufficient color contrast.
>
> Whenever a primary action is successfully completed, log:
>
> [Analytics] User interacted with Class Waitlist SMS Notification Job (Twilio Mock)
>
> Do not log successful completion for failed or invalid actions.
>
> XSS SECURITY
> - Sanitize text inputs before storing them in application state.
> - Validate inputs on the server where applicable.
> - Prevent unsafe HTML rendering.
> - Never trust user-provided content.
>
> PROMPTS.md
> Create PROMPTS.md in the root directory.
> Document the exact sequence of prompts actually used during development, including:
> - UI/UX prompt.
> - Architecture prompt.
> - TDD prompt.
> - Implementation prompt.
> - Debugging prompts.
> - QA prompt.
>
> STRICT SCOPE LIMITATIONS
> Do NOT add:
> - Authentication systems.
> - Payment integration.
> - Real Twilio API integration.
> - Real SMS delivery.
> - Advanced CRM features.
> - Unnecessary background job infrastructure.
> - Unrequested features or complex architecture.
>
> Do not add features simply because they are common in enterprise applications.

## 5. Debugging prompts

No separate debugging prompt was sent. The initial TDD instruction to run the suite and identify expected failures was the debugging direction actually used. The first red run showed malformed phone inputs reaching persistence, uncleaned name text, and missing client requirement helpers; those failures were corrected before the green run.

## 6. QA prompt

> Verify:
> - Application compiles and runs.
> - Zero ESLint warnings.
> - No unused imports.
> - Required tests pass.
> - All specified happy paths work.
> - All specified unhappy paths work.
> - Loading indicators work.
> - Empty states work.
> - Invalid input handling works.
> - Accessibility is verified through Lighthouse.
> - Analytics message appears correctly.
> - XSS sanitization is verified.
> - PROMPTS.md exists in the repository root.
> - No real API keys or sensitive PII are hardcoded.
>
> At every stage, report what was implemented and what was actually tested.

## 7. Closing sequence

> Work incrementally.
>
> First inspect the repository and finalize the database schema, ERD, and API contracts. Then write the test suite BEFORE implementing production feature code.
>
> Do not stop after documentation. Complete the required implementation and verification.
>
> At every stage, report what was implemented and what was actually tested.

## Verification record

- The initial red run had 5 failing assertions among the existing and added tests; it also exposed a test-harness module-resolution issue, which was removed by keeping the shared Vitest checks independent of React rendering.
- Final Vitest run: 40 tests passed.
- Server and client TypeScript checks passed, including `noUnusedLocals` and `noUnusedParameters`.
- The client production build passed.
- Lighthouse 13.6.0 accessibility audits scored 100/100 on Dashboard, Classes, Waitlist, Notifications, and Jobs, using temporary synthetic API responses against the production build. No audit fixture or data was retained in the repository.
- Local API health returned 200. A database-backed classes read returned 500 because the ignored local `.env` database credentials were rejected; no credentials were copied into this file.
- The repository has no ESLint package, script, or configuration. TypeScript unused-symbol checks passed; an ESLint run was not available.
