import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { AppState, Attendance, Grade, Lesson, SchoolClass, Settings, Student } from "./types";

const STORAGE_KEY = "edumaster-pro-state-v1";

const seed = (): AppState => {
  const c1 = crypto.randomUUID();
  const c2 = crypto.randomUUID();
  const s1 = crypto.randomUUID();
  const s2 = crypto.randomUUID();
  const s3 = crypto.randomUUID();
  return {
    classes: [
      {
        id: c1,
        name: "Matemática 9º Ano",
        subject: "Matemática",
        schedule: "Seg/Qua 19:00",
        room: "Sala 1",
        color: "#6C5CE7",
      },
      {
        id: c2,
        name: "Física Pré-Vestibular",
        subject: "Física",
        schedule: "Ter/Qui 20:00",
        room: "Sala 2",
        color: "#00CEC9",
      },
    ],
    students: [
      { id: s1, name: "Ana Souza", email: "ana@email.com", phone: "(11) 99999-0001", classId: c1 },
      {
        id: s2,
        name: "Bruno Lima",
        email: "bruno@email.com",
        phone: "(11) 99999-0002",
        classId: c1,
      },
      {
        id: s3,
        name: "Carla Mendes",
        email: "carla@email.com",
        phone: "(11) 99999-0003",
        classId: c2,
      },
    ],
    attendance: [],
    grades: [
      {
        id: crypto.randomUUID(),
        studentId: s1,
        title: "Prova 1",
        value: 8.5,
        date: new Date().toISOString(),
      },
      {
        id: crypto.randomUUID(),
        studentId: s2,
        title: "Prova 1",
        value: 7.0,
        date: new Date().toISOString(),
      },
    ],
    lessons: [
      {
        id: crypto.randomUUID(),
        date: new Date().toISOString().slice(0, 10),
        startTime: "19:00",
        endTime: "21:00",
        hourlyRate: 80,
        includeTransport: true,
        transportFee: 15,
        status: "paid",
      },
      {
        id: crypto.randomUUID(),
        date: new Date().toISOString().slice(0, 10),
        startTime: "20:00",
        endTime: "22:00",
        hourlyRate: 80,
        includeTransport: false,
        transportFee: 15,
        status: "pending",
      },
    ],
    settings: { hourlyRate: 80, transportFee: 15 },
  };
};

interface StoreCtx {
  state: AppState;
  // classes
  addClass: (c: Omit<SchoolClass, "id">) => void;
  updateClass: (id: string, c: Partial<SchoolClass>) => void;
  deleteClass: (id: string) => void;
  // students
  addStudent: (s: Omit<Student, "id">) => void;
  updateStudent: (id: string, s: Partial<Student>) => void;
  deleteStudent: (id: string) => void;
  // attendance
  addAttendance: (a: Omit<Attendance, "id">) => void;
  // grades
  addGrade: (g: Omit<Grade, "id">) => void;
  // lessons
  addLesson: (l: Omit<Lesson, "id">) => void;
  updateLesson: (id: string, l: Partial<Lesson>) => void;
  deleteLesson: (id: string) => void;
  // settings
  updateSettings: (s: Partial<Settings>) => void;
}

const Ctx = createContext<StoreCtx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => seed());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setState(JSON.parse(raw) as AppState);
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [hydrated, state]);

  const value: StoreCtx = {
    state,
    addClass: (c) =>
      setState((s) => ({ ...s, classes: [...s.classes, { ...c, id: crypto.randomUUID() }] })),
    updateClass: (id, c) =>
      setState((s) => ({
        ...s,
        classes: s.classes.map((x) => (x.id === id ? { ...x, ...c } : x)),
      })),
    deleteClass: (id) => setState((s) => ({ ...s, classes: s.classes.filter((x) => x.id !== id) })),
    addStudent: (st) =>
      setState((s) => ({ ...s, students: [...s.students, { ...st, id: crypto.randomUUID() }] })),
    updateStudent: (id, st) =>
      setState((s) => ({
        ...s,
        students: s.students.map((x) => (x.id === id ? { ...x, ...st } : x)),
      })),
    deleteStudent: (id) =>
      setState((s) => ({
        ...s,
        students: s.students.filter((x) => x.id !== id),
        attendance: s.attendance.filter((a) => a.studentId !== id),
        grades: s.grades.filter((g) => g.studentId !== id),
      })),
    addAttendance: (a) =>
      setState((s) => ({ ...s, attendance: [...s.attendance, { ...a, id: crypto.randomUUID() }] })),
    addGrade: (g) =>
      setState((s) => ({ ...s, grades: [...s.grades, { ...g, id: crypto.randomUUID() }] })),
    addLesson: (l) =>
      setState((s) => ({ ...s, lessons: [...s.lessons, { ...l, id: crypto.randomUUID() }] })),
    updateLesson: (id, l) =>
      setState((s) => ({
        ...s,
        lessons: s.lessons.map((x) => (x.id === id ? { ...x, ...l } : x)),
      })),
    deleteLesson: (id) =>
      setState((s) => ({ ...s, lessons: s.lessons.filter((x) => x.id !== id) })),
    updateSettings: (st) => setState((s) => ({ ...s, settings: { ...s.settings, ...st } })),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}

// helpers
export function durationHours(start: string, end: string): number {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const mins = eh * 60 + em - (sh * 60 + sm);
  return Math.max(0, mins / 60);
}

export function lessonValue(l: {
  startTime: string;
  endTime: string;
  hourlyRate: number;
  includeTransport: boolean;
  transportFee: number;
}) {
  return (
    durationHours(l.startTime, l.endTime) * l.hourlyRate + (l.includeTransport ? l.transportFee : 0)
  );
}
