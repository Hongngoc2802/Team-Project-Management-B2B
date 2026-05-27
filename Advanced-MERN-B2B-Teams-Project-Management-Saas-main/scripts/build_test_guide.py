"""
Generate `TeamSync_Test_Guide.xlsx` with demo credentials and step-by-step
test scenarios. Run: `python3 scripts/build_test_guide.py`.
"""
from __future__ import annotations

import os
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.table import Table, TableStyleInfo


ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_PATH = os.path.join(ROOT, "TeamSync_Test_Guide.xlsx")

# ---------------------------------------------------------------------------
# Styling helpers
# ---------------------------------------------------------------------------
NAVY = "1F3864"
BLUE = "2E75B6"
LIGHT_BLUE = "D9E1F2"
GREEN = "548235"
LIGHT_GREEN = "E2EFDA"
ORANGE = "C65911"
LIGHT_ORANGE = "FCE4D6"
GREY = "808080"
LIGHT_GREY = "F2F2F2"
WHITE = "FFFFFF"

TITLE_FONT = Font(name="Calibri", size=18, bold=True, color=WHITE)
H2_FONT = Font(name="Calibri", size=12, bold=True, color=WHITE)
HEADER_FONT = Font(name="Calibri", size=11, bold=True, color=WHITE)
BODY_FONT = Font(name="Calibri", size=11)
BODY_BOLD = Font(name="Calibri", size=11, bold=True)
SMALL_FONT = Font(name="Calibri", size=10, color=GREY, italic=True)

THIN = Side(style="thin", color="BFBFBF")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)

WRAP_TOP = Alignment(wrap_text=True, vertical="top")
WRAP_CENTER = Alignment(wrap_text=True, vertical="center")
CENTER = Alignment(horizontal="center", vertical="center", wrap_text=True)


def fill(color: str) -> PatternFill:
    return PatternFill("solid", fgColor=color)


def title_row(ws, row: int, text: str, span: int, color: str = NAVY) -> None:
    ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=span)
    cell = ws.cell(row=row, column=1, value=text)
    cell.font = TITLE_FONT
    cell.fill = fill(color)
    cell.alignment = CENTER
    ws.row_dimensions[row].height = 32


def section_row(ws, row: int, text: str, span: int, color: str = BLUE) -> None:
    ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=span)
    cell = ws.cell(row=row, column=1, value=text)
    cell.font = H2_FONT
    cell.fill = fill(color)
    cell.alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[row].height = 24


def write_header(ws, row: int, headers: list[str], color: str = BLUE) -> None:
    for col, text in enumerate(headers, start=1):
        cell = ws.cell(row=row, column=col, value=text)
        cell.font = HEADER_FONT
        cell.fill = fill(color)
        cell.alignment = CENTER
        cell.border = BORDER
    ws.row_dimensions[row].height = 26


def write_row(ws, row: int, values: list, *, zebra: bool = False) -> None:
    for col, val in enumerate(values, start=1):
        cell = ws.cell(row=row, column=col, value=val)
        cell.font = BODY_FONT
        cell.alignment = WRAP_TOP
        cell.border = BORDER
        if zebra:
            cell.fill = fill(LIGHT_GREY)


def autosize(ws, widths: list[int]) -> None:
    for idx, width in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(idx)].width = width


# ---------------------------------------------------------------------------
# Workbook
# ---------------------------------------------------------------------------
wb = Workbook()

# =========================================================================
# Sheet 1: Overview
# =========================================================================
ws = wb.active
ws.title = "Overview"
autosize(ws, [22, 70])

title_row(ws, 1, "TeamSync — Test & Demo Guide", 2, NAVY)

ws.cell(row=2, column=1, value="Project").font = BODY_BOLD
ws.cell(row=2, column=2, value="TeamSync — Multi-tenant B2B project management SaaS (MERN + TS)")

rows = [
    ("Frontend URL", "http://localhost:3000"),
    ("Backend URL", "http://localhost:8000/api"),
    ("MongoDB", "mongodb://localhost:27017/teamsync_db?replicaSet=rs0"),
    ("Demo password", "Password@123  (shared by ALL demo users)"),
    ("Workspaces", "Acme Corp · Globex Marketing · Initech Engineering"),
    ("Projects", "15 (5 per workspace on average)"),
    ("Tasks", "≈ 500 tasks distributed across status / priority / assignees / due dates"),
    ("Users", "1 Owner · 2 Admin · 12 Member  (every user joined every workspace)"),
    ("AI assistant", "Floating ✨ button (bottom-right). Requires GEMINI_API_KEY in backend/.env."),
    ("AI Task Generator", "Per-project '✨ Generate with AI' button. Type a description → bulk-create tasks. Same key as the chat assistant."),
    ("Realtime", "Socket.IO live sync. Bell icon in header opens the workspace activity feed."),
    ("Kanban Board", "Per-project Board view with drag-and-drop across 5 columns. Reachable via 'Board view' button on project page."),
    ("Setup command", "./setup.sh   (prepare env + docker stack + seed roles + demo data)"),
    ("Re-seed demo", "docker compose exec backend npm run seed:demo"),
    ("Tear down", "./setup.sh --down   (or `docker compose down -v` to wipe data too)"),
    ("Demo flow tab", "→ Open the 'Role Walkthroughs' sheet for the live presentation script."),
]
for i, (k, v) in enumerate(rows, start=3):
    a = ws.cell(row=i, column=1, value=k)
    a.font = BODY_BOLD
    a.alignment = WRAP_TOP
    a.fill = fill(LIGHT_BLUE)
    a.border = BORDER
    b = ws.cell(row=i, column=2, value=v)
    b.font = BODY_FONT
    b.alignment = WRAP_TOP
    b.border = BORDER

ws.cell(row=len(rows) + 4, column=1,
        value="Tip: keep this file open during the demo. The 'Test Cases' tab is the script to follow live.").font = SMALL_FONT
ws.merge_cells(start_row=len(rows) + 4, start_column=1, end_row=len(rows) + 4, end_column=2)


# =========================================================================
# Sheet 2: Credentials
# =========================================================================
ws = wb.create_sheet("Credentials")
autosize(ws, [10, 26, 30, 18, 60])

title_row(ws, 1, "Demo Accounts (password = Password@123)", 5, NAVY)
write_header(ws, 2, ["#", "Name", "Email (login)", "Role", "What to demo with this user"], BLUE)

USERS = [
    ("Demo Owner",   "owner@teamsync.demo",   "OWNER",
     "All-powerful: create/delete workspace, change roles, invite members, full CRUD on every project & task."),
    ("Alice Nguyen", "alice@teamsync.demo",   "ADMIN",
     "Workspace admin: invite/remove members, manage projects & tasks, but cannot delete the workspace itself."),
    ("Brian Tran",   "brian@teamsync.demo",   "ADMIN",
     "Second admin — useful to demo concurrent admin actions and audit logs."),
    ("Charlie Pham", "charlie@teamsync.demo", "MEMBER",
     "Standard member: can view all projects/tasks, edit only what they're assigned to."),
    ("Diana Le",     "diana@teamsync.demo",   "MEMBER", "Member; assigned to many tasks across projects."),
    ("Ethan Vu",     "ethan@teamsync.demo",   "MEMBER", "Member; useful for reassigning a task during the demo."),
    ("Fiona Hoang",  "fiona@teamsync.demo",   "MEMBER", "Member."),
    ("George Bui",   "george@teamsync.demo",  "MEMBER", "Member."),
    ("Hannah Do",    "hannah@teamsync.demo",  "MEMBER", "Member."),
    ("Ivan Cao",     "ivan@teamsync.demo",    "MEMBER", "Member."),
    ("Julia Mai",    "julia@teamsync.demo",   "MEMBER", "Member."),
    ("Kevin Lam",    "kevin@teamsync.demo",   "MEMBER", "Member."),
    ("Linh Phan",    "linh@teamsync.demo",    "MEMBER", "Member."),
    ("Minh Dang",    "minh@teamsync.demo",    "MEMBER", "Member."),
    ("Nora Trinh",   "nora@teamsync.demo",    "MEMBER", "Member."),
]

ROLE_FILL = {
    "OWNER":  fill("F4B084"),
    "ADMIN":  fill("FFE699"),
    "MEMBER": fill("C6E0B4"),
}

for i, (name, email, role, hint) in enumerate(USERS, start=1):
    r = i + 2
    write_row(ws, r, [i, name, email, role, hint], zebra=(i % 2 == 0))
    ws.cell(row=r, column=4).fill = ROLE_FILL[role]
    ws.cell(row=r, column=4).alignment = CENTER
    ws.cell(row=r, column=4).font = BODY_BOLD


# =========================================================================
# Sheet 3: Test Cases (the live demo script)
# =========================================================================
ws = wb.create_sheet("Test Cases")
autosize(ws, [6, 16, 26, 50, 40, 14, 18])

title_row(ws, 1, "Step-by-step Test Scenarios", 7, NAVY)
write_header(
    ws, 2,
    ["TC#", "Module", "Scenario", "Steps", "Expected result", "Login as", "Status"],
    BLUE,
)

TCS: list[tuple] = [
    ("TC01", "Auth", "Login with email/password (happy path)",
     "1. Open http://localhost:3000\n2. Click 'Sign in'\n3. Enter email + password Password@123\n4. Submit",
     "Redirected to dashboard. Top-right shows the user avatar/name. The default workspace is selected.",
     "owner@teamsync.demo"),
    ("TC02", "Auth", "Login with invalid password",
     "1. Try logging in with the right email and a wrong password",
     "Inline error toast 'Invalid credentials'. No redirect. No session cookie set.",
     "any user"),
    ("TC03", "Auth", "Logout invalidates the session",
     "1. While logged in, click avatar → Logout\n2. Try to revisit /workspace/.../dashboard directly",
     "User is bounced back to / (sign in). API calls to /api/user/current return 401.",
     "any user"),
    ("TC04", "Auth", "Google Sign-In (optional)",
     "1. Configure GOOGLE_CLIENT_ID/SECRET in backend/.env, restart backend\n2. Click 'Sign in with Google'",
     "Redirect to Google consent → callback → dashboard. A new account is provisioned with a default workspace.",
     "(any Google account)"),

    ("TC05", "Workspace", "Switch between demo workspaces",
     "1. Click the workspace switcher (sidebar)\n2. Select 'Globex Marketing'",
     "Sidebar projects list refreshes to Globex projects. URL updates to /workspace/<id>/...",
     "owner@teamsync.demo"),
    ("TC06", "Workspace", "Create a brand-new workspace",
     "1. Sidebar → '+ Create workspace'\n2. Name 'Demo WS', description 'Live demo'\n3. Submit",
     "New workspace appears in switcher and becomes active. Owner is auto-added with OWNER role.",
     "owner@teamsync.demo"),
    ("TC07", "Workspace", "Edit workspace settings",
     "1. Settings → General → rename 'Acme Corp' to 'Acme Corp (renamed)'\n2. Save",
     "Toast 'Workspace updated'. Sidebar reflects new name on every page.",
     "owner@teamsync.demo"),
    ("TC08", "Workspace", "Delete workspace is restricted to OWNER",
     "1. Login as alice@teamsync.demo (ADMIN)\n2. Settings → General → look for Delete button",
     "Delete option is hidden or disabled. API rejects with 403 if called directly.",
     "alice@teamsync.demo"),

    ("TC09", "Members", "View members list",
     "1. Open Members page of any workspace",
     "Table shows 15 demo users with their roles. Search input filters in real time.",
     "owner@teamsync.demo"),
    ("TC10", "Members", "Invite member via link",
     "1. Members → 'Invite' → copy invite URL\n2. Open URL in incognito and sign up a new user\n3. Accept the invite",
     "New user is added to the workspace as MEMBER. Members list count increases by 1.",
     "owner@teamsync.demo + new user"),
    ("TC11", "Members", "Change member role",
     "1. Members table → row of charlie@teamsync.demo → role select → ADMIN\n2. Confirm",
     "Role updates without reload. Charlie can now perform admin-only actions (verify by re-login).",
     "owner@teamsync.demo"),
    ("TC12", "Members", "Member cannot change roles",
     "1. Login as charlie@teamsync.demo\n2. Open Members page",
     "Role select inputs are disabled. Direct API call returns 403 with permission error.",
     "charlie@teamsync.demo"),

    ("TC13", "Project", "Create a project",
     "1. Sidebar → '+ Create project'\n2. Name 'Q4 Launch', emoji 🚀, description 'Test'\n3. Submit",
     "Project appears in sidebar and on Projects page. Empty task list shown.",
     "alice@teamsync.demo"),
    ("TC14", "Project", "Edit a project",
     "1. Open 'Mobile App v2' → Settings\n2. Change emoji to 📱✨, save",
     "Emoji + name update everywhere (sidebar, breadcrumbs, task badges).",
     "owner@teamsync.demo"),
    ("TC15", "Project", "Delete a project",
     "1. Settings → Delete project → confirm",
     "Project disappears from sidebar. Its tasks are removed. Direct URL returns 404.",
     "owner@teamsync.demo"),

    ("TC16", "Task", "Browse paginated task list",
     "1. Open 'Web Platform Revamp' → Tasks\n2. Scroll / use 'Load more'",
     "Tasks load in pages (default 10 per page). Total count matches DB (~25-45 per project).",
     "owner@teamsync.demo"),
    ("TC17", "Task", "Filter by status / priority / assignee",
     "1. Apply Status=IN_PROGRESS, Priority=HIGH, Assignee=Diana Le\n2. Combine filters",
     "List filters in real time, URL query params update, total count reflects filtered set.",
     "owner@teamsync.demo"),
    ("TC18", "Task", "Search tasks by title",
     "1. Type 'authentication' in the search box",
     "Only matching tasks remain. Empty state shown if no match.",
     "owner@teamsync.demo"),
    ("TC19", "Task", "Create a task",
     "1. Tasks → 'Create'\n2. Title 'Sample task', priority HIGH, status TODO, assignee = Diana, due tomorrow\n3. Save",
     "Task appears at top with the right badges. Generated taskCode is unique (e.g. task-0525).",
     "alice@teamsync.demo"),
    ("TC20", "Task", "Edit a task (drag status)",
     "1. Open the task detail drawer\n2. Change status to DONE",
     "Status badge turns green. Analytics widget on dashboard updates within seconds.",
     "alice@teamsync.demo"),
    ("TC21", "Task", "Delete a task",
     "1. Task detail → '...' → Delete",
     "Task disappears from list. API returns 200. Re-opening the link returns 404.",
     "owner@teamsync.demo"),
    ("TC22", "Task", "Member can edit only their own tasks",
     "1. Login as charlie@teamsync.demo\n2. Try to edit a task assigned to someone else",
     "Edit form is read-only / 'Save' is disabled. API returns 403 if forced.",
     "charlie@teamsync.demo"),

    ("TC23", "Dashboard", "Workspace analytics summary",
     "1. Open the Dashboard tab of 'Acme Corp'",
     "Cards show Total / Overdue / Completed task counts > 0 (sample data is large enough to be meaningful).",
     "owner@teamsync.demo"),
    ("TC24", "Dashboard", "Per-project analytics",
     "1. Open any project → metrics block",
     "Status breakdown chart is non-empty and aligns with the task list under the chart.",
     "owner@teamsync.demo"),

    ("TC25", "RBAC", "Cross-workspace isolation",
     "1. Login as alice@teamsync.demo\n2. Note one task ID in 'Globex Marketing'\n3. Switch to 'Initech Engineering'\n4. Try to GET /api/task/<id-from-globex>",
     "API returns 404/403. UI never leaks tasks from another workspace.",
     "alice@teamsync.demo"),
    ("TC26", "RBAC", "Permission denied error shape",
     "1. Login as nora@teamsync.demo (MEMBER)\n2. Call DELETE /api/project/<any-id> via DevTools",
     "Response 403 with errorCode='ACCESS_UNAUTHORIZED' (or equivalent). UI shows toast.",
     "nora@teamsync.demo"),

    ("TC27", "Session", "Cookie session survives reload",
     "1. Login → close tab → reopen http://localhost:3000",
     "Still logged in (24h cookie). No need to re-enter credentials.",
     "any user"),
    ("TC28", "Session", "Cookie session expires after configured TTL",
     "1. Set SESSION_EXPIRES_IN=1m, restart backend, login\n2. Wait > 1 minute\n3. Make any API call",
     "Cookie invalidated. UI redirects to sign-in.",
     "any user"),

    ("TC29", "Re-seed", "Reset demo data on demand",
     "1. docker compose exec backend npm run seed:demo",
     "All workspaces / projects / tasks / users are wiped and recreated. Console prints credentials block.",
     "(host shell)"),
    ("TC30", "Performance", "Large dataset handling",
     "1. Open the largest project (Mobile App v2)\n2. Scroll task list rapidly, change filters",
     "List remains responsive (<150ms re-render). Backend queries return within 100-200ms locally.",
     "owner@teamsync.demo"),

    ("TC31", "AI Assistant", "Status check (key not configured)",
     "1. Leave GEMINI_API_KEY empty in backend/.env, restart backend\n2. Click the floating ✨ button (bottom-right)",
     "Panel opens with text 'Add GEMINI_API_KEY to backend/.env to enable the assistant.' Input is disabled.",
     "any user"),
    ("TC32", "AI Assistant", "Happy path: ask about workspace progress",
     "1. Set GEMINI_API_KEY in backend/.env, restart backend\n2. Open Acme Corp workspace\n3. Click ✨ → click 'Summarize this workspace's progress in 5 bullets.'",
     "AI replies with 5 concise bullets referencing the real project names and task counts (no fabricated data).",
     "owner@teamsync.demo"),
    ("TC33", "AI Assistant", "Multi-turn conversation",
     "1. Send: 'Which project has the most overdue tasks?'\n2. After reply, send: 'Draft an email to that project's team.'",
     "Second reply references the project from the first turn (history is preserved). Both replies stream into the panel.",
     "owner@teamsync.demo"),
    ("TC34", "AI Assistant", "Workspace context isolation",
     "1. Switch to 'Globex Marketing'\n2. Ask: 'List my projects'",
     "Reply lists only Globex projects; never leaks Acme or Initech project names.",
     "owner@teamsync.demo"),
    ("TC35", "AI Assistant", "Error handling on bad API key",
     "1. Set GEMINI_API_KEY=invalid in backend/.env, restart\n2. Send any message",
     "Toast 'AI assistant error' with status code from Gemini. The panel rolls back the user message so they can retry.",
     "any user"),
    ("TC36", "AI Assistant", "Member can use the assistant",
     "1. Login as charlie@teamsync.demo\n2. Open ✨ panel and ask 'What tasks are assigned to me?'",
     "Reply works exactly like for the owner — AI route is gated by isAuthenticated only, not by role.",
     "charlie@teamsync.demo"),

    # -------- Realtime collaboration (Socket.IO) -----------------------
    ("TC37", "Realtime", "Live task sync across two browsers",
     "1. Tab A: login as owner@teamsync.demo, open Acme Corp → Web Platform Revamp\n2. Tab B (incognito): login as alice@teamsync.demo, open the same project\n3. In tab A, change a task's status",
     "Tab B reflects the new status within ~200ms without any reload. The dashboard counts also update.",
     "owner@teamsync.demo + alice@teamsync.demo"),
    ("TC38", "Realtime", "Live activity feed (bell icon)",
     "1. With both tabs from TC37 open, click the bell icon in the header on tab B\n2. In tab A, create a new task",
     "Tab B's activity panel adds a new entry 'Demo Owner created task ...' in real time. Bell badge increments when the panel is closed.",
     "owner@teamsync.demo + alice@teamsync.demo"),
    ("TC39", "Realtime", "RBAC isolation across workspaces",
     "1. Tab A logged in as owner, viewing Acme Corp\n2. Tab B logged in as alice, viewing Globex Marketing\n3. In tab A, create a task in Acme",
     "Tab B (Globex) does NOT receive the event — events are scoped to the joined workspace room only.",
     "owner@teamsync.demo + alice@teamsync.demo"),

    # -------- Kanban board ---------------------------------------------
    ("TC40", "Kanban", "Open the Board view",
     "1. Open any project → click 'Board view' in the top-right toolbar",
     "Page navigates to /workspace/:wsId/project/:pid/board with five columns (Backlog, To Do, In Progress, In Review, Done) and the project's tasks distributed by status.",
     "any user"),
    ("TC41", "Kanban", "Drag a card across columns",
     "1. On the Board view, drag a card from 'TODO' onto 'IN_PROGRESS'\n2. Refresh the page",
     "Card animates to the new column instantly (optimistic UI), backend persists the change (PATCH /api/task/.../move), and the new column survives refresh.",
     "owner@teamsync.demo"),
    ("TC42", "Kanban", "Multi-tab DnD with realtime",
     "1. Tab A & Tab B open the same Board view as TC37\n2. Tab A drags a card",
     "Tab B sees the card move automatically (realtime broadcast → React Query refetch → re-render).",
     "owner@teamsync.demo + alice@teamsync.demo"),

    # -------- AI Task Auto-Generator -----------------------------------
    ("TC43", "AI Generator", "Generate task suggestions",
     "1. Open any project → click '✨ Generate with AI'\n2. Paste a description (e.g. 'Launch a podcast for Q4...') → 'Generate tasks'",
     "Modal lists 8–15 task cards each with title, description, priority, status, and an optional assignee suggestion that matches a real workspace member when possible.",
     "alice@teamsync.demo"),
    ("TC44", "AI Generator", "Bulk-create selected tasks",
     "1. After TC43, deselect any tasks you don't want\n2. Click 'Create N tasks'",
     "Toast 'Created N tasks'. The List view and Board view both populate with the new tasks. Activity feed gains one entry per created task.",
     "alice@teamsync.demo"),
    ("TC45", "AI Generator", "Member without CREATE_TASK is blocked",
     "1. Login as nora@teamsync.demo (MEMBER) → open '✨ Generate with AI'\n2. Try to generate (Members do have CREATE_TASK by default — adjust role to viewer-only via DB to fully test).",
     "If permissions are stripped, the API returns 403; the UI surfaces a toast and the modal stays open for retry.",
     "nora@teamsync.demo"),
]

for i, tc in enumerate(TCS, start=1):
    r = i + 2
    write_row(ws, r, list(tc) + [""], zebra=(i % 2 == 0))
    ws.cell(row=r, column=7).alignment = CENTER

# Mark Test Cases as a real Excel table (sortable + filterable)
last_row = 2 + len(TCS)
table_ref = f"A2:G{last_row}"
table = Table(displayName="TestCases", ref=table_ref)
table.tableStyleInfo = TableStyleInfo(
    name="TableStyleMedium2", showRowStripes=True, showColumnStripes=False
)
ws.add_table(table)
ws.freeze_panes = "A3"


# =========================================================================
# Sheet 3.5: Role Walkthroughs — business processes for the live demo
# =========================================================================
ws = wb.create_sheet("Role Walkthroughs")
autosize(ws, [6, 14, 28, 60, 36])

title_row(ws, 1, "End-to-end business processes per role", 5, NAVY)
section_row(
    ws, 2,
    "Use this tab as the live demo script. Run each role's flow in order; "
    "each step builds on the previous one.",
    5, GREY,
)

current_row = 3

def add_role_block(role_label: str, persona: str, login: str, color: str,
                   steps: list[tuple[str, str, str, str]]) -> None:
    """Append a role section: a colored banner + a steps table.

    Each step is (module, action, talk_track, expected_outcome).
    """
    global current_row
    section_row(ws, current_row, f"{role_label}  —  {persona}", 5, color)
    current_row += 1
    info = ws.cell(row=current_row, column=1, value=f"Login as: {login}   |   Password: Password@123")
    info.font = Font(name="Calibri", size=11, italic=True, color=GREY)
    ws.merge_cells(start_row=current_row, start_column=1, end_row=current_row, end_column=5)
    current_row += 1
    write_header(ws, current_row,
                 ["Step", "Module", "Action", "What to demonstrate", "Expected outcome"],
                 color=color)
    current_row += 1
    for i, (module, action, talk_track, expected) in enumerate(steps, start=1):
        write_row(ws, current_row, [i, module, action, talk_track, expected],
                  zebra=(i % 2 == 0))
        current_row += 1
    current_row += 1  # spacer row


# ---------------- OWNER ----------------
add_role_block(
    "OWNER", "Founder / CEO / workspace owner — full control",
    "owner@teamsync.demo", "C65911",
    [
        ("Auth",
         "Sign in at http://localhost:3000 with owner@teamsync.demo / Password@123 → "
         "Open the workspace switcher and pick 'Acme Corp'.",
         "Talk track: 'Owners hit the ground running — they land in their default workspace.' "
         "Show name + avatar in the header.",
         "Sidebar lists 6 Acme projects. Header shows 'Demo Owner'. URL: /workspace/<id>/dashboard."),
        ("Dashboard",
         "Walk through the analytics cards on the workspace dashboard.",
         "Highlight Total / Overdue / Completed counts — call out that these update live.",
         "Cards show non-zero counts powered by ~500 demo tasks."),
        ("Workspace",
         "Settings → General → rename the workspace to 'Acme Corp (Q4)'. Save.",
         "Demonstrate workspace-level admin power.",
         "Toast 'Workspace updated'. Sidebar header reflects the new name immediately."),
        ("Members",
         "Members tab → search 'charlie' → change Charlie's role from MEMBER to ADMIN.",
         "Show the role-change flow that only OWNER can perform.",
         "Charlie's row updates instantly. No reload needed."),
        ("Members",
         "Click 'Invite' → copy the invite link.",
         "Demo the self-serve onboarding for new colleagues.",
         "Modal shows the URL with the workspace's invite code."),
        ("Project",
         "Sidebar → '+ Create project'. Name 'Demo Live Q4', emoji 🎤, description 'Created on stage'. Save.",
         "Show how fast OWNER can spin up a brand-new project.",
         "Project appears in sidebar and is auto-selected. Empty task list."),
        ("Task",
         "Inside 'Demo Live Q4' → Create task 'Kickoff prep', priority HIGH, status TODO, assignee Diana, due tomorrow.",
         "Demo the create-task drawer + auto-generated taskCode.",
         "Task appears with code task-NNNN, HIGH badge, Diana avatar."),
        ("AI",
         "Click ✨ (bottom-right) → 'Summarize this workspace's progress in 5 bullets.'",
         "Showcase AI that knows the workspace context.",
         "Reply lists Acme's project names and real status counts."),
        ("AI",
         "Follow up: 'Draft a status email I can send to leadership.'",
         "Show multi-turn memory in the same panel.",
         "Reply references the workspace + previous summary; ready-to-send email body."),
        ("Workspace",
         "Settings → Delete (only OWNER sees this). Cancel out.",
         "Highlight that this action is locked behind OWNER role.",
         "Confirmation dialog appears; cancel returns to settings."),
        ("Kanban",
         "Open 'Web Platform Revamp' → click 'Board view'. Drag a card from 'TODO' to 'IN_PROGRESS'.",
         "The signature drag-and-drop moment — tasks are managed visually like Trello / Linear.",
         "Card animates to the new column; backend persists the move; refresh survives."),
        ("Realtime",
         "Open the same Board in a second incognito tab logged in as alice@teamsync.demo. Drag a card on tab A.",
         "Two-tab realtime moment — owner moves a task and admin sees it move on her screen instantly.",
         "Tab B re-renders the card in the new column within ~200ms."),
        ("Activity",
         "Click the 🔔 bell in the header → review the live activity feed.",
         "Audit trail moment — every move/create/delete is captured and timestamped.",
         "Feed lists actor, verb and 'time ago' for the recent operations; bell badge clears on open."),
        ("AI Generator",
         "On 'Demo Live Q4' → click '✨ Generate with AI' → paste a description like 'Plan a developer hackathon for engineering.'",
         "AI agent moment — Gemini drafts 8–15 actionable tasks with priorities + assignee hints.",
         "Modal shows suggestions with checkboxes; clicking 'Create N tasks' bulk-creates them and they appear on the Board immediately."),
    ],
)

# ---------------- ADMIN ----------------
add_role_block(
    "ADMIN", "Team lead / engineering manager — runs the workspace day-to-day",
    "alice@teamsync.demo", "BF8F00",
    [
        ("Auth",
         "Sign in as alice@teamsync.demo / Password@123 → switch to 'Initech Engineering'.",
         "Talk track: 'Admins handle the operational side — invites, role changes, project setup.'",
         "Lands on Initech with 5 projects in sidebar."),
        ("Members",
         "Members tab → invite a teammate by sharing the invite link in incognito → register a new user → accept.",
         "Demonstrate the full invite-and-onboard flow under ADMIN.",
         "New user appears in the members list as MEMBER. Total count grows by 1."),
        ("Members",
         "Try to delete the workspace from Settings.",
         "Show that ADMIN cannot delete the workspace itself — guardrails matter.",
         "Delete button is hidden / disabled. Direct API call would 403."),
        ("Project",
         "Open 'Observability Stack' → Settings → rename to 'Observability Stack v2', change emoji.",
         "Demo project-level edits available to ADMIN.",
         "Sidebar + breadcrumb update everywhere."),
        ("Task",
         "Filter Tasks → Status=IN_PROGRESS, Priority=HIGH → bulk-pick a task → reassign from George to Diana.",
         "Show day-to-day rebalancing of work.",
         "Task is reassigned, avatar swap, dashboard counts shift."),
        ("Task",
         "Create 3 tasks in 'CI/CD Modernization' (different priorities, some with no assignee).",
         "Highlight quick-add flow + due-date calendar.",
         "Tasks appear at top of list with correct badges."),
        ("Filters",
         "Combine filters: Project=CI/CD Modernization, Assignee=Diana, Status=TODO.",
         "Demonstrate URL-state preservation (filters survive reload).",
         "URL contains the query params. List refreshes accordingly."),
        ("AI",
         "Open ✨ → 'Suggest the next 3 tasks I should focus on this week given current priorities.'",
         "Show how AI + workspace context = useful recommendations.",
         "Reply lists 3 tasks pulled from the actual workspace."),
        ("Roles",
         "Members → demote a colleague back from ADMIN to MEMBER.",
         "Show the audit-trail safety net.",
         "Role badge updates. That user immediately loses admin actions on next refresh."),
        ("Kanban",
         "Open 'Infra Migration to GCP' → 'Board view' → drag tasks across columns.",
         "Show admins running daily standups straight from the board.",
         "Cards persist their new positions. Activity feed updates."),
        ("AI Generator",
         "Click '✨ Generate with AI' on a project → paste 'Set up a new staging environment + CI for the backend'.",
         "Show how admins spin up project plans in seconds.",
         "Suggestions appear; admin tweaks selection and bulk-creates the chosen tasks."),
    ],
)

# ---------------- MEMBER ----------------
add_role_block(
    "MEMBER", "Individual contributor — focuses on their own tasks",
    "charlie@teamsync.demo", "548235",
    [
        ("Auth",
         "Sign in as charlie@teamsync.demo / Password@123 → land on Acme Corp.",
         "Talk track: 'Members get a focused view — they execute work, they don't manage settings.'",
         "Sidebar shows projects but Settings sections are read-only."),
        ("My Tasks",
         "Tasks → filter Assignee=Charlie Pham, Status=TODO,IN_PROGRESS.",
         "Show how an IC plans their day.",
         "Filtered list = Charlie's actionable queue."),
        ("Task",
         "Open one of Charlie's tasks → change status TODO → IN_PROGRESS → save.",
         "Demonstrate that members can update tasks they own.",
         "Status badge turns blue. Workspace dashboard counts shift."),
        ("Task",
         "Try to edit a task assigned to someone else (e.g. Diana's task).",
         "Show the RBAC guard from a member's perspective.",
         "Edit form fields are read-only / save returns 403."),
        ("Project",
         "Try to open Project Settings → Delete project.",
         "Confirm members cannot destroy shared resources.",
         "Delete button is hidden / disabled. Direct API call would 403."),
        ("Members",
         "Open Members tab → try to change someone's role.",
         "Show the locked-down members management for ICs.",
         "Role select is disabled. Tooltip says 'requires admin role'."),
        ("AI",
         "Click ✨ → 'What tasks are assigned to me and due this week?'",
         "Highlight that the assistant works for members too — same auth gate.",
         "Reply lists Charlie's tasks from the workspace context block."),
        ("AI",
         "Follow up: 'Help me write a stand-up update for tomorrow based on my open tasks.'",
         "Show real productivity value for ICs.",
         "Reply produces a Yesterday / Today / Blockers structured update."),
        ("Kanban",
         "Open Project → 'Board view' → try to drag a teammate's task that Charlie can edit.",
         "Even members get the visual board view — execution is faster on Kanban than the list.",
         "Drag works for tasks where Charlie has edit permission; rolls back with a toast otherwise."),
        ("Activity",
         "Click 🔔 to watch live changes from teammates.",
         "Members feel the team's activity in real time — no need to ping or refresh.",
         "Feed updates as Owner / Admin make changes in other tabs."),
        ("Logout",
         "Click avatar → Logout.",
         "Confirm session is wiped.",
         "Bounced to /sign-in. /api/user/current returns 401 from then on."),
    ],
)


# =========================================================================
# Sheet 4: API Smoke Tests (cURL)
# =========================================================================
ws = wb.create_sheet("API Smoke Tests")
autosize(ws, [6, 28, 70, 30])

title_row(ws, 1, "API Smoke Tests (cURL)", 4, NAVY)
write_header(ws, 2, ["#", "Endpoint", "Command", "Expected"], BLUE)

curl_tests = [
    ("Root health (intentional 400)",
     "curl -i http://localhost:8000/",
     "HTTP 400 with errorCode AUTH_INVALID_TOKEN — confirms server is up and errorHandler works."),
    ("Login (saves cookie)",
     "curl -i -c cookies.txt -X POST http://localhost:8000/api/auth/login \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"email\":\"owner@teamsync.demo\",\"password\":\"Password@123\"}'",
     "HTTP 200 with user payload. cookies.txt now contains the session cookie."),
    ("Current user",
     "curl -b cookies.txt http://localhost:8000/api/user/current",
     "HTTP 200 with the owner user, currentWorkspace populated."),
    ("List workspaces",
     "curl -b cookies.txt http://localhost:8000/api/workspace/all",
     "HTTP 200 with 3 workspaces (Acme Corp, Globex Marketing, Initech Engineering)."),
    ("List members of a workspace",
     "curl -b cookies.txt http://localhost:8000/api/member/workspace/<workspaceId>",
     "HTTP 200 with 15 members."),
    ("List tasks of a project",
     "curl -b cookies.txt 'http://localhost:8000/api/task/project/<projectId>?pageNumber=1&pageSize=10'",
     "HTTP 200, paginated list of tasks (~25-45 per project)."),
    ("Filter tasks by status & priority",
     "curl -b cookies.txt 'http://localhost:8000/api/task/project/<projectId>?status=IN_PROGRESS&priority=HIGH'",
     "Response contains only tasks matching the filter."),
    ("AI status",
     "curl -b cookies.txt http://localhost:8000/api/ai/status",
     "HTTP 200 with { enabled: true|false, model: 'gemini-2.0-flash' }. Use this to verify the API key is loaded."),
    ("AI chat",
     "curl -b cookies.txt -X POST http://localhost:8000/api/ai/chat \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"message\":\"Summarize this workspace in 3 bullets\",\"workspaceId\":\"<workspaceId>\"}'",
     "HTTP 200 with { reply: '...' }. The reply references real project + task counts from the workspace context block."),
    ("AI generate-tasks",
     "curl -b cookies.txt -X POST http://localhost:8000/api/ai/generate-tasks \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"workspaceId\":\"<wsId>\",\"description\":\"Launch a podcast for Q4 with weekly customer-success episodes.\"}'",
     "HTTP 200 with { tasks: [...], members: [...] }. Each task has title, description, priority, status, assigneeHint, daysFromNow."),
    ("Bulk-create tasks",
     "curl -b cookies.txt -X POST 'http://localhost:8000/api/task/project/<pid>/workspace/<wsId>/bulk' \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"tasks\":[{\"title\":\"Define format\",\"priority\":\"HIGH\",\"status\":\"TODO\"}]}'",
     "HTTP 201 with { message, tasks: [...] }. Each task gets a unique taskCode and shows up in the board."),
    ("Move a task",
     "curl -b cookies.txt -X PATCH 'http://localhost:8000/api/task/<taskId>/workspace/<wsId>/move' \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"status\":\"IN_PROGRESS\"}'",
     "HTTP 200 with the updated task. Connected Socket.IO clients in that workspace receive a 'task:moved' event."),
    ("Activity feed",
     "curl -b cookies.txt 'http://localhost:8000/api/activity/workspace/<wsId>?limit=20'",
     "HTTP 200 with { activities: [...] } sorted newest first; each entry has actor, verb, subjectId, snapshot, createdAt."),
    ("Logout",
     "curl -b cookies.txt -X POST http://localhost:8000/api/auth/logout",
     "HTTP 200. Subsequent /api/user/current returns 401."),
]

for i, (label, cmd, expected) in enumerate(curl_tests, start=1):
    r = i + 2
    write_row(ws, r, [i, label, cmd, expected], zebra=(i % 2 == 0))
    ws.cell(row=r, column=3).font = Font(name="Consolas", size=10)


# =========================================================================
# Sheet 5: Troubleshooting
# =========================================================================
ws = wb.create_sheet("Troubleshooting")
autosize(ws, [6, 45, 70])
title_row(ws, 1, "Common issues & fixes", 3, NAVY)
write_header(ws, 2, ["#", "Symptom", "Fix"], BLUE)

issues = [
    ("AI panel says 'Add GEMINI_API_KEY to backend/.env'",
     "The backend sees no key. Set GEMINI_API_KEY in backend/.env (get one from https://aistudio.google.com/app/apikey), then restart the backend (`npm run dev` or `docker compose restart backend`)."),
    ("AI replies with 'Gemini API error (400)' or 'API_KEY_INVALID'",
     "Wrong / expired key. Regenerate at https://aistudio.google.com/app/apikey and update GEMINI_API_KEY. The default model is gemini-2.0-flash — change GEMINI_MODEL if your account requires a different one."),
    ("Container backend crashes with 'Transaction numbers are only allowed on a replica set'",
     "MongoDB started without replica set. The provided docker-compose configures rs0 automatically. If you're using a custom Mongo, run with `--replSet rs0` and `rs.initiate()`."),
    ("Realtime events not arriving in tab B",
     "Make sure both tabs are logged in (cookie session) and pointed at the SAME workspace. Socket.IO rooms are per-workspace so cross-workspace events are intentionally dropped. Also check that VITE_API_BASE_URL is reachable from the browser — the socket connects to that origin minus '/api'."),
    ("Drag-and-drop has no effect after dropping",
     "The Mongoose Task model now has a `position` field; existing rows get `Date.now()` as a default. If you upgraded from an older copy, restart the backend so the model picks up the new index."),
    ("AI generator fails with 'AI did not return an array of tasks'",
     "Gemini returned malformed JSON (rare, usually due to model load). Click 'Generate' again or refine the description — the parser will retry to extract a JSON array but won't invent tasks."),
    ("Activity feed is empty",
     "The Activity collection is populated only after services emit events. Either create/update/move a task in the live app, or run any of the role walkthroughs in the 'Role Walkthroughs' sheet."),
    ("Demo seeder fails with E11000 duplicate key on taskCode",
     "Old data + tiny taskCode space. Run `docker compose down -v && ./setup.sh` to wipe the volume. The seeder generates monotonic codes (task-0001, task-0002, ...)."),
    ("Frontend shows 'Network Error' when calling API",
     "VITE_API_BASE_URL in client/.env must equal http://localhost:8000/api. After editing, restart the client container (docker compose restart client)."),
    ("Google Sign-In returns redirect_uri_mismatch",
     "GOOGLE_CALLBACK_URL in backend/.env must EXACTLY match the Authorized redirect URI in the Google Cloud Console."),
    ("Cookie session not persisted (forced logout on refresh)",
     "FE and BE must share scheme/host. Locally both should be http://localhost. In prod, set NODE_ENV=production so the cookie is `secure`."),
    ("Port 3000 / 8000 / 27017 already in use",
     "Stop conflicting processes or change the host-side port mapping in docker-compose.yml (e.g. \"3001:3000\")."),
    ("Setup hangs at 'Waiting for MongoDB to become healthy'",
     "Check `docker compose logs mongo`. Most often: low disk or leftover unhealthy state — `docker compose down -v && ./setup.sh --rebuild`."),
    ("Backend container reports 'Cannot find module ...'",
     "node_modules volume is stale. `docker compose down -v && ./setup.sh --rebuild`."),
]

for i, (sym, fix) in enumerate(issues, start=1):
    r = i + 2
    write_row(ws, r, [i, sym, fix], zebra=(i % 2 == 0))


# ---------------------------------------------------------------------------
# Save
# ---------------------------------------------------------------------------
wb.save(OUT_PATH)
print(f"Wrote: {OUT_PATH}")
