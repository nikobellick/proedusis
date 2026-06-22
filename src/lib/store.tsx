import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { AppState, Attendance, Grade, Lesson, SchoolClass, Settings, Student } from "./types";

const LEGACY_KEY = "edumaster-pro-state-v1";
const MIGRATED_FLAG = "edumaster-pro-migrated-v1";

const empty = (): AppState => ({
  classes: [],
  students: [],
  attendance: [],
  grades: [],
  lessons: [],
  settings: { hourlyRate: 80, transportFee: 15 },
});

interface StoreCtx {
  state: AppState;
  loading: boolean;
  addClass: (c: Omit<SchoolClass, "id">) => Promise<void>;
  updateClass: (id: string, c: Partial<SchoolClass>) => Promise<void>;
  deleteClass: (id: string) => Promise<void>;
  addStudent: (s: Omit<Student, "id">) => Promise<void>;
  updateStudent: (id: string, s: Partial<Student>) => Promise<void>;
  deleteStudent: (id: string) => Promise<void>;
  addAttendance: (a: Omit<Attendance, "id">) => Promise<void>;
  addGrade: (g: Omit<Grade, "id">) => Promise<void>;
  addLesson: (l: Omit<Lesson, "id">) => Promise<void>;
  updateLesson: (id: string, l: Partial<Lesson>) => Promise<void>;
  deleteLesson: (id: string) => Promise<void>;
  updateSettings: (s: Partial<Settings>) => Promise<void>;
}

const Ctx = createContext<StoreCtx | null>(null);

// ---- row <-> domain mappers
type DbRow = Record<string, unknown>;
const mapClass = (r: DbRow): SchoolClass => ({
  id: r.id as string,
  name: (r.name as string) ?? "",
  subject: (r.subject as string) ?? "",
  schedule: (r.schedule as string) ?? "",
  room: (r.room as string) ?? "",
  color: (r.color as string) ?? "#6C5CE7",
  completed: Boolean(r.completed),
});
const mapStudent = (r: DbRow): Student => ({
  id: r.id as string,
  name: (r.name as string) ?? "",
  email: (r.email as string) ?? "",
  phone: (r.phone as string) ?? "",
  classId: (r.class_id as string) ?? "",
});
const mapLesson = (r: DbRow): Lesson => ({
  id: r.id as string,
  date: r.date as string,
  startTime: (r.start_time as string) ?? "00:00",
  endTime: (r.end_time as string) ?? "00:00",
  hourlyRate: Number(r.hourly_rate ?? 0),
  includeTransport: Boolean(r.include_transport),
  transportFee: Number(r.transport_fee ?? 0),
  status: ((r.status as string) === "paid" ? "paid" : "pending") as Lesson["status"],
});
const mapGrade = (r: DbRow): Grade => ({
  id: r.id as string,
  studentId: r.student_id as string,
  title: (r.title as string) ?? "",
  value: Number(r.value ?? 0),
  date: (r.date as string) ?? new Date().toISOString(),
});
const mapAttendance = (r: DbRow): Attendance => ({
  id: r.id as string,
  studentId: r.student_id as string,
  date: r.date as string,
  status: r.present ? "present" : "absent",
});

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => empty());
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Track auth
  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active) setUserId(data.user?.id ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUserId(session?.user?.id ?? null);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Load on user change + one-time legacy migration
  useEffect(() => {
    if (!userId) {
      setState(empty());
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      setLoading(true);
      // one-time migration from legacy localStorage
      try {
        const raw = localStorage.getItem(LEGACY_KEY);
        const flag = localStorage.getItem(MIGRATED_FLAG);
        if (raw && !flag) {
          const legacy = JSON.parse(raw) as AppState;
          const { count } = await supabase
            .from("classes")
            .select("id", { count: "exact", head: true });
          if ((count ?? 0) === 0) {
            await migrateLegacy(legacy, userId);
          }
          localStorage.setItem(MIGRATED_FLAG, "1");
        }
      } catch (e) {
        console.error("legacy migration failed", e);
      }

      const [cls, stu, les, gra, att, set] = await Promise.all([
        supabase.from("classes").select("*").order("created_at"),
        supabase.from("students").select("*").order("created_at"),
        supabase.from("lessons").select("*").order("date", { ascending: false }),
        supabase.from("grades").select("*").order("date", { ascending: false }),
        supabase.from("attendance").select("*"),
        supabase.from("user_settings").select("*").eq("user_id", userId).maybeSingle(),
      ]);
      if (!active) return;
      setState({
        classes: (cls.data ?? []).map(mapClass),
        students: (stu.data ?? []).map(mapStudent),
        lessons: (les.data ?? []).map(mapLesson),
        grades: (gra.data ?? []).map(mapGrade),
        attendance: (att.data ?? []).map(mapAttendance),
        settings: set.data
          ? {
              hourlyRate: Number(set.data.hourly_rate ?? 80),
              transportFee: Number(set.data.transport_fee ?? 15),
            }
          : { hourlyRate: 80, transportFee: 15 },
      });
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [userId]);

  const requireUser = () => {
    if (!userId) throw new Error("Not authenticated");
    return userId;
  };

  const value: StoreCtx = {
    state,
    loading,
    addClass: async (c) => {
      const uid = requireUser();
      const { data, error } = await supabase
        .from("classes")
        .insert({ user_id: uid, ...c })
        .select()
        .single();
      if (error) throw error;
      setState((s) => ({ ...s, classes: [...s.classes, mapClass(data)] }));
    },
    updateClass: async (id, c) => {
      const { error } = await supabase.from("classes").update(c).eq("id", id);
      if (error) throw error;
      setState((s) => ({
        ...s,
        classes: s.classes.map((x) => (x.id === id ? { ...x, ...c } : x)),
      }));
    },
    deleteClass: async (id) => {
      const { error } = await supabase.from("classes").delete().eq("id", id);
      if (error) throw error;
      setState((s) => ({ ...s, classes: s.classes.filter((x) => x.id !== id) }));
    },
    addStudent: async (st) => {
      const uid = requireUser();
      const { data, error } = await supabase
        .from("students")
        .insert({
          user_id: uid,
          name: st.name,
          email: st.email,
          phone: st.phone,
          class_id: st.classId || null,
        })
        .select()
        .single();
      if (error) throw error;
      setState((s) => ({ ...s, students: [...s.students, mapStudent(data)] }));
    },
    updateStudent: async (id, st) => {
      const patch: Record<string, unknown> = {};
      if (st.name !== undefined) patch.name = st.name;
      if (st.email !== undefined) patch.email = st.email;
      if (st.phone !== undefined) patch.phone = st.phone;
      if (st.classId !== undefined) patch.class_id = st.classId || null;
      const { error } = await supabase
        .from("students")
        .update(patch as never)
        .eq("id", id);
      if (error) throw error;
      setState((s) => ({
        ...s,
        students: s.students.map((x) => (x.id === id ? { ...x, ...st } : x)),
      }));
    },
    deleteStudent: async (id) => {
      const { error } = await supabase.from("students").delete().eq("id", id);
      if (error) throw error;
      setState((s) => ({
        ...s,
        students: s.students.filter((x) => x.id !== id),
        attendance: s.attendance.filter((a) => a.studentId !== id),
        grades: s.grades.filter((g) => g.studentId !== id),
      }));
    },
    addAttendance: async (a) => {
      const uid = requireUser();
      const { data, error } = await supabase
        .from("attendance")
        .insert({
          user_id: uid,
          student_id: a.studentId,
          date: a.date,
          present: a.status === "present",
        })
        .select()
        .single();
      if (error) throw error;
      setState((s) => ({ ...s, attendance: [...s.attendance, mapAttendance(data)] }));
    },
    addGrade: async (g) => {
      const uid = requireUser();
      const { data, error } = await supabase
        .from("grades")
        .insert({
          user_id: uid,
          student_id: g.studentId,
          title: g.title,
          value: g.value,
          date: g.date,
        })
        .select()
        .single();
      if (error) throw error;
      setState((s) => ({ ...s, grades: [...s.grades, mapGrade(data)] }));
    },
    addLesson: async (l) => {
      const uid = requireUser();
      const { data, error } = await supabase
        .from("lessons")
        .insert({
          user_id: uid,
          date: l.date,
          start_time: l.startTime,
          end_time: l.endTime,
          hourly_rate: l.hourlyRate,
          include_transport: l.includeTransport,
          transport_fee: l.transportFee,
          status: l.status,
        })
        .select()
        .single();
      if (error) throw error;
      setState((s) => ({ ...s, lessons: [...s.lessons, mapLesson(data)] }));
    },
    updateLesson: async (id, l) => {
      const patch: Record<string, unknown> = {};
      if (l.date !== undefined) patch.date = l.date;
      if (l.startTime !== undefined) patch.start_time = l.startTime;
      if (l.endTime !== undefined) patch.end_time = l.endTime;
      if (l.hourlyRate !== undefined) patch.hourly_rate = l.hourlyRate;
      if (l.includeTransport !== undefined) patch.include_transport = l.includeTransport;
      if (l.transportFee !== undefined) patch.transport_fee = l.transportFee;
      if (l.status !== undefined) patch.status = l.status;
      const { error } = await supabase
        .from("lessons")
        .update(patch as never)
        .eq("id", id);
      if (error) throw error;
      setState((s) => ({
        ...s,
        lessons: s.lessons.map((x) => (x.id === id ? { ...x, ...l } : x)),
      }));
    },
    deleteLesson: async (id) => {
      const { error } = await supabase.from("lessons").delete().eq("id", id);
      if (error) throw error;
      setState((s) => ({ ...s, lessons: s.lessons.filter((x) => x.id !== id) }));
    },
    updateSettings: async (st) => {
      const uid = requireUser();
      const next = { ...state.settings, ...st };
      const { error } = await supabase.from("user_settings").upsert({
        user_id: uid,
        hourly_rate: next.hourlyRate,
        transport_fee: next.transportFee,
      });
      if (error) throw error;
      setState((s) => ({ ...s, settings: next }));
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

async function migrateLegacy(legacy: AppState, uid: string) {
  // map old ids -> new ids so FKs stay consistent
  const classIdMap = new Map<string, string>();
  const studentIdMap = new Map<string, string>();

  if (legacy.classes?.length) {
    const rows = legacy.classes.map((c) => ({
      user_id: uid,
      name: c.name,
      subject: c.subject,
      schedule: c.schedule,
      room: c.room,
      color: c.color,
    }));
    const { data } = await supabase.from("classes").insert(rows).select();
    (data ?? []).forEach((row, i) => classIdMap.set(legacy.classes[i].id, row.id));
  }
  if (legacy.students?.length) {
    const rows = legacy.students.map((s) => ({
      user_id: uid,
      name: s.name,
      email: s.email,
      phone: s.phone,
      class_id: classIdMap.get(s.classId) ?? null,
    }));
    const { data } = await supabase.from("students").insert(rows).select();
    (data ?? []).forEach((row, i) => studentIdMap.set(legacy.students[i].id, row.id));
  }
  if (legacy.lessons?.length) {
    await supabase.from("lessons").insert(
      legacy.lessons.map((l) => ({
        user_id: uid,
        date: l.date,
        start_time: l.startTime,
        end_time: l.endTime,
        hourly_rate: l.hourlyRate,
        include_transport: l.includeTransport,
        transport_fee: l.transportFee,
        status: l.status,
      })),
    );
  }
  if (legacy.grades?.length) {
    const rows = legacy.grades
      .map((g) => {
        const sid = studentIdMap.get(g.studentId);
        if (!sid) return null;
        return {
          user_id: uid,
          student_id: sid,
          title: g.title,
          value: g.value,
          date: g.date,
        };
      })
      .filter(Boolean);
    if (rows.length) await supabase.from("grades").insert(rows as never);
  }
  if (legacy.attendance?.length) {
    const rows = legacy.attendance
      .map((a) => {
        const sid = studentIdMap.get(a.studentId);
        if (!sid) return null;
        return {
          user_id: uid,
          student_id: sid,
          date: a.date,
          present: a.status === "present",
        };
      })
      .filter(Boolean);
    if (rows.length) await supabase.from("attendance").insert(rows as never);
  }
  if (legacy.settings) {
    await supabase.from("user_settings").upsert({
      user_id: uid,
      hourly_rate: legacy.settings.hourlyRate,
      transport_fee: legacy.settings.transportFee,
    });
  }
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
