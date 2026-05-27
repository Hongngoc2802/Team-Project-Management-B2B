"""
Generate Teams_Project_Management.docx — a concise project description
where every feature is explained in business / end-user language so a
non-technical reader can understand what the system does and why it
matters. Implementation details are intentionally omitted.
"""
from __future__ import annotations
import os
from docx import Document
from docx.shared import Pt

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NEW_PATH = os.path.join(ROOT, "Teams_Project_Management.docx")
OLD_PATH = os.path.join(ROOT, "FoodMap_AI_Project.docx")


def add_para(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.font.size = Pt(11)


def add_feature(doc: Document, title: str, what: str, why: str) -> None:
    """Render a feature as: bold title, then 'What it does' + 'Why it matters'."""
    p = doc.add_paragraph()
    run = p.add_run(title)
    run.bold = True
    run.font.size = Pt(11)

    p = doc.add_paragraph(style="List Bullet")
    r = p.add_run("What it does: ")
    r.bold = True
    r.font.size = Pt(11)
    r2 = p.add_run(what)
    r2.font.size = Pt(11)

    p = doc.add_paragraph(style="List Bullet")
    r = p.add_run("Why it matters: ")
    r.bold = True
    r.font.size = Pt(11)
    r2 = p.add_run(why)
    r2.font.size = Pt(11)


def add_bullets(doc: Document, items: list[str]) -> None:
    for text in items:
        p = doc.add_paragraph(text, style="List Bullet")
        for run in p.runs:
            run.font.size = Pt(11)


def main() -> None:
    doc = Document()

    # ---------- Title ----------
    doc.add_heading(
        "Teams Project Management — B2B Collaboration Platform",
        level=1,
    )

    # ---------- 1. Project Overview ----------
    doc.add_heading("1. Project Overview", level=2)
    add_para(
        doc,
        "Teams Project Management is a web application that helps "
        "organisations run their work the way modern teams expect: each "
        "company has its own private space, every project lives inside "
        "that space, and every task is visible to the people who need to "
        "see it. The app is built around three ideas — keep work "
        "organised, keep teammates in sync, and let AI take the "
        "repetitive parts off everyone's plate.",
    )

    # ---------- 2. Features ----------
    doc.add_heading("2. Features", level=2)

    # ----- 2.A Core ---------------------------------------------------
    doc.add_heading("A. Core Features", level=3)

    add_feature(
        doc,
        "Sign in (email/password or Google)",
        "A user can create an account with an email and password, or "
        "sign in with their Google account in one click.",
        "Lower barrier to onboarding. Companies that already use Google "
        "Workspace don't need to remember another password.",
    )

    add_feature(
        doc,
        "Workspaces (multi-tenancy)",
        "Each company creates its own private workspace. People from "
        "Company A never see anything that belongs to Company B, even "
        "though they use the same product.",
        "It is the foundation of a B2B SaaS: each customer's data is "
        "isolated, while the platform itself stays a single product to "
        "operate and update.",
    )

    add_feature(
        doc,
        "Invite teammates",
        "The workspace owner shares an invite link; anyone who opens "
        "the link can register or sign in and immediately become a "
        "member of that workspace.",
        "Removes the friction of admin-only onboarding. New hires or "
        "contractors are productive in seconds, without IT involvement.",
    )

    add_feature(
        doc,
        "Roles & permissions (Owner / Admin / Member)",
        "Owners control the whole workspace, Admins help run it day to "
        "day, and Members focus on the tasks they own. Each role can do "
        "exactly what it should — no more, no less.",
        "Protects sensitive actions (delete a workspace, change someone's "
        "role) from accidents and gives leadership the audit story B2B "
        "buyers ask for.",
    )

    add_feature(
        doc,
        "Projects",
        "Inside a workspace, work is grouped into projects. A project "
        "has a name, an icon and a description, and gathers all the "
        "tasks belonging to that initiative.",
        "Mirrors how real teams think — \"the website launch\", \"the Q4 "
        "campaign\" — instead of forcing one giant task list.",
    )

    add_feature(
        doc,
        "Tasks",
        "Every piece of work is a task with a status (Backlog → To Do → "
        "In Progress → In Review → Done), a priority, an assignee, and "
        "a due date.",
        "Gives each teammate a clear answer to \"what should I do "
        "today?\" and gives the manager a clear answer to \"where are "
        "we?\".",
    )

    add_feature(
        doc,
        "Filters, search & pagination",
        "Users can narrow the task list by status, priority, assignee, "
        "due date, or by typing a keyword, and the URL remembers their "
        "filter so they can share it.",
        "Big projects with hundreds of tasks stay usable. Managers can "
        "quickly see \"all the High priority tasks assigned to Diana "
        "this week\" without exporting anything.",
    )

    add_feature(
        doc,
        "Analytics dashboard",
        "Each workspace and each project has a dashboard showing "
        "totals, overdue items and completed work at a glance.",
        "Decision-makers get an honest pulse of progress without "
        "interrupting the team for a status update.",
    )

    # ----- 2.B Advanced -----------------------------------------------
    doc.add_heading("B. Advanced Features", level=3)

    add_feature(
        doc,
        "AI assistant (workspace-aware chat)",
        "A chat panel where users can ask things like \"summarise this "
        "workspace's progress\" or \"draft a status email\". The "
        "assistant only answers based on the workspace it is currently "
        "looking at — it does not invent data.",
        "Turns a 30-minute weekly status meeting into a 30-second "
        "summary, and helps people draft updates and emails with "
        "grounded context.",
    )

    add_feature(
        doc,
        "AI Task Auto-Generator",
        "A user types a project description (\"Launch a podcast for "
        "Q4...\") and the assistant returns 8–15 ready-to-create tasks "
        "with priority, status, and a suggested teammate to own each "
        "one. The user reviews them with checkboxes and creates the "
        "selected ones in a single click.",
        "Cuts hours of project planning down to minutes and prevents "
        "the \"blank canvas\" problem. New project owners get a "
        "credible starting plan instead of a blinking cursor.",
    )

    add_feature(
        doc,
        "Real-time collaboration",
        "When one teammate creates, edits or moves a task, everyone "
        "else looking at the same workspace sees the change immediately "
        "— no refresh needed. A bell icon also shows a live activity "
        "feed of what is happening across the workspace.",
        "Distributed and hybrid teams feel like they are working in the "
        "same room. Eliminates the \"who is doing what right now?\" "
        "stand-up overhead.",
    )

    add_feature(
        doc,
        "Kanban board with drag-and-drop",
        "An alternative view of the task list as five columns "
        "(Backlog, To Do, In Progress, In Review, Done). Users drag a "
        "card from one column to the next to update its status.",
        "The visual board is the standard mental model for modern teams "
        "(like Trello or Linear). Combined with real-time, dragging a "
        "card is the fastest way to communicate \"this is done\" to the "
        "whole team.",
    )

    # ---------- 3. Requirements ----------
    doc.add_heading("3. Requirements", level=2)

    doc.add_heading("A. APIs & Keys", level=3)
    add_bullets(
        doc,
        [
            "Google OAuth2 credentials — required to enable the \"Sign in with Google\" button.",
            "Gemini API key — required to enable the AI assistant and the AI Task Auto-Generator.",
        ],
    )

    doc.add_heading("B. Front-end", level=3)
    add_bullets(
        doc,
        [
            "React 18 + TypeScript + Vite.",
            "TailwindCSS + shadcn/ui.",
        ],
    )

    doc.add_heading("C. Back-end", level=3)
    add_bullets(
        doc,
        [
            "Node.js + Express + TypeScript.",
            "Socket.IO for real-time events.",
        ],
    )

    doc.add_heading("D. Database", level=3)
    add_bullets(doc, ["MongoDB (replica set, required for transactions)."])

    doc.add_heading("E. Demo Data", level=3)
    add_bullets(
        doc,
        [
            "Seed script provides 15 users, 3 workspaces, 15 projects and ~500 tasks.",
            "Shared password for all demo users: Password@123.",
        ],
    )

    doc.save(NEW_PATH)
    print(f"Wrote: {NEW_PATH}")

    if os.path.exists(OLD_PATH):
        os.remove(OLD_PATH)
        print(f"Removed old: {OLD_PATH}")


if __name__ == "__main__":
    main()
