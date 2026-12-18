# RequestFlow

A role-based request management application built for the Prewise Digital Full Stack Engineer assignment.

**Live demo:** https://prewise-request-management-wmju.vercel.app  

## Demo Login

| Role | Email | Password |
|---|---|---|
| Creator | `creator@yourdomain.com` | `Creator@1234` |
| Reviewer | `reviewer@yourdomain.com` | `Reviewer@1234` |

These are shared demonstration credentials. Do not use them for personal accounts or store sensitive information in the application. Rotate or disable these passwords after evaluation.

## Features

- **Role-based access:** Creator and Reviewer roles with server-side authorization.
- **Request management:** Create, submit, and cancel requests with title, description, category, and priority.
- **Review workflow:** Reviewers can approve or reject submitted requests.
- **AI-assisted drafting:** Google Gemini extracts structured request details from unstructured notes.
- **Validation:** Zod validates API inputs and extracted AI output.
- **Secure workflow:** Ownership checks, Supabase Row Level Security, and atomic PostgreSQL status transitions.
- **Dashboard:** Role-specific views, status counts, search, and filters.
- **Persistent storage:** Supabase PostgreSQL.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15, React 19, TypeScript |
| Styling | Tailwind CSS |
| Backend | Next.js App Router API routes |
| Validation | Zod |
| Database and authentication | Supabase, PostgreSQL, Supabase Auth |
| AI | Google Gemini |
| Deployment | Vercel |

## Request Workflow

```text
Creator
  |
  v
Draft
  |
  | Submit
  v
Submitted
  |
  +---- Reviewer approves ----> Approved
  |
  +---- Reviewer rejects -----> Rejected

Creator can cancel Draft or Submitted requests.
```

- Creators can create and manage their own requests.
- Reviewers can view requests and approve or reject submitted requests.
- Approved, Rejected, and Cancelled are terminal states.
- Unauthorized actions are rejected by server-side checks.

## AI-Assisted Request Drafting

Creators can enter unstructured request notes. Gemini returns structured JSON containing:
- Title
- Description
- Category
- Priority (`Low`, `Medium`, or `High`)

The response is validated with Zod and can be reviewed and edited before the request is created. Manual request creation remains available without AI extraction.

## Local Setup

Requirements: Node.js 20.9+, npm 10+, and Git.

```bash
git clone https://github.com/jtanu1654/prewise-request-management.git
cd prewise-request-management
npm install
```

Create `.env.local` using `.env.example` and configure:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
```

Run locally:

```bash
npm run dev
```

Open http://localhost:3000.

Apply `supabase/schema.sql` to your Supabase project before using Supabase-backed authentication and storage. New users receive the Creator role by default; assign Reviewer access to the intended account through the `profiles` table.

**Security:** Never commit `.env.local` or expose the Supabase service-role key or Gemini API key. Keep both server-side.

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/requests` | List requests visible to the current user |
| POST | `/api/requests` | Create a Draft request |
| GET | `/api/requests/:id` | Fetch a request with ownership validation |
| POST | `/api/requests/:id/transition` | Submit, approve, reject, or cancel |
| POST | `/api/extract` | Extract request details with Gemini |
| POST | `/api/logout` | Sign out |
| POST | `/api/demo-role` | Local demo role selection when enabled |

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── requests/
│   │   ├── extract/
│   │   ├── logout/
│   │   └── demo-role/
│   ├── dashboard/
│   └── login/
├── components/
├── lib/
│   ├── auth.ts
│   ├── validation.ts
│   ├── workflow.ts
│   ├── request-service.ts
│   └── errors.ts
└── types/
supabase/
└── schema.sql
```

## Quality Checks

Run before deployment:

```bash
npm run lint
npm run build
```

The deployed application uses Supabase-backed persistence. Local in-memory demo mode is for exploration only and is not intended for production.

---

**RequestFlow — Prewise Digital Full Stack Assignment**
