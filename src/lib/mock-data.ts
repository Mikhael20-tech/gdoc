import { ActivityEvent, AppState, Group, Subtask, SubtaskStatus } from "./types";

const SUBTASK_TITLES = [
  "Requirements analysis",
  "ERD design",
  "Database schema & seed data",
  "API endpoints",
  "Final report & slides",
];

const DUMMY_TEAM_SPECS: {
  id: string;
  name: string;
  progressPct: number;
  health: "on_track" | "stalled" | "overdue";
  issueSummary?: string;
  issueSince?: string;
  members: [string, string, string, string];
  statuses: [SubtaskStatus, SubtaskStatus, SubtaskStatus, SubtaskStatus, SubtaskStatus];
}[] = [
  {
    id: "g-atlas",
    name: "Team Atlas",
    progressPct: 40,
    health: "stalled",
    issueSummary: "No handover for 6 days",
    issueSince: "29 Nov",
    members: ["Dimas Wijaya", "Siti Rahma", "Farhan Ali", "Rina Marlina"],
    statuses: ["done", "done", "holding", "waiting", "waiting"],
  },
  {
    id: "g-lyra",
    name: "Team Lyra",
    progressPct: 40,
    health: "overdue",
    issueSummary: "2 sub-tasks overdue",
    issueSince: "2 Dec",
    members: ["Putri Ananda", "Kevin Tan", "Ayu Lestari", "Deni Kurniawan"],
    statuses: ["done", "done", "overdue", "overdue", "waiting"],
  },
  {
    id: "g-vega",
    name: "Team Vega",
    progressPct: 60,
    health: "on_track",
    members: ["Fajar Hidayat", "Dina Kartika", "Yoga Prasetyo", "Salsa Amelia"],
    statuses: ["done", "done", "done", "holding", "waiting"],
  },
  {
    id: "g-nova",
    name: "Team Nova",
    progressPct: 80,
    health: "on_track",
    members: ["Rizky Ananda", "Putri Maharani", "Bagas Wicaksono", "Intan Permata"],
    statuses: ["done", "done", "done", "done", "holding"],
  },
  {
    id: "g-sirius",
    name: "Team Sirius",
    progressPct: 60,
    health: "on_track",
    members: ["Aldi Firmansyah", "Nabila Zahra", "Dimas Arya", "Citra Lestari"],
    statuses: ["done", "done", "done", "holding", "waiting"],
  },
  {
    id: "g-draco",
    name: "Team Draco",
    progressPct: 80,
    health: "on_track",
    members: ["Hendra Gunawan", "Tiara Sari", "Fikri Ramadhan", "Wulan Agustina"],
    statuses: ["done", "done", "done", "done", "handover_pending"],
  },
  {
    id: "g-cygnus",
    name: "Team Cygnus",
    progressPct: 60,
    health: "on_track",
    members: ["Galih Saputro", "Annisa Rahma", "Reza Pahlevi", "Maya Puspita"],
    statuses: ["done", "done", "done", "holding", "waiting"],
  },
  {
    id: "g-aquila",
    name: "Team Aquila",
    progressPct: 80,
    health: "on_track",
    members: ["Ilham Maulana", "Sekar Ayu", "Teguh Santoso", "Rani Oktaviani"],
    statuses: ["done", "done", "done", "done", "holding"],
  },
  {
    id: "g-perseus",
    name: "Team Perseus",
    progressPct: 60,
    health: "on_track",
    members: ["Yusuf Hakim", "Dewi Anggraini", "Arif Budiman", "Lala Safitri"],
    statuses: ["done", "done", "done", "holding", "waiting"],
  },
  {
    id: "g-hydra",
    name: "Team Hydra",
    progressPct: 80,
    health: "on_track",
    members: ["Kevin Wijaya", "Melati Indah", "Bayu Nugroho", "Fitri Handayani"],
    statuses: ["done", "done", "done", "done", "handover_pending"],
  },
];

const ROLE_LABELS = [
  "Requirements & Docs",
  "ERD & Schema",
  "Database & Queries",
  "Backend API",
];

function initialsOf(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

const GENERATED_GROUPS: Group[] = DUMMY_TEAM_SPECS.map((spec) => ({
  id: spec.id,
  name: spec.name,
  courseId: "c-if2240",
  courseCode: "IF2240",
  assignmentId: "a-library",
  assignmentTitle: "Final Project: Campus Library System",
  progressPct: spec.progressPct,
  health: spec.health,
  issueSummary: spec.issueSummary,
  issueSince: spec.issueSince,
  members: spec.members.map((mName, idx) => ({
    id: `${spec.id}-m${idx + 1}`,
    name: mName,
    initials: initialsOf(mName),
    roleLabel: ROLE_LABELS[idx],
    contributionPct: 0,
    handoversCompleted: 0,
    avgHoldHours: 16 + idx * 4,
  })),
}));

const GENERATED_SUBTASKS: Subtask[] = DUMMY_TEAM_SPECS.flatMap((spec) =>
  spec.statuses.map((stStatus, idx) => {
    const memberIdx = idx % 4;
    const holderName = spec.members[memberIdx];
    const holderId = `${spec.id}-m${memberIdx + 1}`;
    const nextIdx = (idx + 1) % 4;
    const nextName = spec.members[nextIdx];
    const nextId = `${spec.id}-m${nextIdx + 1}`;
    const dueDays = [3, 5, 10, 14, 18];

    return {
      id: `${spec.id}-st-${idx + 1}`,
      order: idx + 1,
      weight: 1,
      title: SUBTASK_TITLES[idx],
      description: `${SUBTASK_TITLES[idx]} deliverable for ${spec.name}.`,
      groupId: spec.id,
      holderId,
      holderName,
      pendingToId: stStatus === "handover_pending" ? nextId : undefined,
      pendingToName: stStatus === "handover_pending" ? nextName : undefined,
      status: stStatus,
      dueDate: `${dueDays[idx]} Dec 2026`,
      updatedAt:
        stStatus === "done"
          ? "Accepted"
          : stStatus === "overdue"
          ? "Overdue"
          : stStatus === "handover_pending"
          ? "5 Dec · 09:00"
          : stStatus === "holding"
          ? "Holding baton"
          : "Waiting",
      evidences:
        stStatus === "done" || stStatus === "handover_pending"
          ? [
              {
                id: `${spec.id}-ev-${idx + 1}`,
                label: `${spec.name.toLowerCase().replace(" ", "-")}-step-${idx + 1}.pdf`,
                url: `https://github.com/academiaflow/${spec.id}/pull/${idx + 10}`,
                addedBy: holderName,
                addedAt: "2 Dec · 15:00",
              },
            ]
          : [],
      history: [],
    };
  })
);

const GENERATED_ACTIVITIES: ActivityEvent[] = DUMMY_TEAM_SPECS.flatMap((spec) => {
  const [m1, m2, m3, m4] = spec.members;
  const baseEvents: ActivityEvent[] = [
    {
      id: `${spec.id}-act-1`,
      groupId: spec.id,
      groupName: spec.name,
      actorName: m1,
      action: "handed over",
      target: `${SUBTASK_TITLES[0]} → ${m2}`,
      timestamp: "27 Nov · 14:20",
      type: "handover",
    },
    {
      id: `${spec.id}-act-2`,
      groupId: spec.id,
      groupName: spec.name,
      actorName: m2,
      action: "accepted",
      target: `${SUBTASK_TITLES[0]} from ${m1}`,
      timestamp: "28 Nov · 09:10",
      type: "accept",
    },
    {
      id: `${spec.id}-act-3`,
      groupId: spec.id,
      groupName: spec.name,
      actorName: m2,
      action: "handed over",
      target: `${SUBTASK_TITLES[1]} → ${m3}`,
      timestamp: "29 Nov · 16:45",
      type: "handover",
    },
  ];
  if (spec.health === "overdue") {
    baseEvents.push({
      id: `${spec.id}-act-4`,
      groupId: spec.id,
      groupName: spec.name,
      actorName: "System",
      action: "flagged overdue",
      target: `${SUBTASK_TITLES[2]} (${m3}, ${m4})`,
      timestamp: "2 Dec · 00:01",
      type: "overdue",
    });
  } else if (spec.health === "on_track") {
    baseEvents.push({
      id: `${spec.id}-act-4`,
      groupId: spec.id,
      groupName: spec.name,
      actorName: m3,
      action: "accepted",
      target: `${SUBTASK_TITLES[1]} from ${m2}`,
      timestamp: "3 Dec · 11:30",
      type: "accept",
    });
  }
  return baseEvents;
});

export const INITIAL_STATE: AppState = {
  currentUserId: "u-raka",
  theme: "light",
  lang: "EN",
  users: [
    {
      id: "u-raka",
      name: "Raka Pratama",
      initials: "RP",
      email: "raka.pratama@telkomuniversity.ac.id",
      role: "student",
      institution: "Telkom University Surabaya",
      studentId: "1202220041",
    },
    {
      id: "u-nadia",
      name: "Nadia Putri",
      initials: "NP",
      email: "nadia.putri@telkomuniversity.ac.id",
      role: "student",
      institution: "Telkom University Surabaya",
      studentId: "1202220058",
    },
    {
      id: "u-bima",
      name: "Bima Saputra",
      initials: "BS",
      email: "bima.saputra@telkomuniversity.ac.id",
      role: "student",
      institution: "Telkom University Surabaya",
      studentId: "1202220063",
    },
    {
      id: "u-laras",
      name: "Laras Ayu",
      initials: "LA",
      email: "laras.ayu@telkomuniversity.ac.id",
      role: "student",
      institution: "Telkom University Surabaya",
      studentId: "1202220079",
    },
    {
      id: "u-sari",
      name: "Dr. Sari Wulandari",
      initials: "SW",
      email: "sari.wulandari@telkomuniversity.ac.id",
      role: "lecturer",
      institution: "Telkom University Surabaya",
    },
  ],
  courses: [
    {
      id: "c-if2240",
      code: "IF2240",
      section: "TI-08-03",
      semester: "Ganjil 2026/2027",
      title: "Database Systems",
      joinCode: "DB24X7",
      lecturerId: "u-sari",
      lecturerName: "Dr. Sari Wulandari",
      studentCount: 42,
      groupCount: 11,
      enrolledStudentIds: ["u-raka", "u-nadia", "u-bima", "u-laras"],
    },
    {
      id: "c-if2250",
      code: "IF2250",
      section: "TI-08-01",
      semester: "Ganjil 2026/2027",
      title: "Software Engineering",
      joinCode: "SE26K9",
      lecturerId: "u-sari",
      lecturerName: "Dr. Sari Wulandari",
      studentCount: 36,
      groupCount: 9,
      enrolledStudentIds: ["u-nadia"],
    },
  ],
  assignments: [
    {
      id: "a-library",
      courseId: "c-if2240",
      courseCode: "IF2240",
      title: "Final Project: Campus Library System",
      description:
        "Design and implement a relational database and REST API for the Telkom University Surabaya campus library, including borrowing workflows, fine calculations, and audit logs.",
      dueDate: "20 Dec 2026 · 23:59",
      requireEvidence: true,
      autoRemindOverdue: true,
      maxHoldDays: 3,
      groupCount: 11,
    },
    {
      id: "a-sprint2",
      courseId: "c-if2250",
      courseCode: "IF2250",
      title: "Sprint 2: Requirements & Architecture Spec",
      description:
        "Deliver SRS document, domain model, and sequence diagrams for the campus room booking module.",
      dueDate: "18 Dec 2026 · 23:59",
      requireEvidence: true,
      autoRemindOverdue: true,
      maxHoldDays: 4,
      groupCount: 9,
    },
  ],
  groups: [
    {
      id: "g-orion",
      name: "Team Orion",
      courseId: "c-if2240",
      courseCode: "IF2240",
      assignmentId: "a-library",
      assignmentTitle: "Final Project: Campus Library System",
      progressPct: 20,
      health: "overdue",
      issueSummary: "API endpoints overdue (Bima)",
      issueSince: "1 Dec",
      members: [
        {
          id: "u-laras",
          name: "Laras Ayu",
          initials: "LA",
          roleLabel: "Requirements & Final Report",
          contributionPct: 100,
          handoversCompleted: 1,
          avgHoldHours: 14,
        },
        {
          id: "u-raka",
          name: "Raka Pratama",
          initials: "RP",
          roleLabel: "ERD & Schema",
          contributionPct: 0,
          handoversCompleted: 0,
          avgHoldHours: 18,
        },
        {
          id: "u-nadia",
          name: "Nadia Putri",
          initials: "NP",
          roleLabel: "Database & Queries",
          contributionPct: 0,
          handoversCompleted: 0,
          avgHoldHours: 22,
        },
        {
          id: "u-bima",
          name: "Bima Saputra",
          initials: "BS",
          roleLabel: "Backend API",
          contributionPct: 0,
          handoversCompleted: 0,
          avgHoldHours: 0,
        },
      ],
    },
    ...GENERATED_GROUPS,
  ],
  subtasks: [
    {
      id: "st-1",
      order: 1,
      weight: 1,
      title: "Requirements analysis",
      description:
        "Gather campus library borrowing rules, fine policies, and user stories for the system.",
      groupId: "g-orion",
      holderId: "u-laras",
      holderName: "Laras Ayu",
      status: "done",
      dueDate: "3 Dec 2026",
      updatedAt: "2 Dec · 17:40",
      evidenceUrl: "https://drive.google.com/file/d/requirements-v2",
      evidenceLabel: "SRS_CampusLibrary_v2.pdf",
      handoverNote: "All 14 functional requirements verified and signed off.",
      evidences: [
        {
          id: "ev-1",
          label: "SRS_CampusLibrary_v2.pdf",
          url: "https://drive.google.com/file/d/requirements-v2",
          addedBy: "Laras Ayu",
          addedAt: "2 Dec · 16:15",
        },
      ],
      history: [
        { id: "h-1", actor: "Laras Ayu", action: "added evidence SRS_CampusLibrary_v2.pdf", timestamp: "2 Dec · 16:15" },
        { id: "h-2", actor: "Raka Pratama", action: "accepted baton from Laras Ayu", timestamp: "2 Dec · 17:40" },
      ],
    },
    {
      id: "st-2",
      order: 2,
      weight: 1,
      title: "ERD design",
      description:
        "Finalize crow's-foot ERD diagram and constraint annotations for lecturer checkpoint.",
      groupId: "g-orion",
      holderId: "u-raka",
      holderName: "Raka Pratama",
      pendingToId: "u-nadia",
      pendingToName: "Nadia Putri",
      status: "handover_pending",
      dueDate: "5 Dec 2026",
      updatedAt: "5 Dec · 09:14",
      evidenceUrl: "https://github.com/team-orion/campus-library/blob/main/docs/erd-v3.png",
      evidenceLabel: "erd-v3.png (commit 8f2a1c)",
      handoverNote:
        "Updated cardinalities on loan_items and added index notes. Ready for your schema & seed data.",
      receivedFromName: "Laras Ayu",
      receivedFromNote: "All 14 functional requirements verified and signed off.",
      receivedFromEvidence: "SRS_CampusLibrary_v2.pdf",
      evidences: [
        {
          id: "ev-2",
          label: "erd-v3.png (commit 8f2a1c)",
          url: "https://github.com/team-orion/campus-library/blob/main/docs/erd-v3.png",
          addedBy: "Raka Pratama",
          addedAt: "5 Dec · 09:10",
        },
      ],
      history: [
        { id: "h-3", actor: "Raka Pratama", action: "accepted Requirements analysis from Laras Ayu", timestamp: "2 Dec · 17:40" },
        { id: "h-4", actor: "Raka Pratama", action: "added evidence erd-v3.png (commit 8f2a1c)", timestamp: "5 Dec · 09:10" },
        { id: "h-5", actor: "Raka Pratama", action: "handed over to Nadia Putri", timestamp: "5 Dec · 09:14" },
      ],
    },
    {
      id: "st-3",
      order: 3,
      weight: 1,
      title: "Database schema & seed data",
      description:
        "Create PostgreSQL DDL for books, members, loans, and fines tables with realistic seed records.",
      groupId: "g-orion",
      holderId: "u-nadia",
      holderName: "Nadia Putri",
      status: "waiting",
      dueDate: "10 Dec 2026",
      updatedAt: "Waiting for ERD handover",
      receivedFromName: "Raka Pratama",
      receivedFromNote: "Updated cardinalities on loan_items and added index notes. Ready for your schema & seed data.",
      receivedFromEvidence: "erd-v3.png (commit 8f2a1c)",
      evidences: [],
      history: [
        { id: "h-6", actor: "System", action: "assigned to Nadia Putri (next in chain)", timestamp: "2 Dec · 09:00" },
      ],
    },
    {
      id: "st-4",
      order: 4,
      lane: "parallel",
      weight: 1,
      title: "API endpoints",
      description:
        "Implement REST endpoints for /books, /loans, and /returns with input validation (parallel branch).",
      groupId: "g-orion",
      holderId: "u-bima",
      holderName: "Bima Saputra",
      status: "overdue",
      dueDate: "1 Dec 2026",
      updatedAt: "Overdue · inactive since 24 Nov",
      evidences: [],
      history: [
        { id: "h-7", actor: "System", action: "flagged overdue (no activity since 24 Nov)", timestamp: "2 Dec · 00:01" },
      ],
    },
    {
      id: "st-5",
      order: 5,
      weight: 1,
      title: "Final report & slides",
      description:
        "Compile architecture documentation, test results, and presentation slides for lecturer submission.",
      groupId: "g-orion",
      holderId: "u-laras",
      holderName: "Laras Ayu",
      status: "waiting",
      dueDate: "18 Dec 2026",
      updatedAt: "Waiting on previous steps",
      evidences: [],
      history: [],
    },
    ...GENERATED_SUBTASKS,
  ],
  handovers: [
    {
      id: "ho-1",
      subtaskId: "st-2",
      subtaskTitle: "ERD design",
      groupId: "g-orion",
      groupName: "Team Orion",
      courseCode: "IF2240",
      fromId: "u-raka",
      fromName: "Raka Pratama",
      toId: "u-nadia",
      toName: "Nadia Putri",
      note: "Updated cardinalities on loan_items and added index notes. Ready for your schema & seed data.",
      evidenceUrl: "https://github.com/team-orion/campus-library/blob/main/docs/erd-v3.png",
      evidenceLabel: "erd-v3.png (commit 8f2a1c)",
      sentAt: "5 Dec · 09:14",
      status: "pending",
    },
  ],
  activities: [
    {
      id: "act-1",
      groupId: "g-orion",
      groupName: "Team Orion",
      actorName: "Raka Pratama",
      action: "handed over",
      target: "ERD design → Nadia Putri",
      timestamp: "5 Dec · 09:14",
      type: "handover",
    },
    {
      id: "act-2",
      groupId: "g-orion",
      groupName: "Team Orion",
      actorName: "System",
      action: "flagged overdue",
      target: "API endpoints (Bima Saputra)",
      timestamp: "2 Dec · 00:01",
      type: "overdue",
    },
    {
      id: "act-3",
      groupId: "g-orion",
      groupName: "Team Orion",
      actorName: "Raka Pratama",
      action: "accepted",
      target: "Requirements analysis from Laras Ayu",
      timestamp: "2 Dec · 17:40",
      type: "accept",
    },
    ...GENERATED_ACTIVITIES,
  ],
  reports: [
    {
      id: "rep-1",
      groupId: "g-orion",
      groupName: "Team Orion",
      courseCode: "IF2240",
      reporterName: "Raka Pratama",
      targetMemberName: "Bima Saputra",
      reason:
        "No commit or response on API endpoints since 24 Nov. Blocking integration and final report.",
      createdAt: "4 Dec · 19:30",
      status: "open",
    },
  ],
  notifications: [
    {
      id: "notif-1",
      userId: "u-nadia",
      title: "Handover pending",
      body: "Raka Pratama sent ERD design to you (waiting since 09:14).",
      timestamp: "5 Dec · 09:14",
      read: false,
      href: "/student/handovers",
    },
    {
      id: "notif-2",
      userId: "u-raka",
      title: "Sub-task overdue",
      body: "Team Orion · API endpoints (Bima Saputra) is overdue since 1 Dec.",
      timestamp: "2 Dec · 00:01",
      read: true,
      href: "/student/workspace",
    },
    {
      id: "notif-3",
      userId: "u-bima",
      title: "Sub-task overdue",
      body: "Your sub-task API endpoints is overdue since 1 Dec.",
      timestamp: "2 Dec · 00:01",
      read: false,
      href: "/student/workspace",
    },
  ],
  thesisChapters: [
    {
      id: "th-1",
      order: 1,
      titleEn: "Chapter 1: Introduction & Problem Statement",
      titleId: "Bab 1: Pendahuluan & Rumusan Masalah",
      studentId: "u-raka",
      studentName: "Raka Pratama",
      advisorId: "u-sari",
      advisorName: "Dr. Sari Wulandari",
      status: "approved",
      dueDate: "15 Nov 2026",
      updatedAt: "14 Nov · 16:20",
      draftUrl: "https://docs.google.com/document/d/bab1-raka-approved",
      draftLabel: "Bab1_Pendahuluan_v3.pdf",
      studentNote: "Added Telkom University Surabaya field interview citations.",
      advisorNote: "Approved. Strong problem framing.",
    },
    {
      id: "th-2",
      order: 2,
      titleEn: "Chapter 2: Literature Review",
      titleId: "Bab 2: Tinjauan Pustaka",
      studentId: "u-raka",
      studentName: "Raka Pratama",
      advisorId: "u-sari",
      advisorName: "Dr. Sari Wulandari",
      status: "in_review",
      dueDate: "5 Dec 2026",
      updatedAt: "4 Dec · 10:15",
      draftUrl: "https://docs.google.com/document/d/bab2-raka-review",
      draftLabel: "Bab2_TinjauanPustaka_v2.pdf",
      studentNote: "Compared relay accountability models vs Kanban & Trello.",
    },
    {
      id: "th-3",
      order: 3,
      titleEn: "Chapter 3: System Design & Methodology",
      titleId: "Bab 3: Metodologi & Perancangan Sistem",
      studentId: "u-raka",
      studentName: "Raka Pratama",
      advisorId: "u-sari",
      advisorName: "Dr. Sari Wulandari",
      status: "waiting",
      dueDate: "18 Dec 2026",
      updatedAt: "Waiting for Chapter 2 approval",
    },
    {
      id: "th-4",
      order: 4,
      titleEn: "Chapter 4: Implementation & Evaluation",
      titleId: "Bab 4: Implementasi & Pengujian",
      studentId: "u-raka",
      studentName: "Raka Pratama",
      advisorId: "u-sari",
      advisorName: "Dr. Sari Wulandari",
      status: "waiting",
      dueDate: "5 Jan 2027",
      updatedAt: "Waiting on Chapter 3",
    },
    {
      id: "th-5",
      order: 5,
      titleEn: "Chapter 5: Conclusion & Defense Slides",
      titleId: "Bab 5: Kesimpulan & Slide Sidang",
      studentId: "u-raka",
      studentName: "Raka Pratama",
      advisorId: "u-sari",
      advisorName: "Dr. Sari Wulandari",
      status: "waiting",
      dueDate: "15 Jan 2027",
      updatedAt: "Waiting on Chapter 4",
    },
  ],
};
