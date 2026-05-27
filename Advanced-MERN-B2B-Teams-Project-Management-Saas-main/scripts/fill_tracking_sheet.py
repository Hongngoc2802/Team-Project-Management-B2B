"""
Fill the Teams Project Management sprint tracking workbook in-place.

Reads:  Teams_Projects_SS2CLC03 (2).xlsx
Writes:
  - B10 project title (FoodMap AI -> Teams Project Management)
  - TASK NAME (col E) and DESCRIPTION (col G) for empty task rows
  - Weekly Project Management report (rows 65–69, weeks 2–6)

Tasks mirror the actual app being built: a multi-tenant B2B project
management web app (workspaces, members, projects, tasks, RBAC, analytics
and a Gemini-powered AI assistant) on top of NodeJS + ReactJS.
"""
from __future__ import annotations
import os
from openpyxl import load_workbook
from openpyxl.styles import Alignment

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, "Teams_Projects_SS2CLC03 (2).xlsx")

# Column indexes (1-based)
COL_TASK = 5
COL_DESC = 7

# (row, task_name, description) — only for rows where TASK NAME is empty.
TASK_FILLS: list[tuple[int, str, str]] = [
    # ---------------- SPRINT 2 (Mar 21–27) ----------------
    (29, "Initialize Frontend Project (React + Vite + Tailwind + shadcn/ui)",
     "Bootstrap the Vite + ReactJS workspace, set up TailwindCSS, shadcn/ui, "
     "ESLint, absolute imports and the base folder structure (page, "
     "components, hooks, lib, types). Push the boilerplate to GitHub on the "
     "`main` branch."),
    (30, "Set Up Backend Skeleton (NodeJS + Express + Mongoose)",
     "Create the Express + TypeScript backend, wire up Mongoose, dotenv, "
     "central error handler middleware, async wrapper, base health-check "
     "route and modular routing per resource (auth, user, workspace, "
     "member, project, task)."),
    (31, "Configure Repository, Branch Strategy & Code Conventions",
     "Document the branching model (main/dev/feature-*), set up GitHub "
     "Actions for lint + type-check on PRs, add CONTRIBUTING.md and a shared "
     "Prettier config so the whole team works with the same style."),

    # ---------------- SPRINT 3 (Mar 28–Apr 3) ----------------
    (33, "Implement Authentication API (Email/Password + Cookie Session)",
     "Build register/login/logout endpoints with bcrypt password hashing, "
     "Passport local strategy and cookie-session. Add the User and Account "
     "Mongoose models and Zod validation."),
    (34, "Build Sign Up / Sign In Pages on Frontend",
     "Implement the sign-up and sign-in pages with React Hook Form + Zod, "
     "wire them to the auth API via Axios `withCredentials`, persist the "
     "session, and add a protected-route HOC to guard the app shell."),
    (35, "Workspace Module — Create / Switch / Settings",
     "Implement the Workspace schema, the create-workspace dialog, "
     "workspace switcher in the sidebar, and the Settings → General page "
     "(rename, description, delete with OWNER guard)."),
    (36, "Member Invite Flow (Invite Code + Join + Members Page)",
     "Generate a per-workspace invite code, build the public /invite/:code "
     "join route, and implement the Members page (list, search, role "
     "badge) backed by the Member collection."),
    (37, "Roles & Permissions (OWNER / ADMIN / MEMBER) + RBAC Middleware",
     "Seed roles & permissions, add the role guard / `roleGuard()` "
     "utility on the backend, and apply it to every workspace, project, "
     "task and member endpoint."),
    (38, "Sidebar Navigation + Workspace Switcher Polish",
     "Polish the collapsible sidebar (active route highlighting, keyboard "
     "shortcut to switch workspaces) and add breadcrumbs in the header for "
     "deep navigation."),

    # ---------------- SPRINT 4 (Apr 4–11) ----------------
    (40, "Project CRUD (Create / Edit / Delete / List)",
     "Implement the Project schema (name, emoji, description, workspace), "
     "the create-project dialog, project list & detail pages, and the "
     "edit/delete actions guarded by ADMIN/OWNER permissions."),
    (41, "Task Module — Schema, CRUD API & Validation",
     "Define the Task schema (title, description, status, priority, "
     "assignee, dueDate, taskCode), the per-project CRUD endpoints, "
     "Mongoose transactions where needed, and shared Zod validators."),
    (42, "Unit Tests for Auth & Task Modules",
     "Add Jest + Supertest coverage for register/login/logout, the role "
     "guard, and the task service (create, update status, filter, "
     "permissions). Configure CI to fail PRs below 70% coverage."),
    (43, "Integrate Gemini AI Assistant (Backend + Workspace Context)",
     "Add `/api/ai/status` and `/api/ai/chat` endpoints. Build the "
     "`buildWorkspaceContext()` helper that injects project list and "
     "task counts into the system prompt so replies stay grounded in real "
     "data."),
    (44, "AI Assistant Floating Panel (Frontend Chat UI)",
     "Add the floating ✨ button + side-sheet panel with multi-turn "
     "history, prompt suggestions, model badge, error toast with rollback "
     "and a graceful 'API key missing' state."),
    (45, "Task Filters, Search & Pagination",
     "Add status / priority / assignee / due-date filters, debounced "
     "keyword search, server-side pagination (`pageNumber`, `pageSize`) "
     "and URL-state preservation via `nuqs`."),
    (46, "Analytics Dashboard (Status / Priority / Overdue Counts)",
     "Build the workspace and per-project analytics endpoints with "
     "MongoDB aggregation, then the dashboard cards (Total / Overdue / "
     "Completed) and the per-project status breakdown widget."),
    (47, "Google OAuth Sign-In Integration",
     "Add Passport `passport-google-oauth20`, the /api/auth/google + "
     "/api/auth/google/callback routes, link the resulting Account doc "
     "to the User, and the 'Sign in with Google' button on the FE."),

    # ---------------- SPRINT 5 (Apr 12–18) — IN PROGRESS ----------------
    (49, "Performance Optimization (Indexes, Aggregations, Lazy Routes)",
     "Add Mongoose indexes (workspace+status, workspace+assignedTo), "
     "rewrite analytics queries as `$facet` aggregations, code-split "
     "routes with `React.lazy`, and memoize heavy task-list rows."),
    (50, "Responsive UI Polish (Mobile / Tablet)",
     "Audit every page on iPhone SE / iPad / desktop breakpoints. Fix "
     "overflowing tables, sticky filter bar on mobile, bottom-sheet "
     "pattern for the filter modal and tap-target sizes."),
    (51, "Accessibility & Toast/Error Handling Polish",
     "Run Lighthouse + axe; add proper aria-labels, focus management for "
     "modals, semantic landmarks, consistent toast error messages and "
     "401 redirect to /sign-in. Target Lighthouse a11y ≥ 90."),
    (52, "Bug Fixes from QA Round 1",
     "Triage the issues logged during internal QA (broken pagination on "
     "filter change, member role select stuck on 'Member', taskCode "
     "collisions on bulk seed). Fix, write regression tests, close the "
     "tickets."),
    (53, "End-to-End Testing (Cypress)",
     "Author Cypress flows for the four golden paths: sign-up → create "
     "workspace → invite member → create task. Run them headlessly in "
     "CI as a quality gate before the final release branch."),

    # ---------------- SPRINT 6 (Apr 19–25) ----------------
    (55, "Prepare Final Report, Demo Slides & Submission",
     "Write the final project report (architecture, RBAC model, AI "
     "integration, lessons learned), record the demo video, prepare "
     "slides for the defense, and package the source + deployment "
     "instructions (docker-compose + setup.sh)."),
]

# Descriptions for already-named SPRINT 1 / 2 rows that are still empty.
EXTRA_DESCRIPTIONS: dict[int, str] = {
    22: ("Write the project description document: scope, target users "
         "(B2B teams / SMBs), MVP feature list, success metrics and the "
         "tech-stack rationale (MERN + TypeScript)."),
    23: ("Map the user journey from landing page through sign up → "
         "create workspace → invite a teammate → create a project → "
         "create + assign tasks. Produce wireframe-level Figma flow."),
    24: ("Design high-fidelity Figma mockups for the main screens "
         "(sign in / sign up, dashboard, members, project detail, task "
         "drawer) including responsive layouts and dark/light themes."),
    25: ("Document the high-level system architecture: front/back "
         "boundaries, MongoDB collections, third-party services "
         "(Gemini, Google OAuth), env variables and deployment topology."),
    27: ("Define the Mongoose schemas (User, Account, Workspace, Member, "
         "Role, Project, Task), relationships, indexes (email unique, "
         "workspace+assignedTo, taskCode unique) and migration plan."),
    28: ("Specify every REST endpoint (path, method, request/response "
         "shape, error codes, auth + role requirements) in a shared "
         "Google Sheet the whole team can review."),
}

# (week_col, {row: text}) — Project Management section, weeks 2..6
WEEKLY_REPORT: dict[int, dict[int, str]] = {
    # Week 2: 21/3 - 27/3/2026 (col F / 6)
    6: {
        65: ("Database schema & REST API specification finalized; frontend "
             "(Vite/React/Tailwind) and backend (Node/Express/Mongoose) "
             "skeletons set up; GitHub repository, CI lint workflow and "
             "shared code conventions agreed across the team."),
        66: ("Aligning Mongoose schema choices (refs vs embedded) with the "
             "RBAC and analytics needs without over-engineering the MVP."),
        67: ("Looked up MongoDB best-practices for many-to-many membership, "
             "ran a small spike on aggregation pipelines for analytics, and "
             "split unclear schema decisions into smaller PRs to discuss in "
             "review."),
        68: ("Implement authentication (email/password + cookie session), "
             "the workspace module, the invite flow and the RBAC middleware."),
        69: "None.",
    },
    # Week 3: 28/3 - 3/4/2026 (col G / 7)
    7: {
        65: ("Auth, workspace CRUD, member invite-by-code flow and roles "
             "& permissions (OWNER / ADMIN / MEMBER) all shipped end-to-end. "
             "Sidebar workspace switcher and members page live."),
        66: ("CORS + cookie domain mismatches between the Vite dev server "
             "and the Express backend. Designing the role guard so it "
             "works uniformly across workspace, project and task routes."),
        67: ("Standardized on `withCredentials` + a single `FRONTEND_ORIGIN` "
             "env var. Built a small `roleGuard()` utility that takes a "
             "permission and is applied as middleware on every protected "
             "route — pair-reviewed by Tiệp & Quang Anh."),
        68: ("Build the Project + Task modules, integrate the Gemini AI "
             "assistant (backend service + floating UI panel), add filters, "
             "search, pagination, and the analytics dashboard."),
        69: "None.",
    },
    # Week 4: 4/4 - 11/4/2026 (col H / 8)
    8: {
        65: ("Project + Task CRUD, filters, server-side pagination and the "
             "analytics dashboard live. Gemini AI assistant integrated "
             "(backend service with workspace-context prompt + floating "
             "chat panel). Google OAuth sign-in and unit tests added."),
        66: ("Designing prompts so AI replies stay grounded in real "
             "workspace data — without that the model occasionally invented "
             "project/task names. taskCode collisions on the seed data "
             "(only 4096 codes available)."),
        67: ("Built a `buildWorkspaceContext()` helper that ships project "
             "list + status counts in the system prompt and instructs the "
             "model to refuse if data is missing. Replaced the 3-char "
             "taskCode with a monotonic `task-NNNN` generator in the "
             "seeder."),
        68: ("Polish performance (indexes, aggregations, lazy routes), "
             "responsive layout, a11y, and run a first QA pass."),
        69: "None.",
    },
    # Week 5: 12/4 - 18/4 (col I / 9)
    9: {
        65: ("MongoDB indexes added (workspace+status, workspace+assignedTo), "
             "analytics rewritten as `$facet` aggregations, lazy-loaded "
             "route bundles in place, mobile/tablet breakpoints fixed, "
             "Lighthouse a11y/SEO scores above 90, first QA round closed, "
             "Cypress smoke flows running."),
        66: ("Slow first paint on the dashboard (large aggregation payload) "
             "and a couple of focus-trap regressions on the create-task "
             "modal."),
        67: ("Cached the analytics endpoint response per-workspace for 30s, "
             "code-split the dashboard route, and rewrote the modal on top "
             "of Radix Dialog to inherit its focus-management for free."),
        68: ("Final QA round, complete end-to-end Cypress coverage, and "
             "prepare the report + slides + demo video for the defense."),
        69: "None.",
    },
    # Week 6: 19/4 - 25/4 (col J / 10)
    10: {
        65: ("Final QA round closed; deployment to staging verified; final "
             "project report written; demo video recorded; presentation "
             "slides finalized; source + docker-compose + setup.sh "
             "packaged for handover."),
        66: ("Compressing the demo into the time budget while still showing "
             "auth, workspace switching, RBAC, projects, tasks, analytics "
             "dashboard and the AI assistant."),
        67: ("Wrote a tight script with timestamps and rehearsed twice; "
             "pre-recorded a fallback video in case the live demo "
             "encounters network issues during the defense."),
        68: ("Submit the project, attend the defense interview "
             "(\"Nộp dự án + phỏng vấn\")."),
        69: "None.",
    },
}

WRAP = Alignment(wrap_text=True, vertical="top")


def main() -> None:
    if not os.path.exists(PATH):
        raise SystemExit(f"File not found: {PATH}")

    wb = load_workbook(PATH)
    ws = wb["Group 6"]

    # 0. Rename the project title.
    title_cell = ws.cell(row=10, column=2)
    if isinstance(title_cell.value, str):
        title_cell.value = "Project Title: Teams Project Management"

    filled_tasks = 0
    filled_descriptions = 0
    skipped = 0

    # 1. TASK NAME + DESCRIPTION on planned rows.
    for row, name, desc in TASK_FILLS:
        existing_name = ws.cell(row=row, column=COL_TASK).value
        if existing_name in (None, ""):
            ws.cell(row=row, column=COL_TASK, value=name).alignment = WRAP
            filled_tasks += 1
        else:
            skipped += 1
        existing_desc = ws.cell(row=row, column=COL_DESC).value
        if existing_desc in (None, ""):
            ws.cell(row=row, column=COL_DESC, value=desc).alignment = WRAP
            filled_descriptions += 1

    # 2. DESCRIPTION on rows already named (sprint 1 + 2 leftovers).
    for row, desc in EXTRA_DESCRIPTIONS.items():
        if ws.cell(row=row, column=COL_DESC).value in (None, ""):
            ws.cell(row=row, column=COL_DESC, value=desc).alignment = WRAP
            filled_descriptions += 1

    # 3. Weekly Project Management report.
    weekly_filled = 0
    for col, by_row in WEEKLY_REPORT.items():
        for row, value in by_row.items():
            if ws.cell(row=row, column=col).value in (None, ""):
                ws.cell(row=row, column=col, value=value).alignment = WRAP
                weekly_filled += 1

    wb.save(PATH)

    print(f"Project title set to 'Teams Project Management'.")
    print(
        f"Filled {filled_tasks} task names, {filled_descriptions} descriptions, "
        f"{weekly_filled} weekly-report cells."
    )
    if skipped:
        print(f"Skipped {skipped} task rows that already had a name.")


if __name__ == "__main__":
    main()
