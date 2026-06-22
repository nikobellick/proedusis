import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Search, LayoutGrid, Table as TableIcon, Mail, Phone, CheckCircle2, Award, Pencil, Trash2 } from "lucide-react";
import { useStore } from "../lib/store";
import type { Student } from "../lib/types";
import { GlassCard, PageHeader, Button, Modal, Field, inputCls, Badge, Stagger } from "../components/ui-bits";

export const Route = createFileRoute("/_authenticated/students")({
  head: () => ({ meta: [{ title: "Alunos · EduMaster Pro" }] }),
  component: StudentsPage,
});

function avatarGradient(color: string) {
  return `linear-gradient(135deg, ${color}, oklch(0.4 0.15 285))`;
}

function StudentsPage() {
  const { state, addStudent, updateStudent, deleteStudent, addAttendance, addGrade } = useStore();
  const [view, setView] = useState<"cards" | "table">("cards");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Student | null>(null);
  const [creating, setCreating] = useState(false);
  const [quickAttendance, setQuickAttendance] = useState<Student | null>(null);
  const [quickGrade, setQuickGrade] = useState<Student | null>(null);

  const filtered = state.students.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()));

  const stats = useMemo(() => {
    const m: Record<string, { att: number; avg: number }> = {};
    for (const s of state.students) {
      const recs = state.attendance.filter((a) => a.studentId === s.id);
      const present = recs.filter((a) => a.status === "present" || a.status === "justified").length;
      const att = recs.length ? (present / recs.length) * 100 : 0;
      const grades = state.grades.filter((g) => g.studentId === s.id);
      const avg = grades.length ? grades.reduce((a, g) => a + g.value, 0) / grades.length : 0;
      m[s.id] = { att, avg };
    }
    return m;
  }, [state]);

  const classOf = (id: string) => state.classes.find((c) => c.id === id);

  return (
    <div>
      <PageHeader
        title="Alunos"
        subtitle={`${state.students.length} aluno(s) cadastrados`}
        action={<Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" />Novo Aluno</Button>}
      />

      <GlassCard className="mb-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar aluno..." className={`${inputCls} pl-10`} />
        </div>
        <div className="flex gap-2 shrink-0">
          <button onClick={() => setView("cards")} className={`p-2.5 rounded-xl border transition ${view === "cards" ? "bg-primary/20 border-primary/40 text-primary" : "bg-white/5 border-white/10 text-muted-foreground"}`}><LayoutGrid className="h-4 w-4" /></button>
          <button onClick={() => setView("table")} className={`p-2.5 rounded-xl border transition ${view === "table" ? "bg-primary/20 border-primary/40 text-primary" : "bg-white/5 border-white/10 text-muted-foreground"}`}><TableIcon className="h-4 w-4" /></button>
        </div>
      </GlassCard>

      {view === "cards" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          <Stagger>
            {filtered.map((s) => {
              const c = classOf(s.classId);
              const color = c?.color ?? "#6C5CE7";
              const st = stats[s.id];
              const initials = s.name.split(" ").slice(0, 2).map((n) => n[0]).join("").toUpperCase();
              return (
                <GlassCard key={s.id} className="group hover:-translate-y-0.5">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="h-14 w-14 rounded-2xl grid place-items-center text-white font-bold text-lg shrink-0" style={{ background: avatarGradient(color), boxShadow: `0 8px 24px -8px ${color}` }}>{initials}</div>
                    <div className="min-w-0 flex-1">
                      <Link to="/students/$id" params={{ id: s.id }} className="block font-semibold truncate hover:text-primary transition">{s.name}</Link>
                      {c && <Badge color="muted">{c.name}</Badge>}
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs text-muted-foreground mb-4">
                    <div className="flex items-center gap-2"><Mail className="h-3 w-3" />{s.email || "—"}</div>
                    <div className="flex items-center gap-2"><Phone className="h-3 w-3" />{s.phone || "—"}</div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className="rounded-xl bg-white/[0.04] border border-white/5 p-3">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Presença</div>
                      <div className="text-lg font-bold text-success">{st.att.toFixed(0)}%</div>
                    </div>
                    <div className="rounded-xl bg-white/[0.04] border border-white/5 p-3">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Média</div>
                      <div className="text-lg font-bold text-warning">{st.avg.toFixed(1)}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <Button variant="success" onClick={() => setQuickAttendance(s)}><CheckCircle2 className="h-3.5 w-3.5" />Presença</Button>
                    <Button variant="warning" onClick={() => setQuickGrade(s)}><Award className="h-3.5 w-3.5" />Nota</Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="ghost" onClick={() => setEditing(s)}><Pencil className="h-3.5 w-3.5" />Editar</Button>
                    <Button variant="outline" onClick={() => { if (confirm(`Excluir ${s.name}?`)) deleteStudent(s.id); }}><Trash2 className="h-3.5 w-3.5" />Excluir</Button>
                  </div>
                </GlassCard>
              );
            })}
          </Stagger>
        </div>
      ) : (
        <GlassCard className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-wider text-muted-foreground">
              <tr className="border-b border-white/10">
                <th className="text-left p-4">Nome</th>
                <th className="text-left p-4">Turma</th>
                <th className="text-left p-4">Contato</th>
                <th className="text-left p-4">Presença</th>
                <th className="text-left p-4">Média</th>
                <th className="text-right p-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const c = classOf(s.classId);
                const st = stats[s.id];
                return (
                  <tr key={s.id} className="border-b border-white/5 hover:bg-white/[0.03]">
                    <td className="p-4 font-medium"><Link to="/students/$id" params={{ id: s.id }} className="hover:text-primary">{s.name}</Link></td>
                    <td className="p-4">{c?.name ?? "—"}</td>
                    <td className="p-4 text-muted-foreground">{s.email}</td>
                    <td className="p-4 text-success font-medium">{st.att.toFixed(0)}%</td>
                    <td className="p-4 text-warning font-medium">{st.avg.toFixed(1)}</td>
                    <td className="p-4">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setEditing(s)} className="p-1.5 rounded-lg hover:bg-white/10"><Pencil className="h-3.5 w-3.5" /></button>
                        <button onClick={() => deleteStudent(s.id)} className="p-1.5 rounded-lg hover:bg-destructive/20 text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </GlassCard>
      )}

      {(creating || editing) && (
        <StudentForm
          student={editing}
          onClose={() => { setCreating(false); setEditing(null); }}
          onSave={(data) => {
            if (editing) updateStudent(editing.id, data);
            else addStudent(data);
            setCreating(false); setEditing(null);
          }}
        />
      )}

      <Modal open={!!quickAttendance} onClose={() => setQuickAttendance(null)} title={`Registrar Presença · ${quickAttendance?.name ?? ""}`}>
        {quickAttendance && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Data: {new Date().toLocaleDateString("pt-BR")}</p>
            <div className="grid grid-cols-3 gap-2">
              <Button variant="success" onClick={() => { addAttendance({ studentId: quickAttendance.id, date: new Date().toISOString(), status: "present" }); setQuickAttendance(null); }}>Presente</Button>
              <Button variant="destructive" onClick={() => { addAttendance({ studentId: quickAttendance.id, date: new Date().toISOString(), status: "absent" }); setQuickAttendance(null); }}>Ausente</Button>
              <Button variant="warning" onClick={() => { addAttendance({ studentId: quickAttendance.id, date: new Date().toISOString(), status: "justified" }); setQuickAttendance(null); }}>Justificada</Button>
            </div>
          </div>
        )}
      </Modal>

      {quickGrade && <QuickGradeModal student={quickGrade} onClose={() => setQuickGrade(null)} onSave={(t, v) => { addGrade({ studentId: quickGrade.id, title: t, value: v, date: new Date().toISOString() }); setQuickGrade(null); }} />}
    </div>
  );
}

function QuickGradeModal({ student, onClose, onSave }: { student: Student; onClose: () => void; onSave: (t: string, v: number) => void }) {
  const [title, setTitle] = useState("");
  const [value, setValue] = useState(70);
  const status = value >= 60 ? "Aprovado" : "Recuperação";
  const statusColor = value >= 60 ? "text-success" : "text-destructive";
  return (
    <Modal open onClose={onClose} title={`Lançar Nota · ${student.name}`}>
      <form onSubmit={(e) => { e.preventDefault(); onSave(title || "Avaliação", value); }} className="space-y-4">
        <Field label="Título"><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Prova bimestral" /></Field>
        <Field label={`Nota: ${value.toFixed(0)} / 100`}>
          <input type="range" min={1} max={100} step={1} value={value} onChange={(e) => setValue(+e.target.value)} className="w-full accent-primary" />
        </Field>
        <div className={`text-sm font-semibold ${statusColor}`}>Status: {status} {value >= 60 ? "(≥ 60)" : "(< 60)"}</div>
        <div className="flex justify-end gap-2"><Button variant="ghost" type="button" onClick={onClose}>Cancelar</Button><Button variant="warning" type="submit">Salvar Nota</Button></div>
      </form>
    </Modal>
  );
}

function StudentForm({ student, onClose, onSave }: { student: Student | null; onClose: () => void; onSave: (s: Omit<Student, "id">) => void }) {
  const { state } = useStore();
  const [name, setName] = useState(student?.name ?? "");
  const [email, setEmail] = useState(student?.email ?? "");
  const [phone, setPhone] = useState(student?.phone ?? "");
  const [classId, setClassId] = useState(student?.classId ?? state.classes[0]?.id ?? "");
  return (
    <Modal open onClose={onClose} title={student ? "Editar Aluno" : "Novo Aluno"}>
      <form onSubmit={(e) => { e.preventDefault(); if (!name) return; onSave({ name, email, phone, classId }); }} className="space-y-4">
        <Field label="Nome"><input required className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="E-mail"><input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Telefone"><input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        </div>
        <Field label="Turma">
          <select className={inputCls} value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">— Selecione —</option>
            {state.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <div className="flex justify-end gap-2"><Button variant="ghost" type="button" onClick={onClose}>Cancelar</Button><Button type="submit">Salvar</Button></div>
      </form>
    </Modal>
  );
}
