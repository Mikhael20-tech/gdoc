import { AppState, User } from "./types";

export const DEFAULT_USERS: User[] = [
  {
    id: "u-mikhael",
    name: "Mikhael",
    initials: "MK",
    email: "mikhael@telkomuniversity.ac.id",
    role: "lecturer",
    institution: "Telkom University Surabaya",
    password: "123",
  },
  {
    id: "u-allfridho",
    name: "Allfridho Prima",
    initials: "AP",
    email: "allfridhoprima@student.telkomuniversity.ac.id",
    role: "student",
    institution: "Telkom University Surabaya",
    password: "123",
  },
  {
    id: "u-cris",
    name: "Cris",
    initials: "CR",
    email: "cris@student.telkomuniversity.ac.id",
    role: "student",
    institution: "Telkom University Surabaya",
    password: "123",
  },
];

export const INITIAL_STATE: AppState = {
  currentUserId: "",
  theme: "light",
  lang: "EN",
  users: DEFAULT_USERS,
  courses: [],
  assignments: [],
  groups: [],
  subtasks: [],
  handovers: [],
  activities: [],
  reports: [],
  notifications: [],
  thesisChapters: [],
};
