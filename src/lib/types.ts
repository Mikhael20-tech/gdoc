export type UserRole = "student" | "lecturer";

export type ThemeMode = "dark" | "light";
export type Language = "EN" | "ID";

export type SubtaskStatus =
  | "waiting"
  | "holding"
  | "handover_pending"
  | "done"
  | "returned"
  | "overdue";

export interface User {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: UserRole;
  institution: string;
  studentId?: string;
  password?: string;
}

export interface Course {
  id: string;
  code: string;
  section: string;
  semester?: string;
  title: string;
  joinCode: string;
  lecturerId: string;
  lecturerName: string;
  studentCount: number;
  groupCount: number;
  enrolledStudentIds: string[];
}

export interface GroupMember {
  id: string;
  name: string;
  initials: string;
  roleLabel: string;
  contributionPct: number;
  handoversCompleted: number;
  avgHoldHours: number;
}

export interface SubtaskEvidence {
  id: string;
  label: string;
  url: string;
  addedBy: string;
  addedAt: string;
}

export interface SubtaskHistoryItem {
  id: string;
  actor: string;
  action: string;
  timestamp: string;
}

export interface Subtask {
  id: string;
  order: number;
  lane?: "main" | "parallel";
  weight?: number;
  title: string;
  description: string;
  groupId: string;
  holderId: string;
  holderName: string;
  pendingToId?: string;
  pendingToName?: string;
  status: SubtaskStatus;
  dueDate: string;
  updatedAt: string;
  evidenceUrl?: string;
  evidenceLabel?: string;
  handoverNote?: string;
  receivedFromName?: string;
  receivedFromNote?: string;
  receivedFromEvidence?: string;
  evidences?: SubtaskEvidence[];
  history?: SubtaskHistoryItem[];
}

export interface Group {
  id: string;
  name: string;
  courseId: string;
  courseCode: string;
  assignmentId: string;
  assignmentTitle: string;
  members: GroupMember[];
  progressPct: number;
  health: "on_track" | "stalled" | "overdue";
  issueSummary?: string;
  issueSince?: string;
}

export interface Assignment {
  id: string;
  courseId: string;
  courseCode: string;
  title: string;
  description: string;
  dueDate: string;
  requireEvidence: boolean;
  autoRemindOverdue: boolean;
  maxHoldDays: number;
  groupCount: number;
  excludedStudentIds?: string[];
}

export interface HandoverItem {
  id: string;
  subtaskId: string;
  subtaskTitle: string;
  groupId: string;
  groupName: string;
  courseCode: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  note: string;
  evidenceUrl?: string;
  evidenceLabel?: string;
  sentAt: string;
  status: "pending" | "accepted" | "returned";
  returnReason?: string;
}

export interface ActivityEvent {
  id: string;
  groupId: string;
  groupName: string;
  actorName: string;
  action: string;
  target: string;
  timestamp: string;
  type: "handover" | "accept" | "return" | "overdue" | "remind" | "report" | "course";
}

export type ReportVerdict = "valid_inactive" | "false_alarm";

export interface ReportTimelineEvent {
  id: string;
  actor: string;
  actionEn: string;
  actionId: string;
  timestamp: string;
}

export interface InactiveReport {
  id: string;
  groupId: string;
  groupName: string;
  courseCode: string;
  reporterId?: string;
  reporterName: string;
  targetMemberId?: string;
  targetMemberName: string;
  lecturerId?: string;
  lecturerName?: string;
  reason: string;
  createdAt: string;
  receivedByLecturerAt?: string;
  lecturerViewedAt?: string;
  resolvedAt?: string;
  status: "open" | "resolved";
  verdict?: ReportVerdict;
  lecturerNote?: string;
  timeline?: ReportTimelineEvent[];
}

export interface NotificationItem {
  id: string;
  userId?: string;
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  href?: string;
}

export type ThesisChapterStatus =
  | "waiting"
  | "drafting"
  | "in_review"
  | "revision"
  | "approved";

export interface ThesisChapter {
  id: string;
  order: number;
  titleEn: string;
  titleId: string;
  studentId: string;
  studentName: string;
  advisorId: string;
  advisorName: string;
  status: ThesisChapterStatus;
  dueDate: string;
  updatedAt: string;
  draftUrl?: string;
  draftLabel?: string;
  studentNote?: string;
  advisorNote?: string;
}

export interface AppState {
  currentUserId: string;
  theme: ThemeMode;
  lang: Language;
  users: User[];
  courses: Course[];
  assignments: Assignment[];
  groups: Group[];
  subtasks: Subtask[];
  handovers: HandoverItem[];
  activities: ActivityEvent[];
  reports: InactiveReport[];
  notifications: NotificationItem[];
  thesisChapters?: ThesisChapter[];
}

