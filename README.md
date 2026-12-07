# Online Assignment Submission Portal

A web-based academic portal for assignment submission and review. Students can submit PDF assignments, teachers can review submissions, and administrators can manage the portal's academic data.

> **Demo project:** This repository uses synthetic student records and demo credentials. It is not ready to handle real student information or be deployed as-is. See [Security and deployment notes](#security-and-deployment-notes).

## Features

- Role-based sign-in for students, teachers, and administrators.
- Student profiles, subjects, and assignment submission.
- PDF-only uploads with a 10 MB per-file limit.
- Assignment validation that checks the document for the student's roll number using OCR and flags visually similar submissions for review.
- Teacher views for assigned branches, students, and submissions.
- Admin tools for managing students, teachers, branches, subjects, and assignment records.
- SQLite persistence through `better-sqlite3`.

## Technology

- Node.js and Express
- SQLite (`better-sqlite3`)
- Vanilla JavaScript, HTML, and CSS
- Tesseract.js OCR and MuPDF PDF rendering

## Requirements

- Node.js 18 or newer
- npm (included with Node.js)

## Run locally

1. Clone the repository and enter its folder:

   ```sh
   git clone <repository-url>
   cd online-assignment-submission-portal
   ```

2. Install dependencies:

   ```sh
   npm install
   ```

3. Start the server:

   ```sh
   npm start
   ```

4. Open [http://localhost:3000](http://localhost:3000).

On first start, the application creates `portal.db`, creates the schema, and inserts synthetic demo students for each supported branch and year. The database and uploaded files are local runtime data and are intentionally excluded from Git.

### Optional: load subject data

The course catalog is seeded separately. Start the application once so the database and branches are created, stop it, and run:

```sh
node seed_courses.js
npm start
```

## Demo accounts

| Role | User ID | Password / authentication |
| --- | --- | --- |
| Administrator | `admin` | `admin123` |
| Student (example) | `DEMO-CSE-Y1` | `demo123` |
| Teacher | Create a teacher in the admin panel | Demo OTP is shown during the login flow |

Synthetic student IDs use the format `DEMO-<BRANCH>-Y<YEAR>`, for example `DEMO-ASE-Y2` or `DEMO-IT-Y4`. The student password is `demo123`.

These credentials and the teacher OTP flow exist for local demonstration only. Change or remove them before any shared or deployed use.

## Project layout

```text
.
├── db.js                 # SQLite schema and initial database setup
├── server.js             # Express server and API routes
├── seed_data.js          # Synthetic demo roster and branch setup
├── seed_courses.js       # Optional subject catalog seeder
├── public/
│   ├── index.html        # Single-page application entry point
│   ├── css/style.css     # Application styles
│   └── js/app.js         # Browser-side application logic
├── uploads/              # Created at runtime; submitted PDFs are stored here
└── portal.db             # Created at runtime; SQLite database
```

## Useful commands

```sh
npm start                 # Start the application
npm run dev               # Start the application (same command)
node seed_courses.js      # Add catalog subjects after initial database setup
node verify_courses.js    # Run the course verification script
node verify_all_students.js # Run the student verification script
```

There is no automated test script configured in `package.json`.

## Data and privacy

- The checked-in demo roster is generated from synthetic names and IDs.
- Real roster seed files, local SQLite database files, and uploaded assignment PDFs are excluded from Git.
- Do not add real student names, IDs, contact details, credentials, or submitted work to a public repository.
- To use real institutional data, load it through a controlled process in an appropriately secured environment; do not put it in source control.

## Security and deployment notes

This application is intended for local evaluation, not production. Before deploying or handling real data, at minimum:

- Set a unique, high-entropy `SESSION_SECRET` in the environment. The development fallback is not suitable for deployment.
- Replace the default administrator password and demo student credentials.
- Replace the demo teacher OTP response with a trusted delivery provider; the demo flow exposes the OTP to the client.
- Configure HTTPS, secure cookie options, restricted CORS origins, and a production-grade session store.
- Add rate limiting, input validation, monitoring, backups, and a privacy/security review appropriate to your institution.
- Review PDF processing, retention, access controls, and database storage for your deployment environment.

The server listens on port `3000`. Uploaded files are served from `/uploads`; protect this route and the underlying files appropriately before production use.
