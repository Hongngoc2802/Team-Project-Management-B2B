import "dotenv/config";
import mongoose from "mongoose";
import connectDatabase from "../config/database.config";

import UserModel from "../models/user.model";
import AccountModel from "../models/account.model";
import WorkspaceModel from "../models/workspace.model";
import MemberModel from "../models/member.model";
import ProjectModel from "../models/project.model";
import TaskModel from "../models/task.model";
import RoleModel from "../models/roles-permission.model";

import { Roles } from "../enums/role.enum";
import { ProviderEnum } from "../enums/account-provider.enum";
import {
  TaskPriorityEnum,
  TaskPriorityEnumType,
  TaskStatusEnum,
  TaskStatusEnumType,
} from "../enums/task.enum";
import { RolePermissions } from "../utils/role-permission";

/* ---------- helpers ---------- */
const SHARED_PASSWORD = "Password@123";

const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const between = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const daysFromNow = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};

const STATUSES: TaskStatusEnumType[] = [
  TaskStatusEnum.BACKLOG,
  TaskStatusEnum.TODO,
  TaskStatusEnum.IN_PROGRESS,
  TaskStatusEnum.IN_REVIEW,
  TaskStatusEnum.DONE,
];
const PRIORITIES: TaskPriorityEnumType[] = [
  TaskPriorityEnum.LOW,
  TaskPriorityEnum.MEDIUM,
  TaskPriorityEnum.HIGH,
];

/* ---------- demo content ---------- */
type UserSeed = {
  name: string;
  email: string;
  role: keyof typeof Roles;
  avatar?: string;
};

// Owner of all demo workspaces — easiest credentials to share with the client.
const OWNER: UserSeed = {
  name: "Demo Owner",
  email: "owner@teamsync.demo",
  role: Roles.OWNER,
  avatar: "https://i.pravatar.cc/150?img=12",
};

const ADMINS: UserSeed[] = [
  { name: "Alice Nguyen", email: "alice@teamsync.demo", role: Roles.ADMIN, avatar: "https://i.pravatar.cc/150?img=47" },
  { name: "Brian Tran",   email: "brian@teamsync.demo", role: Roles.ADMIN, avatar: "https://i.pravatar.cc/150?img=15" },
];

const MEMBERS: UserSeed[] = [
  { name: "Charlie Pham",  email: "charlie@teamsync.demo",  role: Roles.MEMBER, avatar: "https://i.pravatar.cc/150?img=33" },
  { name: "Diana Le",      email: "diana@teamsync.demo",    role: Roles.MEMBER, avatar: "https://i.pravatar.cc/150?img=44" },
  { name: "Ethan Vu",      email: "ethan@teamsync.demo",    role: Roles.MEMBER, avatar: "https://i.pravatar.cc/150?img=56" },
  { name: "Fiona Hoang",   email: "fiona@teamsync.demo",    role: Roles.MEMBER, avatar: "https://i.pravatar.cc/150?img=20" },
  { name: "George Bui",    email: "george@teamsync.demo",   role: Roles.MEMBER, avatar: "https://i.pravatar.cc/150?img=8" },
  { name: "Hannah Do",     email: "hannah@teamsync.demo",   role: Roles.MEMBER, avatar: "https://i.pravatar.cc/150?img=25" },
  { name: "Ivan Cao",      email: "ivan@teamsync.demo",     role: Roles.MEMBER, avatar: "https://i.pravatar.cc/150?img=68" },
  { name: "Julia Mai",     email: "julia@teamsync.demo",    role: Roles.MEMBER, avatar: "https://i.pravatar.cc/150?img=49" },
  { name: "Kevin Lam",     email: "kevin@teamsync.demo",    role: Roles.MEMBER, avatar: "https://i.pravatar.cc/150?img=11" },
  { name: "Linh Phan",     email: "linh@teamsync.demo",     role: Roles.MEMBER, avatar: "https://i.pravatar.cc/150?img=29" },
  { name: "Minh Dang",     email: "minh@teamsync.demo",     role: Roles.MEMBER, avatar: "https://i.pravatar.cc/150?img=60" },
  { name: "Nora Trinh",    email: "nora@teamsync.demo",     role: Roles.MEMBER, avatar: "https://i.pravatar.cc/150?img=39" },
];

type WorkspaceSeed = {
  name: string;
  description: string;
  projects: { name: string; emoji: string; description: string }[];
};

const WORKSPACES: WorkspaceSeed[] = [
  {
    name: "Acme Corp",
    description: "Flagship B2B SaaS workspace for product, engineering and design teams.",
    projects: [
      { name: "Web Platform Revamp", emoji: "🚀", description: "Rebuild the marketing site and dashboard with a unified design system." },
      { name: "Mobile App v2",       emoji: "📱", description: "Native iOS/Android client with offline-first sync." },
      { name: "Billing & Invoicing", emoji: "💳", description: "Stripe-based subscription, dunning and invoice generation." },
      { name: "Customer Onboarding", emoji: "🧭", description: "Self-serve onboarding flow with guided tours and checklists." },
      { name: "Analytics Dashboard", emoji: "📊", description: "Cohort analytics, funnels and exportable reports for admins." },
      { name: "Mobile App v2 (QA)",  emoji: "🐞", description: "Regression and exploratory testing for the mobile rewrite." },
    ],
  },
  {
    name: "Globex Marketing",
    description: "Cross-channel campaign planning, content production and growth experiments.",
    projects: [
      { name: "Q3 Brand Campaign",     emoji: "🎯", description: "Brand awareness push across paid social and CTV." },
      { name: "Content Calendar",      emoji: "🗓️", description: "Editorial planning, blog posts, newsletter and SEO." },
      { name: "Lead Magnet Library",   emoji: "🧲", description: "Whitepapers, calculators and webinars for lead capture." },
      { name: "Website SEO Refresh",   emoji: "🔍", description: "Information architecture, on-page SEO and Core Web Vitals." },
    ],
  },
  {
    name: "Initech Engineering",
    description: "Internal engineering org tracking infra, platform and DevEx initiatives.",
    projects: [
      { name: "Infra Migration to GCP", emoji: "☁️", description: "Lift-and-shift from on-prem to GKE with progressive cutover." },
      { name: "Observability Stack",    emoji: "📈", description: "Centralized logs, metrics and traces with OpenTelemetry." },
      { name: "Internal Dev Portal",    emoji: "🧰", description: "Backstage-based developer portal with golden paths." },
      { name: "Security Hardening",     emoji: "🔐", description: "SSO, audit logs, secret rotation and pen-test remediation." },
      { name: "CI/CD Modernization",    emoji: "⚙️", description: "GitHub Actions migration, caching and faster pipelines." },
    ],
  },
];

const TASK_TITLES = [
  "Set up project skeleton",
  "Define data model & migrations",
  "Implement authentication flow",
  "Wire up role-based authorization",
  "Build dashboard page",
  "Build settings page",
  "Build members management UI",
  "Build invite flow",
  "Add task list with filters",
  "Add task detail drawer",
  "Add Kanban board view",
  "Add calendar view",
  "Add bulk actions",
  "Add CSV export",
  "Add CSV import",
  "Wire up notifications",
  "Wire up email digests",
  "Optimize list pagination",
  "Optimize image uploads",
  "Add search & command palette",
  "Add empty states & skeletons",
  "Add error boundary & toasts",
  "Audit a11y & keyboard nav",
  "Set up CI pipeline",
  "Set up staging environment",
  "Write API integration tests",
  "Write E2E happy-path tests",
  "Write load tests",
  "Refactor service layer",
  "Refactor folder structure",
  "Document public API",
  "Document onboarding for new devs",
  "Triage user-reported bugs",
  "Fix flaky tests",
  "Fix memory leak in worker",
  "Investigate slow query",
  "Migrate legacy endpoint",
  "Deprecate old SDK",
  "Plan launch checklist",
  "Coordinate marketing launch",
  "Prepare release notes",
  "Run security review",
  "Run accessibility review",
  "Run performance review",
  "Collect customer feedback",
  "Hold sprint retro",
  "Hold roadmap review",
  "Update changelog",
  "Update screenshots in docs",
  "Update onboarding email",
];

const taskDescription = (idx: number) =>
  `Auto-generated demo task #${idx}. Includes acceptance criteria, mock screenshots and links to the (fake) design spec. Replace with real content during the live demo.`;

/* ---------- main ---------- */
const seedDemo = async () => {
  console.log("Seeding demo data — this clears existing users/workspaces/projects/tasks/members.");
  await connectDatabase();

  const session = await mongoose.startSession();
  let totalTasks = 0;
  let totalProjects = 0;
  let totalMembers = 0;

  try {
    // The app's `generateTaskCode` uses only 3 hex chars (4096 codes); at the
    // scale we seed (hundreds of tasks) collisions are guaranteed. Use a
    // monotonically increasing counter so demo task codes look like
    // `task-0001`, `task-0002`, ...
    let taskCodeCounter = 0;
    const nextTaskCode = () => {
      taskCodeCounter += 1;
      return `task-${String(taskCodeCounter).padStart(4, "0")}`;
    };

    await session.withTransaction(async () => {
      /* 1. Roles ---------------------------------------------------------- */
      console.log("• Ensuring roles exist...");
      const roleByName: Record<string, mongoose.Types.ObjectId> = {};
      for (const roleName of Object.keys(RolePermissions) as Array<keyof typeof RolePermissions>) {
        let role = await RoleModel.findOne({ name: roleName }).session(session);
        if (!role) {
          // role.seeder.ts may not have been run yet — create directly so the
          // default permissions function does not get triggered with undefined `this`.
          const created = await RoleModel.create(
            [{ name: roleName, permissions: RolePermissions[roleName] }],
            { session }
          );
          role = created[0];
        }
        roleByName[roleName] = role._id as mongoose.Types.ObjectId;
      }

      /* 2. Wipe demo collections ------------------------------------------ */
      console.log("• Wiping previous demo data...");
      await Promise.all([
        TaskModel.deleteMany({}, { session }),
        ProjectModel.deleteMany({}, { session }),
        MemberModel.deleteMany({}, { session }),
        WorkspaceModel.deleteMany({}, { session }),
        AccountModel.deleteMany({}, { session }),
        UserModel.deleteMany({}, { session }),
      ]);

      /* 3. Users + Email accounts ----------------------------------------- */
      console.log("• Creating users...");
      const allSeeds: UserSeed[] = [OWNER, ...ADMINS, ...MEMBERS];
      const userByEmail: Record<string, mongoose.Types.ObjectId> = {};

      for (const seed of allSeeds) {
        const [user] = await UserModel.create(
          [
            {
              name: seed.name,
              email: seed.email,
              password: SHARED_PASSWORD, // hashed by pre-save hook
              profilePicture: seed.avatar ?? null,
              isActive: true,
              lastLogin: new Date(),
            },
          ],
          { session }
        );
        userByEmail[seed.email] = user._id as mongoose.Types.ObjectId;

        await AccountModel.create(
          [
            {
              userId: user._id,
              provider: ProviderEnum.EMAIL,
              providerId: seed.email,
            },
          ],
          { session }
        );
      }
      const ownerId = userByEmail[OWNER.email];

      /* 4. Workspaces + members + projects + tasks ------------------------ */
      console.log("• Creating workspaces, projects and tasks...");
      const firstWorkspaceId: { id?: mongoose.Types.ObjectId } = {};

      for (const ws of WORKSPACES) {
        const [workspace] = await WorkspaceModel.create(
          [
            {
              name: ws.name,
              description: ws.description,
              owner: ownerId,
            },
          ],
          { session }
        );
        if (!firstWorkspaceId.id) firstWorkspaceId.id = workspace._id as mongoose.Types.ObjectId;

        // Members: owner + all admins + all members (every user is in every workspace).
        const memberDocs = allSeeds.map((seed) => ({
          userId: userByEmail[seed.email],
          workspaceId: workspace._id,
          role: roleByName[seed.role],
          joinedAt: new Date(),
        }));
        await MemberModel.insertMany(memberDocs, { session });
        totalMembers += memberDocs.length;

        const memberUserIds = allSeeds.map((s) => userByEmail[s.email]);

        // Projects
        for (const proj of ws.projects) {
          const [project] = await ProjectModel.create(
            [
              {
                name: proj.name,
                emoji: proj.emoji,
                description: proj.description,
                workspace: workspace._id,
                createdBy: ownerId,
              },
            ],
            { session }
          );
          totalProjects += 1;

          // 25–45 tasks per project
          const taskCount = between(25, 45);
          const tasks = Array.from({ length: taskCount }, (_, i) => {
            const status = pick(STATUSES);
            const priority = pick(PRIORITIES);
            // 80% of tasks have an assignee
            const assignedTo =
              Math.random() < 0.8 ? pick(memberUserIds) : null;
            // Mix past + future due dates so analytics look interesting
            const dueOffset = between(-20, 60);
            return {
              taskCode: nextTaskCode(),
              title: `${pick(TASK_TITLES)} (${proj.emoji} ${i + 1})`,
              description: taskDescription(i + 1),
              project: project._id,
              workspace: workspace._id,
              status,
              priority,
              assignedTo,
              createdBy: ownerId,
              dueDate: daysFromNow(dueOffset),
            };
          });
          await TaskModel.insertMany(tasks, { session });
          totalTasks += tasks.length;
        }
      }

      // Set the owner's currentWorkspace to the first workspace for instant UX.
      if (firstWorkspaceId.id) {
        await UserModel.updateOne(
          { _id: ownerId },
          { $set: { currentWorkspace: firstWorkspaceId.id } },
          { session }
        );
      }
    });

    console.log("\n✅ Demo seed complete.");
    console.log("------------------------------------------------------------");
    console.log(`Users:      ${1 + ADMINS.length + MEMBERS.length}`);
    console.log(`Workspaces: ${WORKSPACES.length}`);
    console.log(`Members:    ${totalMembers}  (every user joined every workspace)`);
    console.log(`Projects:   ${totalProjects}`);
    console.log(`Tasks:      ${totalTasks}`);
    console.log("------------------------------------------------------------");
    console.log("Login credentials (shared password for ALL demo users):");
    console.log(`  Password: ${SHARED_PASSWORD}`);
    console.log(`  Owner:    ${OWNER.email}`);
    console.log(`  Admins:   ${ADMINS.map((a) => a.email).join(", ")}`);
    console.log(`  Members:  ${MEMBERS.map((m) => m.email).join(", ")}`);
    console.log("------------------------------------------------------------\n");
  } catch (error) {
    console.error("❌ Demo seed failed:", error);
    process.exitCode = 1;
  } finally {
    await session.endSession();
    await mongoose.disconnect();
  }
};

seedDemo();
