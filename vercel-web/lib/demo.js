const crypto = require("crypto");

const DEMO_SESSION_PREFIX = "demo-session";
const DEMO_FLAG_VALUES = new Set(["1", "true", "yes", "on"]);
const DEMO_ROLES = {
    MANAGING_DIRECTOR: {
        uid: "demo-md",
        email: "director@demo.shenanigans.app",
        displayName: "Demo Director",
        role: "MANAGING_DIRECTOR",
        department: "Operations",
        redirect: "/app",
    },
    PROJECT_MANAGER: {
        uid: "demo-pm",
        email: "pm@demo.shenanigans.app",
        displayName: "Demo Project Manager",
        role: "PROJECT_MANAGER",
        department: "Engineering",
        redirect: "/pm-workspace",
    },
    EMPLOYEE: {
        uid: "demo-employee",
        email: "employee@demo.shenanigans.app",
        displayName: "Demo Employee",
        role: "EMPLOYEE",
        department: "Engineering",
        redirect: "/workspace",
    },
};

function isDemoMode() {
    const raw = String(process.env.DEMO_MODE || "").trim().toLowerCase();
    if (DEMO_FLAG_VALUES.has(raw)) return true;
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) return false;
    return true;
}

function normalizeDemoRole(role) {
    const normalized = String(role || "")
        .trim()
        .toUpperCase()
        .replace(/[\s-]+/g, "_");
    return DEMO_ROLES[normalized] ? normalized : "MANAGING_DIRECTOR";
}

function buildDemoUser(role) {
    const selectedRole = normalizeDemoRole(role);
    const base = DEMO_ROLES[selectedRole];
    return {
        uid: base.uid,
        email: base.email,
        displayName: base.displayName,
        role: base.role,
        department: base.department,
        mdApproved: true,
        pmApproved: true,
    };
}

function getDemoRedirect(role) {
    return DEMO_ROLES[normalizeDemoRole(role)].redirect;
}

function getDemoSessionId(role) {
    return `${DEMO_SESSION_PREFIX}-${normalizeDemoRole(role).toLowerCase().replace(/_/g, "-")}`;
}

function getDemoRoleFromSessionId(sessionId) {
    const raw = String(sessionId || "").trim().toLowerCase();
    if (!raw.startsWith(`${DEMO_SESSION_PREFIX}-`)) return "";
    const suffix = raw.slice(DEMO_SESSION_PREFIX.length + 1).replace(/-/g, "_");
    const role = String(suffix || "").trim().toUpperCase();
    return DEMO_ROLES[role] ? role : "";
}

function isValidDemoSessionId(sessionId) {
    const role = getDemoRoleFromSessionId(sessionId);
    return !!role && String(sessionId || "").trim() === getDemoSessionId(role);
}

function listDemoRoles() {
    return Object.keys(DEMO_ROLES).map((role) => ({
        role,
        displayName: DEMO_ROLES[role].displayName,
        department: DEMO_ROLES[role].department,
        redirect: DEMO_ROLES[role].redirect,
    }));
}

const demoStore = {
    initialized: false,
    data: {
        users: [],
        employees: [],
        projects: [],
        invoices: [],
        timesheets: [],
        leave_requests: [],
        documents: [],
        tasks: [],
        comments: [],
        activity_logs: [],
        notifications: [],
        milestones: [],
        team_chat: [],
    },
};

function ensureDemoSeed() {
    if (demoStore.initialized) return;
    demoStore.initialized = true;

    const now = Date.now();
    const demoUser = buildDemoUser("MANAGING_DIRECTOR");

    demoStore.data.users = [
        {
            id: DEMO_ROLES.MANAGING_DIRECTOR.uid,
            ...buildDemoUser("MANAGING_DIRECTOR"),
            createdAt: now - 86400000 * 30,
        },
        {
            id: DEMO_ROLES.PROJECT_MANAGER.uid,
            uid: DEMO_ROLES.PROJECT_MANAGER.uid,
            email: DEMO_ROLES.PROJECT_MANAGER.email,
            displayName: DEMO_ROLES.PROJECT_MANAGER.displayName,
            role: "PROJECT_MANAGER",
            department: "Engineering",
            mdApproved: true,
            pmApproved: true,
            createdAt: now - 86400000 * 80,
        },
        {
            id: DEMO_ROLES.EMPLOYEE.uid,
            uid: DEMO_ROLES.EMPLOYEE.uid,
            email: DEMO_ROLES.EMPLOYEE.email,
            displayName: DEMO_ROLES.EMPLOYEE.displayName,
            role: "EMPLOYEE",
            department: "Engineering",
            mdApproved: true,
            pmApproved: true,
            createdAt: now - 86400000 * 40,
        },
    ];

    demoStore.data.employees = [
        {
            id: "emp-001",
            firstName: "Avery",
            lastName: "Nguyen",
            fullName: "Avery Nguyen",
            email: "avery.nguyen@demo.local",
            department: "Engineering",
            status: "ACTIVE",
            position: "Senior Engineer",
            createdAt: now - 86400000 * 120,
        },
        {
            id: "emp-002",
            firstName: "Riley",
            lastName: "Patel",
            fullName: "Riley Patel",
            email: "riley.patel@demo.local",
            department: "Marketing",
            status: "ACTIVE",
            position: "Growth Lead",
            createdAt: now - 86400000 * 98,
        },
        {
            id: "emp-003",
            firstName: "Jordan",
            lastName: "Kim",
            fullName: "Jordan Kim",
            email: "jordan.kim@demo.local",
            department: "Operations",
            status: "ON_LEAVE",
            position: "Ops Analyst",
            createdAt: now - 86400000 * 200,
        },
        {
            id: "emp-004",
            firstName: "Morgan",
            lastName: "Lee",
            fullName: "Morgan Lee",
            email: "morgan.lee@demo.local",
            department: "Finance",
            status: "ACTIVE",
            position: "Finance Manager",
            createdAt: now - 86400000 * 160,
        },
        {
            id: DEMO_ROLES.EMPLOYEE.uid,
            uid: DEMO_ROLES.EMPLOYEE.uid,
            userId: DEMO_ROLES.EMPLOYEE.uid,
            firstName: "Sam",
            lastName: "Taylor",
            fullName: DEMO_ROLES.EMPLOYEE.displayName,
            displayName: DEMO_ROLES.EMPLOYEE.displayName,
            email: DEMO_ROLES.EMPLOYEE.email,
            department: "Engineering",
            status: "ACTIVE",
            position: "QA Specialist",
            createdAt: now - 86400000 * 60,
        },
    ];

    demoStore.data.projects = [
        {
            id: "proj-001",
            name: "Nimbus Rollout",
            description: "Launch the Nimbus customer portal across departments.",
            department: "Engineering",
            priority: "HIGH",
            budget: 180000,
            spent: 86000,
            completionPercentage: 62,
            projectManager: "Demo Director",
            projectManagerId: demoUser.uid,
            startDate: now - 86400000 * 40,
            endDate: now + 86400000 * 30,
            status: "IN_PROGRESS",
            approvalStatus: "APPROVED",
            createdAt: now - 86400000 * 50,
            updatedAt: now - 86400000 * 2,
            teamMemberIds: ["emp-001", "emp-003"],
            teamMemberNames: ["Avery Nguyen", "Jordan Kim"],
        },
        {
            id: "proj-002",
            name: "Market Pulse Q3",
            description: "Cross-channel campaign to grow enterprise leads.",
            department: "Marketing",
            priority: "MEDIUM",
            budget: 95000,
            spent: 42000,
            completionPercentage: 44,
            projectManager: "Demo Director",
            projectManagerId: demoUser.uid,
            startDate: now - 86400000 * 20,
            endDate: now + 86400000 * 65,
            status: "PLANNING",
            approvalStatus: "APPROVED",
            createdAt: now - 86400000 * 28,
            updatedAt: now - 86400000 * 3,
            teamMemberIds: ["emp-002"],
            teamMemberNames: ["Riley Patel"],
        },
        {
            id: "proj-003",
            name: "Ops Excellence",
            description: "Streamline internal workflows and SOPs.",
            department: "Operations",
            priority: "LOW",
            budget: 45000,
            spent: 12000,
            completionPercentage: 18,
            projectManager: "Demo Director",
            projectManagerId: demoUser.uid,
            startDate: now - 86400000 * 10,
            endDate: now + 86400000 * 90,
            status: "PLANNING",
            approvalStatus: "APPROVED",
            createdAt: now - 86400000 * 12,
            updatedAt: now - 86400000,
            teamMemberIds: ["emp-003"],
            teamMemberNames: ["Jordan Kim"],
        },
    ];

    demoStore.data.invoices = [
        {
            id: "inv-001",
            client: "Starlight Ventures",
            amount: 42000,
            paid: true,
            issuedAt: now - 86400000 * 50,
            projectId: "proj-001",
            department: "Engineering",
        },
        {
            id: "inv-002",
            client: "Oak & Finch",
            amount: 18000,
            paid: false,
            issuedAt: now - 86400000 * 20,
            projectId: "proj-002",
            department: "Marketing",
        },
        {
            id: "inv-003",
            client: "Harborline Group",
            amount: 67000,
            paid: true,
            issuedAt: now - 86400000 * 75,
            projectId: "proj-001",
            department: "Engineering",
        },
    ];

    demoStore.data.tasks = [
        {
            id: "task-001",
            title: "Finalize onboarding checklist",
            status: "IN_PROGRESS",
            priority: "HIGH",
            dueDate: now + 86400000 * 4,
            ownerId: demoUser.uid,
            ownerName: demoUser.displayName,
            notes: "Align with PMO before publishing.",
            createdAt: now - 86400000 * 5,
        },
        {
            id: "task-002",
            title: "Prepare stakeholder briefing",
            status: "TODO",
            priority: "MEDIUM",
            dueDate: now + 86400000 * 9,
            ownerId: demoUser.uid,
            ownerName: demoUser.displayName,
            createdAt: now - 86400000 * 2,
        },
    ];

    demoStore.data.timesheets = [
        {
            id: "time-001",
            employeeId: "emp-001",
            employeeName: "Avery Nguyen",
            dateKey: new Date(now - 86400000 * 2).toISOString().slice(0, 10),
            hours: 7.5,
            status: "APPROVED",
            createdAt: now - 86400000 * 2,
        },
    ];

    demoStore.data.leave_requests = [
        {
            id: "leave-001",
            employeeId: "emp-003",
            employeeName: "Jordan Kim",
            policy: "ANNUAL",
            status: "APPROVED",
            startDateKey: new Date(now - 86400000 * 3).toISOString().slice(0, 10),
            endDateKey: new Date(now + 86400000 * 2).toISOString().slice(0, 10),
            createdAt: now - 86400000 * 6,
        },
    ];

    demoStore.data.documents = [
        {
            id: "doc-001",
            title: "Quarterly Risk Register",
            category: "Compliance",
            ownerName: "Demo Director",
            createdAt: now - 86400000 * 18,
            fileName: "risk-register-q3.pdf",
        },
    ];

    demoStore.data.notifications = [
        {
            id: "notif-001",
            message: "Market Pulse Q3 briefing deck ready for review.",
            createdAt: now - 86400000,
            read: false,
            senderName: "Riley Patel",
            entityType: "project",
            link: "/app/projects",
        },
    ];

    demoStore.data.activity_logs = [
        {
            id: "log-001",
            message: "Nimbus Rollout moved to In Progress",
            createdAt: now - 86400000 * 3,
            actorName: "Demo Director",
        },
    ];

    demoStore.data.milestones = [
        {
            id: "mile-001",
            projectId: "proj-001",
            title: "Pilot launch",
            status: "IN_PROGRESS",
            dueDate: now + 86400000 * 10,
            createdAt: now - 86400000 * 12,
        },
    ];

    demoStore.data.team_chat = [
        {
            id: "chat-001",
            scope: "dept",
            message: "Daily sync moved to 9:30 AM this week.",
            senderName: "Demo Director",
            createdAt: now - 3600000,
        },
    ];

    demoStore.data.comments = [
        {
            id: "comment-001",
            taskId: "task-001",
            message: "Please add the updated checklist link.",
            senderName: "Demo Director",
            createdAt: now - 7200000,
        },
    ];
}

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

function list(collection) {
    ensureDemoSeed();
    return clone(demoStore.data[collection] || []);
}

function get(collection, id) {
    ensureDemoSeed();
    const data = demoStore.data[collection] || [];
    const found = data.find((item) => String(item.id) === String(id));
    return found ? clone(found) : null;
}

function create(collection, payload) {
    ensureDemoSeed();
    const id = crypto.randomUUID();
    const record = { id, ...(payload || {}) };
    demoStore.data[collection] = demoStore.data[collection] || [];
    demoStore.data[collection].push(record);
    return clone(record);
}

function update(collection, id, updates) {
    ensureDemoSeed();
    const data = demoStore.data[collection] || [];
    const index = data.findIndex((item) => String(item.id) === String(id));
    if (index < 0) return null;
    data[index] = { ...data[index], ...(updates || {}) };
    return clone(data[index]);
}

function remove(collection, id) {
    ensureDemoSeed();
    const data = demoStore.data[collection] || [];
    const index = data.findIndex((item) => String(item.id) === String(id));
    if (index < 0) return false;
    data.splice(index, 1);
    return true;
}

module.exports = {
    isDemoMode,
    DEMO_SESSION_PREFIX,
    normalizeDemoRole,
    getDemoSessionId,
    getDemoRoleFromSessionId,
    isValidDemoSessionId,
    getDemoRedirect,
    listDemoRoles,
    buildDemoUser,
    list,
    get,
    create,
    update,
    remove,
};
