# Faculty Desk LMS — Architecture, Schema & UI/UX Specification

## 1. System Architecture Overview

Faculty Desk is a full-stack Learning Management System built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Firebase Authentication (Google Sign-In)**, and **Firestore Enterprise**, deployed on **Google Cloud Run**.

### Role-Based Access Control (RBAC)

| Role | Capabilities | Security Enforcement |
| :--- | :--- | :--- |
| **Student** | Browse & filter catalog, enroll in courses, watch video lectures with resume-playback, download resources, take auto-graded quizzes, participate in lesson Q&A, track streaks & badges, earn verifiable certificates | Owner-scoped Firestore rules (`userId == request.auth.uid`), certificate issuance requires `enrollment.progressPercent == 100`, non-escalatable `role: 'student'` on profile creation |
| **Instructor** | Author courses & modules (video, text, PDF, quiz), configure quiz pass thresholds, review enrollment/revenue analytics, grade and send feedback on student quiz submissions | `instructorId == request.auth.uid` on courses; `courseInstructorId == request.auth.uid` on quiz submission grading; new courses enter `pending_review` unless created by an Admin |
| **Admin** | Approve & publish/unpublish courses, manage all registered users and assign roles (`student`, `instructor`, `admin`), view platform-wide tuition volume & operational metrics | Bootstrapped verified admin identity in `firestore.rules` (`email_verified == true`); RBAC guard on `/admin` |

---

## 2. Database Schema

Both schemas are provided in this repository:
1. **Live Production Document Model:** `firebase-blueprint.json` + `firestore.rules` (powering the deployed Firestore Enterprise database `faculty-desk-lms-db`).
2. **Normalized Relational Schema Deliverable:** `prisma/schema.prisma` (PostgreSQL + Prisma ORM with `User`, `Course`, `Module`, `Lesson`, `LessonResource`, `Enrollment`, `LessonProgress`, `Quiz`, `QuizQuestion`, `QuizSubmission`, `DiscussionPost`, `Certificate`, and `UserBadge`).

### Entity Relationships

```mermaid
erDiagram
    USERS ||--o{ COURSES : teaches
    USERS ||--o{ ENROLLMENTS : enrolls_in
    USERS ||--o{ LESSON_PROGRESS : tracks
    USERS ||--o{ QUIZ_SUBMISSIONS : submits
    USERS ||--o{ DISCUSSIONS : authors
    USERS ||--o{ CERTIFICATES : earns
    COURSES ||--o{ ENROLLMENTS : has
    COURSES ||--o{ MODULES : contains
    MODULES ||--o{ LESSONS : organizes
    LESSONS ||--o{ LESSON_PROGRESS : tracked_by
    LESSONS ||--o| QUIZZES : evaluates_with
    LESSONS ||--o{ DISCUSSIONS : hosts
    COURSES ||--o{ CERTIFICATES : awards
```

---

## 3. Project Folder Structure

```text
lms/
├── firebase-applet-config.json   # Firebase Web SDK & named Firestore Enterprise DB config
├── firebase-blueprint.json       # Static data-model contract aligned with firestore.rules
├── firestore.rules               # Audited least-privilege Firestore Security Rules
├── prisma/
│   └── schema.prisma             # Reference PostgreSQL + Prisma ORM schema
├── public/
│   └── images/                   # Bespoke editorial course cover illustrations
├── server.js                     # Cloud Run Node.js HTTP server entrypoint (PORT / 0.0.0.0)
├── src/
│   ├── app/
│   │   ├── layout.tsx            # Root layout, fonts, WCAG skip link, Theme & Auth providers
│   │   ├── globals.css           # Semantic light/dark design tokens & editorial prose rules
│   │   ├── page.tsx              # Course Catalog (SSR backed by Firestore Admin)
│   │   ├── courses/[id]/page.tsx # Distraction-free Course Player route
│   │   ├── dashboard/page.tsx    # Student Dashboard route
│   │   ├── instructor/page.tsx   # Instructor Studio & Quiz Builder route
│   │   ├── admin/page.tsx        # Admin Console & Approval Queue route
│   │   └── api/
│   │       ├── courses/          # Firestore-backed catalog endpoints
│   │       └── auth/session-verify/ # Firebase Admin SDK verifyIdToken endpoint
│   ├── components/
│   │   ├── layout/navbar.tsx     # Responsive navigation, streak pill, theme toggle, Google Auth
│   │   ├── providers/            # AuthProvider & ThemeProvider
│   │   ├── ui/primitives.tsx     # Accessible Button, Badge, ProgressBar components
│   │   ├── catalog/              # CatalogClient with multi-facet search & filtering
│   │   ├── player/               # CoursePlayerClient, VideoPlayer, QuizEngine, LessonDiscussions
│   │   ├── dashboard/            # StudentDashboardClient & printable Certificate modal
│   │   ├── instructor/           # InstructorStudioClient & Course/Quiz Builder
│   │   └── admin/                # AdminConsoleClient (approvals & user roles)
│   ├── lib/
│   │   ├── firebase.ts           # Web SDK initialization, popup/iframe guards, error reporting
│   │   ├── firebase-admin.ts     # Admin SDK initialization for SSR & token verification
│   │   ├── firestore-service.ts  # Typed CRUD & realtime listeners across all 7 collections
│   │   ├── seed-courses.ts       # 6 curated courses with modules, quizzes, and resources
│   │   └── utils.ts              # Formatting, syllabus traversal, resource download helpers
│   └── types/lms.ts              # Strict TypeScript domain contracts
└── docs/
    └── ARCHITECTURE.md           # This architecture & UI/UX reference
```

---

## 4. UI/UX Design System & Accessibility (WCAG 2.1 AA)

- **Visual Direction:** Modern Academic Editorial — warm alabaster paper surfaces (`#FAF9F6`) with deep ink (`#18181B`) in Light Mode; deep obsidian charcoal (`#0F1115`) with elevated slate cards (`#161920`) in Dark Mode. Cobalt (`#1D4ED8` / `#60A5FA`) marks primary interactive actions; Emerald (`#047857` / `#34D399`) marks mastery and verification; Warm Amber (`#B45309` / `#FBBF24`) highlights streaks and review states.
- **Typography:** `Plus Jakarta Sans` for headings (`letter-spacing: -0.02em`), `Inter` for long-form lesson legibility, and `JetBrains Mono` for timestamps, verification codes, and technical code blocks.
- **Responsive Breakpoints:** Mobile-first grid layouts (`1` → `2` → `3` catalog columns), collapsible syllabus panel in the Course Player, and keyboard-accessible drawers/modals.
- **Accessibility Commitments:**
  - Single `<h1>` per route with sequential headings.
  - Skip-to-main-content link and `:focus-visible` high-contrast rings.
  - `aria-live="polite"` and `role="status"` announcements for quiz grading, course creation, and certificate unlocks.
  - `role="progressbar"` with explicit `aria-valuenow` on every syllabus and enrollment bar.
