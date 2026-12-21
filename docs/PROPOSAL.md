# Proposal: extra features

## Chosen features (FX-01)

Both features are implemented. Migration 0008 adds the per-student playback position, and migration 0009 adds the certificates. The integration checks cover both features.

| Feature | Points | Why |
|---------|--------|-----|
| Resume where you left off | 1 | Video lessons are long, and students come back to them later. The lesson opens at the second where the student stopped, and "Continue" in My courses leads straight there. It builds on the lesson and progress code of VID-05. |
| Completion certificate | 2 | Completing a course deserves proof a student can share. The 100% of the progress bar already exists, so the certificate adds one table, a public page by a random code, a server-made PDF and revocation by the administrator. |

Both features stay close to what the core already does: lessons, enrollments,
progress and the player. That leaves time to finish them properly, with permissions, errors, migrations, interface states and
checks, rather than adding a larger feature at the end.

## Data

`lesson_positions` is the new table.

```mermaid
erDiagram
    courses ||--o{ lessons : "CASCADE"
    students ||--o{ lesson_progress : "CASCADE"
    lessons ||--o{ lesson_progress : "CASCADE"
    students ||--o{ lesson_positions : "CASCADE"
    lessons ||--o{ lesson_positions : "CASCADE"

    lesson_positions {
        bigint student_id PK "FK students"
        bigint lesson_id PK "FK lessons, indexed"
        int position_seconds "CHECK 0..21600"
        timestamptz updated_at
    }
```

- The primary key `(student_id, lesson_id)` keeps one place per student and
  lesson. A new report overwrites the old one (`INSERT … ON CONFLICT DO
  UPDATE`).
- The place is kept apart from `lesson_progress`, where a row means
  "completed". A place in the middle of a lesson isn't a completion.
- The server clamps the second to the lesson's duration, because the database
  can't compare it with another table's column.
- Migration: `api/alembic/versions/0008_lesson_positions.py`.

## Architecture

```mermaid
flowchart LR
    player["LessonPlayer<br/>(client)"] -- "Server Action<br/>every 15 s and on pause" --> next["Next.js server"]
    next -- "PUT /lessons/{id}/position<br/>Bearer JWT" --> api["FastAPI"]
    api --> db[("PostgreSQL<br/>lesson_positions")]
```

## Pages and routes

| Route | Access | Answer | Errors |
|-------|--------|--------|--------|
| `PUT /lessons/{id}/position` with `{"positionSeconds": 0..21600}` | an enrolled student | 204 | 401; 403 (admin, not enrolled); 404 lesson-not-found; 422 |
| `GET /lessons/{id}` (changed) | as before | adds `positionSeconds` (the caller's own place, or null) and `tracksPosition` | as before |
| `GET /courses/{id}/progress` and GraphQL `Enrollment.progress` (changed) | as before | add `resumeLessonId` and `resumeSeconds`. The second is shown only to the owner (the administrator gets 0) | as before |

| Page | What changes |
|------|--------------|
| `/courses/[id]` | "Continue from m:ss" for an enrolled student. |
| `/courses/[id]/lessons/[lessonId]` | The player opens at `?t=` or at the saved second, and reports its place every 15 s and on pause. |
| `/my-courses` | "Continue from m:ss" leads to the lesson and the second. |

**Where to resume:** the lesson with the most recently saved place that isn't
completed. If there's none, it's the first uncompleted lesson, at 0.

## Risks

| Risk | What we do |
|------|------------|
| The duration the administrator entered is shorter than the real clip, so the player reports a second past it. | The server clamps to the duration instead of answering 422 in the background. |
| Reports every 15 s from many students load the API. | One small upsert per report, and nothing is sent if the second hasn't changed. |
| The place of one student leaks to another. | Each read takes the student from the token. The GraphQL resolver returns the second only to the owner. `check_all.py` checks both. |
| My courses gets an N+1 query for the places. | Completion marks and places come in one `UNION ALL` query, so My courses stays at 6 SQL queries. |

## Proposed responsibilities by week

| Week | 31905IITU · Backend | AidarAimabeks · Frontend | beka37994 · Data and Security | DiasZhaxybayev38306 · DevOps and AI |
|------|---------------------|--------------------------|-------------------------------|-------------------------------------|
| 11 | Plan the position and certificate routes | Sketch course, player and certificate states | Design the tables and review permissions | Review embedding reuse and the test plan |
| 12 | Add the position endpoint | Wire up player events | Add migration 0008 (`lesson_positions`) | Add permission checks to the test suite |
| 13 | Clamp the saved second; issue certificates on completion | Restore the saved time; certificate block on the course page | Add migration 0009 (`certificates`) with its constraints | Check position ownership in mock and live modes |
| 14 | Certificate PDF and revocation; check query counts | Continue in My courses; certificate and admin pages | Check ownership and the one-certificate rule | Certificate checks in `check_all.py`; exercise both features in CI |
| 15 | Verify persistence | Check the demo in two browsers | Review the documentation | Deploy and prepare the walkthrough |
