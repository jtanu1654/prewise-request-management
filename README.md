# RequestFlow — Prewise Digital Full Stack Assignment

A role-based request workflow management application built with **Next.js 15, TypeScript, React, Tailwind CSS, Zod, Supabase/PostgreSQL, and Google Gemini**.

RequestFlow enables Creators to create and submit requests while Reviewers can approve or reject submitted requests through a secure, validated workflow.

## 1. Features

### Authentication and Authorization
- Two roles: Creator and Reviewer.
- User roles are retrieved from authenticated Supabase profiles.
- Server-side role-based access control (RBAC).
- Request ownership validation and protected API routes.

### Request Management
- Creators can create requests with a title, description, category, and priority (Low, Medium, High).
- Creators can save requests as Drafts, submit them, and cancel Draft or Submitted requests.
- Reviewers can view submitted requests and approve or reject them.
- Request data persists in PostgreSQL.

### Workflow Management
- Centralized workflow validation.
- Atomic database transitions using a PostgreSQL function.
- Row-level locking to prevent conflicting concurrent transitions.
- Appropriate HTTP status codes for invalid operations.

### AI-Assisted Request Drafting
- Google Gemini extracts structured request details from user-provided text.
- Extracts title, description, category, and priority using structured JSON output.
- Zod validates the extracted response.
- Users can review and edit extracted details before creating a request.
- Manual request creation remains available without an AI API key.

### Dashboard and Demo Mode
- Responsive, role-specific dashboards for Creators and Reviewers.
- Request status counts, search, status filters, category, and priority.
- Local in-memory demo mode for exploration without cloud credentials. Demo data resets when the server restarts and must not be used for production deployment.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Next.js 15 |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Backend | Next.js App Router API Routes |
| Validation | Zod |
| Database | PostgreSQL with Supabase |
| Authentication | Supabase Auth |
| AI Integration | Google Gemini |
| Deployment | Vercel |
| Version Control | Git and GitHub |

## 3. Requirements

- Node.js 20.9 or later (Node.js 22 LTS recommended).
- npm 10 or later.
- Git.
- A Supabase project for persistent storage.
- A Google Gemini API key for AI-assisted extraction.
- GitHub and Vercel accounts for repository hosting and deployment.

## 4. Installation and Local Setup

### Step 1: Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/prewise-request-management.git
cd prewise-request-management
```

Alternatively, download and extract the project ZIP file.

### Step 2: Install dependencies

```bash
npm install
```

### Step 3: Configure environment variables

Create a local environment file:

```powershell
Copy-Item .env.example .env.local
```

Add your configuration to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
```

Replace the empty values with your actual credentials. Never commit `.env.local`, expose your Gemini API key, or expose the Supabase service-role key.

### Step 4: Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

If Supabase credentials are not configured, the application can be explored using local demo mode, where available.

## 5. Supabase Database Configuration

Supabase provides authentication and persistent PostgreSQL storage.

1. Create a project at [Supabase](https://supabase.com/).
2. Open the project's **SQL Editor**.
3. Open `supabase/schema.sql` in the repository, copy the complete file, paste it into the SQL Editor, and execute it.

The schema configures the `profiles` and `requests` tables, profile creation trigger, indexes, Row Level Security (RLS) policies, and the atomic `transition_request` PostgreSQL function.

### Configure credentials

Navigate to **Project Settings → API** and obtain:

| Supabase value | Environment variable |
|---|---|
| Project URL | `NEXT_PUBLIC_SUPABASE_URL` |
| Anon/Public key | `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| Service Role/Secret key | `SUPABASE_SERVICE_ROLE_KEY` |

Add these values to `.env.local`. Never expose the service-role key through a `NEXT_PUBLIC_` variable.

### Configure authentication

1. Open **Authentication → Providers** and ensure Email authentication is enabled.
2. Open **Authentication → Users** and create separate Creator and Reviewer accounts.
3. The database trigger creates a profile with the default Creator role for newly created accounts.
4. Promote the intended Reviewer account by executing the following SQL after replacing the email:

```sql
UPDATE public.profiles
SET role = 'Reviewer'
WHERE email = 'reviewer@example.com';
```

Keep the other account as a Creator. Restart the development server and sign in with both accounts to test role-specific functionality.

## 6. Google Gemini Integration

RequestFlow uses Google Gemini to convert unstructured request notes into structured request details.

1. Visit [Google AI Studio](https://aistudio.google.com/) and generate a Gemini API key.
2. Add the following variables to `.env.local`:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

3. Restart the development server.
4. Sign in as a Creator, open AI-assisted request drafting, enter rough request notes, and click **Extract request details**.
5. Gemini generates structured JSON containing title, description, category, and priority. Zod validates the response.
6. Review and edit the generated fields before creating the request.

### Validation and error handling

- Input text must contain between 20 and 10,000 characters.
- Extracted data is validated using a Zod schema.
- Priority must be Low, Medium, or High.
- The model must not invent information absent from the source text.
- If urgency is not explicitly stated, priority defaults to Medium.
- Invalid model responses are rejected.
- Manual request creation remains available without Gemini configuration.

The extraction endpoint is `POST /api/extract`.

## 7. Request Workflow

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
             Reviewer Action
               /       \\
              v         v
          Approved   Rejected

Creator can cancel:
Draft or Submitted → Cancelled
```

### Workflow rules

| Action | Authorized role | Result |
|---|---|---|
| Create request | Creator | Draft |
| Submit request | Creator | Submitted |
| Approve request | Reviewer | Approved |
| Reject request | Reviewer | Rejected |
| Cancel Draft | Owning Creator | Cancelled |
| Cancel Submitted | Owning Creator | Cancelled |

Approved, Rejected, and Cancelled are terminal states. Invalid role actions return `403 Forbidden`, invalid workflow transitions return `409 Conflict`, and invalid payloads return `400 Bad Request`.

## 8. API Endpoints

All endpoints return JSON responses. Errors follow this structure:

```json
{
  "error": {
    "message": "Error description",
    "details": {}
  }
}
```

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/requests` | List requests visible to the authenticated user |
| POST | `/api/requests` | Create a Draft request |
| GET | `/api/requests/:id` | Fetch a request with ownership validation |
| POST | `/api/requests/:id/transition` | Submit, approve, reject, or cancel a request |
| POST | `/api/extract` | Extract structured details using Gemini |
| POST | `/api/logout` | Sign out the current user |
| POST | `/api/demo-role` | Select a local demo role where demo mode is enabled |

### Create request example

```json
{
  "title": "Website Performance Improvement",
  "description": "Improve the loading performance of the company website.",
  "category": "IT Support",
  "priority": "High"
}
```

### Transition request example

```json
{
  "action": "submit"
}
```

The transition endpoint validates the authenticated user's role, request ownership, current status, and requested action.

## 9. Security and Validation

Security is enforced on the server rather than relying only on frontend controls.

- Server-side authentication and role-based access control.
- Request ownership verification.
- Zod request payload validation.
- Centralized workflow transition validation.
- Supabase Row Level Security policies.
- PostgreSQL atomic status transitions.
- Structured API error responses.
- Environment variables for sensitive credentials.

The database transition function uses row-level locking and status validation to prevent conflicting concurrent transitions.

## 10. Testing and Quality Checks

Run the following commands from the project root.

### Lint

```bash
npm run lint
```

### Production build

```bash
npm run build
```

Both commands should complete successfully before deployment.

### Production local test

```bash
npm run start
```

Open `http://localhost:3000` and test the application using Creator and Reviewer accounts.

### Acceptance test checklist

| Test | Expected result |
|---|---|
| Create request with invalid title | 400 Bad Request |
| Creator creates valid request | 201 Created |
| Creator submits Draft | Submitted |
| Reviewer attempts to create request | 403 Forbidden |
| Creator attempts approval | 403 Forbidden |
| Reviewer approves Submitted request | Approved |
| Reviewer rejects Submitted request | Rejected |
| Creator cancels Draft | Cancelled |
| Creator cancels Submitted | Cancelled |
| Creator cancels Approved/Rejected request | 409 Conflict |
| Approve or reject Draft | 409 Conflict |
| Creator accesses another Creator's request | 403 Forbidden |
| Reviewer lists requests | Can view all requests |

For database-backed tests, verify both the API response and the corresponding database record.

## 11. Project Structure

```text
prewise-request-management/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── requests/
│   │   │   ├── extract/
│   │   │   ├── logout/
│   │   │   └── demo-role/
│   │   ├── dashboard/
│   │   └── ...
│   ├── components/
│   │   └── dashboard-client.tsx
│   ├── lib/
│   │   ├── auth.ts
│   │   ├── validation.ts
│   │   ├── workflow.ts
│   │   ├── request-service.ts
│   │   └── errors.ts
│   └── types/
│       └── request.ts
├── supabase/
│   └── schema.sql
├── public/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## 12. GitHub Setup

Create a new **public** repository on GitHub named `prewise-request-management`. Do not initialize the repository with an additional README.

From the project root, execute:

```bash
git init
git add .
git status
git commit -m "Build RequestFlow request management application"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/prewise-request-management.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your GitHub username. Before pushing, confirm that `.env.local` and all secret files are excluded from Git. If any secret was accidentally committed, revoke or rotate it immediately; removing it in a later commit does not remove it from Git history.

## 13. Vercel Deployment

Deploy the application using Supabase-backed mode. Do not use in-memory demo mode for production because serverless instances do not share persistent application memory.

1. Push the project to GitHub.
2. Visit [Vercel](https://vercel.com/) and sign in using your GitHub account.
3. Select **Add New → Project** and import the `prewise-request-management` repository.
4. Keep the framework preset as Next.js.
5. Configure these Production environment variables:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
```

6. Do not enable demo authentication in production.
7. Click **Deploy**.
8. Open the generated Vercel URL and sign in using the provisioned Creator and Reviewer accounts.
9. Test request creation, submission, approval, rejection, cancellation, and persistence.

If deployment fails, inspect the Vercel Build Logs, fix the issue locally, run lint and build again, push the correction, and redeploy.

## 14. Demo Walkthrough

Record a 3–5 minute screen recording demonstrating the main application workflow.

1. Introduce RequestFlow and its technology stack.
2. Sign in as a Creator.
3. Demonstrate AI-assisted request drafting using Gemini.
4. Review and edit the extracted title, description, category, and priority.
5. Create and submit a request.
6. Sign out and sign in as a Reviewer.
7. Open the review queue and approve or reject a submitted request.
8. Sign back in as Creator and show the updated request status.
9. Briefly explain server-side role checks, Zod validation, Supabase, and atomic workflow transitions.

Do not show API keys, passwords, service-role credentials, or other sensitive information in the recording. Upload the recording to a shareable location, such as Google Drive, and provide the video link if requested by the recruiter.

## 15. Assumptions and Design Decisions

- The application has two roles: Creator and Reviewer.
- User accounts are provisioned through Supabase authentication.
- New users receive the default Creator role.
- Reviewer privileges are assigned through the database by an authorized administrator.
- Creators can access their own requests; Reviewers can view requests across Creators.
- Workflow transitions are validated on the server and database.
- Supabase/PostgreSQL is used for persistent deployed data.
- Local demo mode is available for exploring the application without cloud credentials.
- Gemini is used for optional structured request extraction.
- Manual request creation does not depend on AI availability.
- Comments, attachments, audit history, and advanced analytics are outside the implemented scope.

## 16. Submission Checklist

- [ ] Public GitHub repository is accessible.
- [ ] README contains installation instructions and design assumptions.
- [ ] `.env.local` and API keys are not committed.
- [ ] `npm run lint` completes successfully.
- [ ] `npm run build` completes successfully.
- [ ] Supabase-backed deployment is working.
- [ ] Creator and Reviewer workflows have been tested.
- [ ] Gemini extraction works in the deployed application.
- [ ] Demo video has been recorded, if required.

### Submission Details

- **GitHub Repository:** Add your public repository URL.
- **Live Deployment:** Add your Vercel URL.
- **Demo Video:** Add your shareable recording link, if requested.

---

**RequestFlow — Prewise Digital Full Stack Assignment**

Built with Next.js, TypeScript, Supabase, PostgreSQL, Zod, and Google Gemini.
