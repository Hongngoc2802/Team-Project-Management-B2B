"""
Append SPRINT 7 (post-defense stretch features) to the Group 6 tracking
workbook. Rows 56-60 currently hold 'Not Started' placeholders; we replace
them with the real tasks for Realtime, Kanban, and AI Task Generator.
"""
from __future__ import annotations
import os
from openpyxl import load_workbook
from openpyxl.styles import Alignment, Font, PatternFill

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, "Teams_Projects_SS2CLC03 (2).xlsx")

WRAP = Alignment(wrap_text=True, vertical="top")
SPRINT_FILL = PatternFill("solid", fgColor="D9E1F2")
SPRINT_FONT = Font(name="Calibri", size=11, bold=True)


def main() -> None:
    wb = load_workbook(PATH)
    ws = wb["Group 6"]

    # Row 56: SPRINT 7 banner
    banner = ws.cell(row=56, column=2, value="SPRINT 7")
    banner.font = SPRINT_FONT
    banner.fill = SPRINT_FILL
    # Clear leftover content in cols 3-11 of the banner row
    for c in range(3, 12):
        cell = ws.cell(row=56, column=c)
        cell.value = None

    # Each tuple maps to columns B..K
    # (status, priority, deadline, taskname, assignee, description, deliverable, %done, est, actual)
    rows = [
        # Realtime collaboration
        (
            57,
            "In Progress",
            "High",
            "30/04/2026",
            "Realtime Collaboration (Socket.IO + Activity Feed + Presence)",
            "Quang Anh, Tiệp",
            "Add a Socket.IO server attached to the same Express http.Server, "
            "reuse cookie-session for authenticated handshakes, broadcast "
            "task/project/activity events from services to a workspace room, "
            "build the React useRealtimeWorkspace hook + bell-icon Activity "
            "feed panel and a workspace-level Activity model for backfill.",
            "Code",
            0.6,
            "10h",
            "8h",
        ),
        # Kanban board
        (
            58,
            "In Progress",
            "High",
            "01/05/2026",
            "Kanban Board with Drag-and-Drop (@dnd-kit)",
            "Quang Anh, Ngoc",
            "Add a `position` field + composite index on Task; new endpoints "
            "PATCH /task/:id/.../move and GET /task/project/:pid/.../board. "
            "Build the /workspace/:wsId/project/:pid/board page with five "
            "columns and @dnd-kit drag-drop, optimistic UI, and rollback on "
            "error. Pair with realtime so moves animate on every viewer.",
            "Code",
            0.5,
            "8h",
            "6h",
        ),
        # AI Task Auto-Generator
        (
            59,
            "In Progress",
            "High",
            "02/05/2026",
            "AI Task Auto-Generator (Gemini structured output)",
            "Tiệp, Ngoc",
            "Add POST /api/ai/generate-tasks that asks Gemini for a JSON list "
            "of tasks given a free-form description + workspace member list. "
            "Add POST /api/task/.../bulk for one-shot create. Build the "
            "✨ Generate-with-AI modal with checkbox preview, "
            "assignee-name → memberId matching, and optional due-date "
            "(daysFromNow) handling.",
            "Code",
            0.6,
            "8h",
            "5h",
        ),
        # Test guide + demo prep for the new features
        (
            60,
            "In Progress",
            "Medium",
            "02/05/2026",
            "Update Test Guide & Demo Script for new features",
            "Tiệp, Quang Anh, Ngoc",
            "Add TC37–TC45 (realtime, kanban, AI generator), extend Role "
            "Walkthroughs (Owner/Admin/Member) with new steps, document the "
            "new endpoints in API Smoke Tests, and add Troubleshooting "
            "entries for replicaset / socket / dnd / AI-JSON edge cases.",
            "Doc",
            0.4,
            "3h",
            "1h",
        ),
    ]

    for row, status, prio, deadline, name, assignee, desc, deliv, done, est, *rest in rows:
        actual = rest[0] if rest else None
        ws.cell(row=row, column=2, value=status).alignment = WRAP
        ws.cell(row=row, column=3, value=prio).alignment = WRAP
        ws.cell(row=row, column=4, value=deadline).alignment = WRAP
        ws.cell(row=row, column=5, value=name).alignment = WRAP
        ws.cell(row=row, column=6, value=assignee).alignment = WRAP
        ws.cell(row=row, column=7, value=desc).alignment = WRAP
        ws.cell(row=row, column=8, value=deliv).alignment = WRAP
        ws.cell(row=row, column=9, value=done).alignment = WRAP
        ws.cell(row=row, column=10, value=est).alignment = WRAP
        if actual is not None:
            ws.cell(row=row, column=11, value=actual).alignment = WRAP

    wb.save(PATH)
    print(f"Wrote SPRINT 7 (4 tasks) to {PATH}")


if __name__ == "__main__":
    main()
