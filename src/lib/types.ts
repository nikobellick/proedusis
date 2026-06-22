export type ClassColor = string;

export interface SchoolClass {
  id: string;
  name: string;
  subject: string;
  schedule: string;
  room: string;
  color: ClassColor;
  completed?: boolean;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  phone: string;
  classId: string;
}

export type AttendanceStatus = "present" | "absent" | "justified";

export interface Attendance {
  id: string;
  studentId: string;
  date: string; // ISO date
  status: AttendanceStatus;
}

export interface Grade {
  id: string;
  studentId: string;
  title: string;
  value: number; // 0-10
  date: string;
}

export type LessonStatus = "pending" | "paid";

export interface Lesson {
  id: string;
  classId?: string;
  date: string;
  startTime: string; // HH:mm
  endTime: string;
  hourlyRate: number;
  includeTransport: boolean;
  transportFee: number;
  status: LessonStatus;
}

export interface Settings {
  hourlyRate: number;
  transportFee: number;
}

export interface AppState {
  classes: SchoolClass[];
  students: Student[];
  attendance: Attendance[];
  grades: Grade[];
  lessons: Lesson[];
  settings: Settings;
}

export const CLASS_COLORS = [
  "#6C5CE7",
  "#00CEC9",
  "#00b894",
  "#fdcb6e",
  "#d63031",
  "#e84393",
  "#0984e3",
  "#fd79a8",
];
