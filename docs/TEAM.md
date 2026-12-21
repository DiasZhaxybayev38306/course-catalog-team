# Course Catalog team

A team of four. Each member owns one role from section 3 of the specification;
every change reaches `main` through a pull request approved by another member.

| Member | Role | Area of work | Requirements |
|---|---|---|---|
| DiasZhaxybayev38306 | DevOps and AI | Docker Compose, the video volume and the environment; CI on GitHub Actions; the end-to-end checks `check_all.py`; the AI client in mock and live modes, embeddings, search and answers from the catalog; the public deployment | DEP-01–05, QA-01–05, AI-01–07, SEC-10 |
| beka37994 | Data and Security | the database schema and Alembic migrations; the lesson, progress, embedding and certificate tables; registration, sign-in and the attempt limit; permissions; the documentation | API-03, API-06, VID-01, FR-03, FR-04, SEC-01–04, SEC-11–13, DOC-01–05 |
| 31905IITU | Backend | REST and GraphQL, the service layer and Problem Details errors; course and lesson management; video upload and Range delivery; progress; the WebSocket channel; the API of the extra features | FR-06–08, API-01, API-02, API-04, API-05, VID-02–05, SEC-09, SEC-14, RT-01–03, FX-01–02 |
| AidarAimabeks | Frontend | the Next.js pages, forms and their states; the session cookie, `proxy.ts` and the data access layer; security headers; the video player and the upload form; live counters; the assistant page; the pages of the extra features | FR-01, FR-02, FR-05, UI-01–05, VID-06, VID-07, SEC-05–08, RT-04 |

## Order of the pull requests

| Step | Member | Contents | Requirements |
|---|---|---|---|
| init | DiasZhaxybayev38306 | the first commit to `main`: `.gitignore` and README; then the protection of `main` is turned on | GIT-01 |
| pr1 | DiasZhaxybayev38306 | Docker and the environment | DEP-01–04 |
| pr2 | beka37994 | the database and the migrations | API-03, API-06, VID-01 |
| pr3 | 31905IITU | the backend API | FR, API, VID-02–05, RT-01–03 |
| pr4 | beka37994 | registration, sign-in and security | FR-03, FR-04, SEC |
| pr5 | AidarAimabeks | the frontend | FR, UI, VID-06–07, RT-04 |
| pr6 | DiasZhaxybayev38306 | CI, `check_all.py` and the AI features | QA, AI |
| pr7 | beka37994 | the documentation | DOC-01–05 |

## Extra features

| Feature | Points | Who |
|---|---|---|
| Completion certificate | 2 | 31905IITU (API and PDF), beka37994 (table and migration), AidarAimabeks (pages) |
| Resume where you left off | 1 | 31905IITU (API), AidarAimabeks (player) |

A team of four needs 3 points (FX-01): 2 + 1 = 3.

Any member can be asked about any layer at the defense, not only about their own
role.
