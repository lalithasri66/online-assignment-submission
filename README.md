# Online Assignment Submission Portal

A web-based academic portal for students to submit PDF assignments, teachers to review submissions, and administrators to manage academic records. The application is a single-page browser UI backed by a Node.js/Express API and a local SQLite database.

> **Demo and privacy notice:** The checked-in demo roster is synthetic. The application includes demo credentials and a teacher OTP flow that exposes the OTP to the browser. It is intended for local evaluation, not production use or real student information. Read [Security and deployment](#security-and-deployment) before exposing the app to a network.

## Contents

- [Features](#features)
- [Architecture](#architecture)
- [Technology](#technology)
- [Requirements and installation](#requirements-and-installation)
- [Demo data and accounts](#demo-data-and-accounts)
- [Application workflows](#application-workflows)
- [Database model](#database-model)
- [API reference](#api-reference)
- [Configuration and runtime files](#configuration-and-runtime-files)
- [Project structure](#project-structure)
- [Development and verification](#development-and-verification)
- [Troubleshooting](#troubleshooting)
- [Security and deployment](#security-and-deployment)

## Features

### Student

- Sign in with a student ID and password.
- View profile details, branch, year, semester, and available subjects.
- Submit one PDF assignment per subject.
- View submission status and validation notes.

### Teacher

- Sign in using a teacher ID and a short-lived, one-time OTP.
- Browse assigned branches, years, sections, and students.
- View student submissions and mark them approved or rejected.

### Administrator

- View summary analytics for students, teachers, branches, subjects, and submissions.
- Create, edit, and remove students, teachers, subjects, and branches.
- Assign branches to teachers.
- Browse students and subjects by branch/year/section/semester.
- Promote active students to the next semester or archive graduates.
- Review assignment records and download submitted PDFs.

### Assignment checks

- Accepts PDF uploads only, with a 10 MB per-file limit.
- Uses MuPDF to render document pages and Tesseract.js to look for the submitting student's roll number.
- Rejects documents where a different student's roll number is detected.
- Compares the first page against other submitted assignments for the same subject and rejects very high visual matches; moderate matches are flagged for manual review.

These are demo validation heuristics, not an academic-integrity guarantee. See [Assignment submission flow](#assignment-submission-flow) for the current behavior.

## Architecture

The application has no front-end framework or bundler. Express serves the static browser application and provides JSON endpoints. SQLite and the local uploads directory are the persistent stores.

```mermaid
flowchart LR
    Browser["Browser<br/>HTML, CSS, vanilla JS"] -->|"GET / and static assets"| Express["Express application<br/>server.js"]
    Browser <-->|"JSON API + session cookie"| Express
    Express --> Auth["Session and role checks"]
    Express --> DB["SQLite database<br/>portal.db"]
    Express --> Files["Local PDF storage<br/>uploads/"]
    Express --> Submit["Assignment validation"]
    Submit --> Render["MuPDF<br/>PDF pages to PNG"]
    Render --> OCR["Tesseract.js<br/>English OCR"]
    Render --> Compare["pixelmatch + pngjs<br/>first-page comparison"]
    Submit --> DB
    Submit --> Files
```

### Main components

| Component | Responsibility |
| --- | --- |
| `public/index.html` | Login screen and single-page application shell. |
| `public/css/style.css` | Responsive visual styles. |
| `public/js/app.js` | Role selection, session checks, dashboard rendering, form submissions, and calls to `/api/*`. |
| `server.js` | Express setup, session middleware, authentication, role-protected API routes, uploads, validation, and static-file serving. |
| `db.js` | Opens `portal.db`, enables SQLite WAL and foreign keys, creates tables, and seeds initial records on a new database. |
| `seed_data.js` | Inserts the eight branches and synthetic demo students for a newly initialized database. |
| `seed_courses.js` | Optional standalone script that inserts the subject catalog after branches exist. |

### Assignment submission flow

```mermaid
sequenceDiagram
    actor Student
    participant UI as Browser UI
    participant API as Express API
    participant Storage as uploads/
    participant DB as SQLite
    participant PDF as MuPDF / Tesseract
    participant Compare as Image comparison

    Student->>UI: Choose subject and PDF
    UI->>API: POST /api/student/submit-assignment (multipart)
    API->>Storage: Multer writes uploaded PDF
    API->>DB: Check for an existing submission by this student and subject
    API->>PDF: Render all PDF pages and OCR the page images
    PDF-->>API: Page text and OCR confidence
    API->>DB: Check for another student's roll number if own ID is not found
    API->>DB: Load same-subject submissions from other students
    API->>DB: Insert assignment record and validation notes
    API-->>UI: Success or validation error
```

Multer writes the incoming PDF to `uploads/` before the route handler runs; files are deleted when the handler rejects a submission. The handler then checks for an existing record for the same student and subject. It renders all pages and runs OCR. A found own roll number passes this step. If OCR cannot find it, another student's roll number causes rejection; otherwise low-confidence OCR is allowed with a manual-review note, while high-confidence OCR without the student's roll number is rejected. The server then compares the first rendered page with the first page of other submitted assignments for the same subject. A similarity score above `0.85` is rejected; a score above `0.5` is accepted with a manual-review note. Lower scores proceed without a similarity note. If OCR processing fails, submission is rejected with a server error. If the overall similarity-check block fails, the error is logged and submission continues; errors on individual comparison files are skipped.

## Technology

- **Runtime and server:** Node.js, Express 4
- **Database:** SQLite through `better-sqlite3`
- **Authentication:** `express-session`, `bcryptjs`
- **Uploads:** Multer
- **PDF and image checks:** MuPDF, Tesseract.js, `pngjs`, `pixelmatch`
- **Browser UI:** HTML, CSS, and vanilla JavaScript

## Requirements and installation

- Node.js 18 or newer
- npm
- A supported operating system for the installed Node.js packages

Clone and install:

```sh
git clone https://github.com/lalithasri66/online-assignment-submission.git
cd online-assignment-submission
npm install
```

Start the application:

```sh
npm start
```

Open [http://localhost:3000](http://localhost:3000) in a browser. `npm run dev` runs the same command; this project does not currently have a watch-mode development server.

On first startup, the server creates `portal.db`, creates the schema, and inserts the initial administrator, branches, and synthetic demo students. The database and uploaded PDFs are runtime data and are intentionally excluded from Git.

### Add the demo subject catalog

Subjects are seeded separately. Start the server once so the database and branches are initialized, stop the server, then run:

```sh
node seed_courses.js
npm start
```

If a branch has no subjects yet, the admin UI exposes default year/semester choices; students still need actual subject records to submit an assignment.

## Demo data and accounts

The fresh database seeds one synthetic student for each of four years in each of eight branches (32 students total). IDs follow `DEMO-<BRANCH>-Y<YEAR>`, for example `DEMO-CSE-Y1`. All demo students use password `demo123`.

| Role | Demo login |
| --- | --- |
| Administrator | Username `admin`, password `admin123` |
| Student | ID `DEMO-CSE-Y1`, password `demo123` |
| Teacher | No teacher is pre-created. Create one in the admin panel; the demo OTP is returned in the browser login response. |

The administrator and student credentials are for local demonstration only. A database is seeded only when it has no administrator record; running the app against an existing `portal.db` does not replace existing records with demo data.

## Application workflows

### Authentication and sessions

- Student passwords and administrator passwords are checked using bcrypt hashes.
- Teacher login consists of requesting a six-digit OTP and verifying it. The OTP expires after five minutes and is marked used after successful verification.
- Successful login creates an `express-session` session containing the account ID and role.
- Protected routes use role checks and return `401` when there is no session and `403` for a role mismatch.
- Sessions use the default in-memory session store. This is suitable only for local demos; it is not a persistent or horizontally scalable session store.

### Assignment status

Assignments begin with status `submitted`. Teachers can change the status to `approved` or `rejected`. An existing assignment row prevents the same student from submitting again for that subject; the current UI/API does not provide a resubmission or replacement workflow.

## Database model

The SQLite database is stored at `portal.db` in the project directory. SQLite runs in WAL mode and foreign-key enforcement is enabled by `db.js`.

```mermaid
erDiagram
    BRANCHES ||--o{ STUDENTS : contains
    BRANCHES ||--o{ SUBJECTS : offers
    TEACHERS ||--o{ TEACHER_BRANCHES : assigned
    BRANCHES ||--o{ TEACHER_BRANCHES : includes
    STUDENTS ||--o{ ASSIGNMENTS : submits
    SUBJECTS ||--o{ ASSIGNMENTS : receives
    ADMINS {
        int id PK
        string username UK
        string password
    }
    BRANCHES {
        int id PK
        string name UK
        string code UK
    }
    TEACHERS {
        int id PK
        string teacher_id UK
        string name
        string phone
        string email
    }
    TEACHER_BRANCHES {
        int id PK
        int teacher_id FK
        int branch_id FK
    }
    STUDENTS {
        int id PK
        string student_id UK
        string password
        string roll_number
        int branch_id FK
        int year
        int semester
        string status
    }
    SUBJECTS {
        int id PK
        string code UK
        int branch_id FK
        int year
        int semester
    }
    ASSIGNMENTS {
        int id PK
        int student_id FK
        int subject_id FK
        string file_path
        string status
        float similarity_score
    }
    OTP_STORE {
        int id PK
        string teacher_id
        string otp
        datetime created_at
        datetime expires_at
        int used
    }
    SYSTEM_INFO {
        int id PK
        string key UK
        string value
    }
```

| Table | Purpose |
| --- | --- |
| `admins` | Admin usernames and password hashes. |
| `branches` | Academic branches/departments. |
| `teachers` | Teacher identifiers and contact fields. |
| `teacher_branches` | Many-to-many mapping from teachers to branches; each pair is unique. |
| `students` | Student identifiers, password hashes, roll numbers, academic placement, contact field, and active/archived status. |
| `subjects` | Subject code/name associated with a branch, year, and semester. |
| `assignments` | Submission metadata, status, validation notes, similarity score, and relative file path. The PDF bytes are stored in `uploads/`, not in SQLite. |
| `otp_store` | Teacher OTP records, expiry, creation time, and used flag. |
| `system_info` | Key/value metadata shown by the about endpoint. |

Deleting a teacher or branch cascades through `teacher_branches`; deleting a student or subject cascades to associated assignment records. Treat database backups and uploaded files as one coordinated data set.

## API reference

All API routes are implemented in `server.js`. JSON endpoints accept/return JSON unless noted. Authentication is session-cookie based. Authenticated endpoints require the indicated role. The API does not publish an OpenAPI specification.

### Authentication and public endpoints

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/student/login` | Public | Student ID/password login. |
| `POST` | `/api/auth/teacher/request-otp` | Public | Create a teacher OTP; demo response includes `otp_demo`. |
| `POST` | `/api/auth/teacher/verify-otp` | Public | Verify teacher ID and OTP; starts a teacher session. |
| `POST` | `/api/auth/admin/login` | Public | Admin username/password login. |
| `GET` | `/api/auth/me` | Session | Return the current session user. |
| `POST` | `/api/auth/logout` | Session | Destroy the current session. |
| `GET` | `/api/branches` | Public | List branch IDs, names, and codes. |
| `GET` | `/api/system/about` | Public | Return portal metadata and active user count. |

### Student endpoints

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/student/profile` | Student | Return the current student's profile and branch details. |
| `GET` | `/api/student/subjects` | Student | List subjects matching the student's branch and semester. |
| `GET` | `/api/student/assignments` | Student | List the current student's submissions. |
| `POST` | `/api/student/submit-assignment` | Student | Submit multipart form data with `assignment` (PDF) and `subject_id`; run validation and save. |

### Teacher endpoints

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/teacher/branches` | Teacher | List branches mapped to the signed-in teacher. |
| `GET` | `/api/teacher/branches/:branchId/years` | Teacher | List years with active students in a branch. |
| `GET` | `/api/teacher/branches/:branchId/year/:year/sections` | Teacher | List sections for a branch and year. |
| `GET` | `/api/teacher/branches/:branchId/year/:year/section/:section/students` | Teacher | List active students in a section. |
| `GET` | `/api/teacher/students/:studentId/assignments` | Teacher | List a student's assignments. |
| `GET` | `/api/teacher/assignments/:id/view` | Teacher | Open a submitted PDF inline. |
| `PUT` | `/api/teacher/assignments/:id/status` | Teacher | Set status to `approved` or `rejected`. |

### Administrator endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/admin/analytics` | Summary counts and branch statistics. |
| `GET`, `POST` | `/api/admin/students` | List or add students. |
| `PUT`, `DELETE` | `/api/admin/students/:id` | Update or remove a student. |
| `GET` | `/api/admin/branches` | List branches and counts. |
| `POST`, `DELETE` | `/api/admin/branches` and `/api/admin/branches/:id` | Create or remove a branch. |
| `GET`, `POST` | `/api/admin/subjects` | List or add subjects. |
| `PUT`, `DELETE` | `/api/admin/subjects/:id` | Update or remove a subject. |
| `GET`, `POST` | `/api/admin/teachers` | List or add teachers. |
| `PUT` | `/api/admin/teachers/:id/branches` | Replace a teacher's branch assignments. |
| `DELETE` | `/api/admin/teachers/:id` | Remove a teacher. |
| `POST` | `/api/admin/promote` | Promote students by semester or archive graduates. |
| `GET` | `/api/admin/assignments` | List assignment metadata. |
| `GET` | `/api/admin/assignments/:id/download` | Download a submitted PDF. |

Admin hierarchy endpoints support the UI's branch/year/section/semester selectors:

- `/api/admin/branches/:id/years`
- `/api/admin/branches/:id/year/:year/sections`
- `/api/admin/branches/:id/year/:year/students`
- `/api/admin/branches/:id/year/:year/section/:section/students`
- `/api/admin/branches/:id/years-for-subjects` and `/api/admin/branches/:id/subject-years`
- `/api/admin/branches/:id/year/:year/semesters`
- `/api/admin/branches/:id/year/:year/semester/:sem/subjects`

All `/api/admin/*` routes require an admin session, and all `/api/teacher/*` routes require a teacher session. See [Security and deployment](#security-and-deployment) for authorization caveats before using these routes with real data.

## Configuration and runtime files

| Setting/path | Current behavior |
| --- | --- |
| Port | Fixed at `3000` in `server.js`; no `PORT` environment override is currently implemented. |
| `SESSION_SECRET` | Read from the process environment. Required when `NODE_ENV=production`; otherwise the server uses a development-only fallback. |
| Session lifetime | Cookie max age is 24 hours. Cookie security options are not configured for HTTPS deployments. |
| Database | `portal.db` beside the application source. SQLite creates `portal.db-wal` and `portal.db-shm` while using WAL mode. |
| Upload directory | `uploads/` beside the application source; created at server startup. |
| Upload URL | Files are mounted under `/uploads`. The current static mount does not require authentication. |
| Upload restrictions | Multer checks the reported MIME type for `application/pdf` and caps size at 10 MB. |
| CORS | `cors()` is enabled without an origin allowlist. |

The project does not load a `.env` file. Configure environment variables in the shell or deployment environment before starting the process.

## Project structure

```text
online-assignment-submission/
├── .gitignore                 # Excludes local data, binaries, dependencies, and private rosters
├── README.md
├── package.json               # npm scripts and dependencies
├── package-lock.json
├── server.js                  # Express server, API, auth, uploads, and validation
├── db.js                      # Schema and initial admin/database setup
├── seed_data.js               # Synthetic branch/student seed data
├── seed_courses.js            # Optional subject catalog seeder
├── verify_all_students.js     # Student/database verification utility
├── verify_courses.js          # Course/database verification utility
├── final_summary.js           # Prints database course and student counts
└── public/
    ├── index.html             # Application shell and login forms
    ├── css/
    │   └── style.css
    └── js/
        └── app.js             # UI, navigation, and API calls
```

Runtime-only files are not tracked: `node_modules/`, `portal.db*`, `uploads/`, local executables/OCR assets, and the original roster seed modules. The app creates its database and upload directory when needed.

## Development and verification

Available npm scripts:

```sh
npm start
npm run dev
```

Useful standalone database utilities (run only after the database has been initialized):

```sh
node seed_courses.js
node verify_courses.js
node verify_all_students.js
node final_summary.js
```

There is no automated test, lint, or build script configured in `package.json`. The front end is served directly; no asset compilation step is required.

## Troubleshooting

- **Port 3000 is already in use:** stop the other process using the port. The port is currently hard-coded; changing it requires editing `server.js`.
- **Subjects do not appear:** initialize the database by starting the app, stop it, run `node seed_courses.js`, and restart.
- **Teacher login is unavailable:** create the teacher account in the admin panel first. The demo has no pre-created teacher.
- **Assignment rejected due to OCR:** ensure the PDF is valid and the student's roll number is legible on a page. Poor-confidence OCR can be accepted with a review note; processing errors fail the submission.
- **Demo credentials do not work:** the default admin and synthetic roster are inserted only when the database has no admin record. A pre-existing `portal.db` retains its existing records.
- **Resetting local demo data:** stop the app and back up any data you need before removing the local `portal.db` and its SQLite sidecar files. The next startup recreates a fresh demo database. This permanently deletes the local database contents.

## Security and deployment

This project is not production-ready. In particular:

- The first-run admin password is `admin123`, and demo student accounts share a known password. Replace these credentials before shared use.
- Teacher OTP generation uses `Math.random()`, stores OTP values in the database, and returns the OTP in the response for the demo. There is no SMS/email provider or request rate limit.
- Sessions use Express's default in-memory store. Configure a persistent store, secure cookie flags, HTTPS, and appropriate proxy settings for deployment.
- `SESSION_SECRET` must be a high-entropy secret in production. The development fallback must not be used for a deployed service.
- CORS allows all origins by default. Configure an explicit allowlist.
- Uploaded PDFs are mounted under a public static URL. Add authenticated download/preview handling and storage controls before using private submissions.
- Upload checks rely on the client-reported MIME type and size limit. Add robust content validation, malware scanning, retention rules, and safe filename/storage handling.
- The student submission endpoint checks that a subject exists through the database relationship but does not verify that it belongs to the student's branch or semester. Enforce that relationship on the server.
- Teacher routes are role-protected, but the current handlers do not consistently verify that a teacher is assigned to the requested branch or student. Enforce object-level authorization on the server; do not rely on UI navigation for access control.
- Add request validation, rate limiting, security logging, monitoring, backups, and institution-appropriate privacy controls.
- OCR and visual similarity are heuristic checks and may produce false positives or negatives. They are not a substitute for human review.

Before deploying, conduct a security and privacy review, update the application for your hosting environment, and verify that database records and uploaded files are stored, backed up, and retained appropriately.
