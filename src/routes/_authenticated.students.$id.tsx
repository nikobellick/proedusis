import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, Mail, Phone, CheckCircle2, XCircle, AlertCircle, Plus } from "lucide-react";
import { useStore } from "../lib/store";
import { GlassCard, Button, CircularProgress, Badge, Modal, Field, inputCls } from "../components/ui-bits";

export const Route = createFileRoute("/_authenticated/students/$id")({
  head: () => ({ meta: [{ title: "Perfil do Aluno · EduMaster Pro" }] }),
  component: StudentProfile,
});

function StudentProfile() {
  const { id } = useParams({ from: "/_authenticated/students/$id" });
  const { state, addAttendance, addGrade } = useStore();
  const student = state.students.find((s) => s.id === id);
  const [tab, setTab] = useState<"attendance" | "grades">("attendance");
  const [addingAttendance, setAddingAttendance] = useState(false);
  const [addingGrade, setAddingGrade] = useState(false);

  const cls = state.classes.find((c) => c.id === student?.classId);
  const color = cls?.color ?? "#6C5CE7";

  const att = useMemo(() => state.attendance.filter((a) => a.studentId === id), [state.attendance, id]);
  const grades = useMemo(() => state.grades.filter((g) => g.studentId === id), [state.grades, id]);
  const presentCount = att.filter((a) => a.status === "present" || a.status === "justified").length;
  const attPct = att.length ? (presentCount / att.length) * 100 : 0;
  const avg = grades.length ? grades.reduce((a, g) => a + g.value, 0) / grades.length : 0;

  if (!student) return <div className="p-8">Aluno não encontrado. <Link to="/students" className="text-primary">Voltar</Link></div>;

  const initials = student.name.split(" ").slice(0, 2).map((n) => n[0]).join("").toUpperCase();

  return (
    <div className="animate-float-in">
      <Link to="/students" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4"><ArrowLeft className="h-4 w-4" />Voltar para alunos</Link>

      <GlassCard className="overflow-hidden p-0 mb-5">
        <div className="h-32 relative" style={{ background: `linear-gradient(135deg, ${color}, oklch(0.3 0.18 285))` }}>
          <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(at 80% 0%, rgba(255,255,255,0.4) 0px, transparent 50%)" }} />
        </div>
        <div className="px-6 pb-6 -mt-12 flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="h-24 w-24 rounded-3xl grid place-items-center text-white font-bold text-3xl border-4 border-background shrink-0" style={{ background: `linear-gradient(135deg, ${color}, oklch(0.4 0.15 285))`, boxShadow: `0 12px 32px -8px ${color}` }}>{initials}</div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold truncate">{student.name}</h1>
            <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-muted-foreground">
              {cls && <Badge color="primary">{cls.name}</Badge>}
              <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" />{student.email || "—"}</span>
              <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" />{student.phone || "—"}</span>
            </div>
          </div>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
        <GlassCard className="flex items-center justify-around gap-4">
          <CircularProgress value={attPct} label={`${attPct.toFixed(0)}%`} sublabel="Frequência" color="oklch(0.7 0.15 165)" />
          <div className="text-sm text-muted-foreground space-y-1">
            <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-success" />Presente: {att.filter((a) => a.status === "present").length}</div>
            <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-destructive" />Ausente: {att.filter((a) => a.status === "absent").length}</div>
            <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-warning" />Justificada: {att.filter((a) => a.status === "justified").length}</div>
          </div>
        </GlassCard>
        <GlassCard className="flex items-center justify-around gap-4">
          <CircularProgress value={avg} max={100} label={avg.toFixed(1)} sublabel="Média Geral" color="oklch(0.82 0.14 80)" />
          <div className="text-sm text-muted-foreground">
            <div>Total avaliações: <span className="text-foreground font-semibold">{grades.length}</span></div>
            <div>Maior nota: <span className="text-foreground font-semibold">{grades.length ? Math.max(...grades.map((g) => g.value)).toFixed(1) : "—"}</span></div>
            <div>Menor nota: <span className="text-foreground font-semibold">{grades.length ? Math.min(...grades.map((g) => g.value)).toFixed(1) : "—"}</span></div>
          </div>
        </GlassCard>
      </div>

      <div className="flex gap-2 mb-4">
        <button onClick={() => setTab("attendance")} className={`px-4 py-2 rounded-xl text-sm font-medium transition ${tab === "attendance" ? "bg-primary/20 text-primary glow-primary" : "bg-white/5 text-muted-foreground"}`}>Presença</button>
        <button onClick={() => setTab("grades")} className={`px-4 py-2 rounded-xl text-sm font-medium transition ${tab === "grades" ? "bg-warning/20 text-warning glow-warning" : "bg-white/5 text-muted-foreground"}`}>Notas</button>
        <div className="flex-1" />
        {tab === "attendance" ? (
          <Button variant="success" onClick={() => setAddingAttendance(true)}><Plus className="h-4 w-4" />Registrar</Button>
        ) : (
          <Button variant="warning" onClick={() => setAddingGrade(true)}><Plus className="h-4 w-4" />Lançar Nota</Button>
        )}
      </div>

      <GlassCard>
        {tab === "attendance" ? (
          att.length === 0 ? <div className="text-sm text-muted-foreground text-center py-8">Nenhum registro ainda.</div> : (
            <div className="space-y-2">
              {[...att].reverse().map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-xl bg-white/[0.03] border border-white/5 px-4 py-3">
                  <div className="flex items-center gap-3">
                    {a.status === "present" ? <CheckCircle2 className="h-5 w-5 text-success" /> : a.status === "absent" ? <XCircle className="h-5 w-5 text-destructive" /> : <AlertCircle className="h-5 w-5 text-warning" />}
                    <span className="text-sm font-medium">{new Date(a.date).toLocaleDateString("pt-BR")}</span>
                  </div>
                  <Badge color={a.status === "present" ? "success" : a.status === "absent" ? "destructive" : "warning"}>
                    {a.status === "present" ? "Presente" : a.status === "absent" ? "Ausente" : "Justificada"}
                  </Badge>
                </div>
              ))}
            </div>
          )
        ) : (
          grades.length === 0 ? <div className="text-sm text-muted-foreground text-center py-8">Nenhuma nota ainda.</div> : (
            <div className="space-y-2">
              {[...grades].reverse().map((g) => (
                <div key={g.id} className="flex items-center justify-between rounded-xl bg-white/[0.03] border border-white/5 px-4 py-3">
                  <div>
                    <div className="text-sm font-medium">{g.title}</div>
                    <div className="text-xs text-muted-foreground">{new Date(g.date).toLocaleDateString("pt-BR")}</div>
                  </div>
                  <div className={`text-xl font-bold ${g.value >= 60 ? "text-success" : "text-destructive"}`}>{g.value.toFixed(1)}</div>
                </div>
              ))}
            </div>
          )
        )}
      </GlassCard>

      <Modal open={addingAttendance} onClose={() => setAddingAttendance(false)} title="Registrar Presença">
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Data: {new Date().toLocaleDateString("pt-BR")}</p>
          <div className="grid grid-cols-3 gap-2">
            <Button variant="success" onClick={() => { addAttendance({ studentId: id, date: new Date().toISOString(), status: "present" }); setAddingAttendance(false); }}>Presente</Button>
            <Button variant="destructive" onClick={() => { addAttendance({ studentId: id, date: new Date().toISOString(), status: "absent" }); setAddingAttendance(false); }}>Ausente</Button>
            <Button variant="warning" onClick={() => { addAttendance({ studentId: id, date: new Date().toISOString(), status: "justified" }); setAddingAttendance(false); }}>Justificada</Button>
          </div>
        </div>
      </Modal>

      {addingGrade && <AddGrade onClose={() => setAddingGrade(false)} onSave={(t, v) => { addGrade({ studentId: id, title: t, value: v, date: new Date().toISOString() }); setAddingGrade(false); }} />}
    </div>
  );
}

function AddGrade({ onClose, onSave }: { onClose: () => void; onSave: (t: string, v: number) => void }) {
  const [title, setTitle] = useState("");
  const [value, setValue] = useState(70);
  const status = value >= 60 ? "Aprovado" : "Recuperação";
  const statusColor = value >= 60 ? "text-success" : "text-destructive";
  return (
    <Modal open onClose={onClose} title="Lançar Nota">
      <form onSubmit={(e) => { e.preventDefault(); onSave(title || "Avaliação", value); }} className="space-y-4">
        <Field label="Título"><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label={`Nota: ${value.toFixed(0)} / 100`}>
          <input type="range" min={1} max={100} step={1} value={value} onChange={(e) => setValue(+e.target.value)} className="w-full accent-warning" />
        </Field>
        <div className={`text-sm font-semibold ${statusColor}`}>Status: {status}</div>
        <div className="flex justify-end gap-2"><Button variant="ghost" type="button" onClick={onClose}>Cancelar</Button><Button variant="warning" type="submit">Salvar</Button></div>
      </form>
    </Modal>
  );
}
