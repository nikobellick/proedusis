import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Clock, MapPin, BookOpen, Users, Pencil, Trash2, CheckCircle2, RotateCcw } from "lucide-react";
import { useStore } from "../lib/store";
import { CLASS_COLORS, type SchoolClass } from "../lib/types";
import { GlassCard, PageHeader, Button, Modal, Field, inputCls, Stagger, Badge } from "../components/ui-bits";

export const Route = createFileRoute("/_authenticated/classes")({
  head: () => ({ meta: [{ title: "Turmas · EduMaster Pro" }] }),
  component: ClassesPage,
});

function ClassesPage() {
  const { state, addClass, updateClass, deleteClass } = useStore();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<SchoolClass | null>(null);

  const activeClasses = state.classes.filter((c) => !c.completed);
  const completedClasses = state.classes.filter((c) => c.completed);

  return (
    <div>
      <PageHeader title="Turmas" subtitle={`${activeClasses.length} ativa(s) · ${completedClasses.length} concluída(s)`} action={<Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" />Nova Turma</Button>} />

      <div className="space-y-6">
        {activeClasses.length > 0 && (
          <div>
            <h2 className="text-sm font-medium uppercase tracking-wider text-muted-foreground mb-3">Turmas Ativas</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Stagger>
                {activeClasses.map((c) => (
                  <ClassCard key={c.id} cls={c} studentCount={state.students.filter((s) => s.classId === c.id).length} onEdit={() => setEditing(c)} onDelete={() => { if (confirm(`Excluir ${c.name}?`)) deleteClass(c.id); }} onToggleComplete={() => updateClass(c.id, { completed: true })} />
                ))}
              </Stagger>
            </div>
          </div>
        )}
        {completedClasses.length > 0 && (
          <div>
            <h2 className="text-sm font-medium uppercase tracking-wider text-muted-foreground mb-3">Turmas Concluídas</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Stagger>
                {completedClasses.map((c) => (
                  <ClassCard key={c.id} cls={c} studentCount={state.students.filter((s) => s.classId === c.id).length} onEdit={() => setEditing(c)} onDelete={() => { if (confirm(`Excluir ${c.name}?`)) deleteClass(c.id); }} onToggleComplete={() => updateClass(c.id, { completed: false })} completed />
                ))}
              </Stagger>
            </div>
          </div>
        )}
      </div>

      {(creating || editing) && (
        <ClassForm
          cls={editing}
          onClose={() => { setCreating(false); setEditing(null); }}
          onSave={(data) => {
            if (editing) updateClass(editing.id, data);
            else addClass(data);
            setCreating(false); setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function ClassCard({ cls, studentCount, onEdit, onDelete, onToggleComplete, completed = false }: { cls: SchoolClass; studentCount: number; onEdit: () => void; onDelete: () => void; onToggleComplete: () => void; completed?: boolean }) {
  return (
    <GlassCard className={`relative overflow-hidden hover:-translate-y-0.5 group ${completed ? "opacity-70" : ""}`}>
      <div className="absolute inset-0 opacity-20 group-hover:opacity-30 transition pointer-events-none" style={{ background: `radial-gradient(at 100% 0%, ${cls.color} 0%, transparent 60%)` }} />
      <div className="relative">
        <div className="flex items-start justify-between mb-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl text-white shrink-0" style={{ background: `linear-gradient(135deg, ${cls.color}, oklch(0.35 0.15 285))`, boxShadow: `0 8px 24px -8px ${cls.color}` }}><BookOpen className="h-5 w-5" /></div>
          <div className="flex gap-1">
            <button title={completed ? "Reativar turma" : "Concluir turma"} onClick={onToggleComplete} className={`p-1.5 rounded-lg hover:bg-white/10 ${completed ? "text-success" : "text-muted-foreground hover:text-success"}`}>
              {completed ? <RotateCcw className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
            </button>
            <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-foreground"><Pencil className="h-3.5 w-3.5" /></button>
            <button onClick={onDelete} className="p-1.5 rounded-lg hover:bg-destructive/20 text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-semibold truncate">{cls.name}</h3>
          {completed && <Badge color="success">Concluída</Badge>}
        </div>
        <p className="text-xs uppercase tracking-wider text-muted-foreground mt-0.5">{cls.subject}</p>
        <div className="mt-4 space-y-1.5 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground"><Clock className="h-3.5 w-3.5" style={{ color: cls.color }} />{cls.schedule || "—"}</div>
          <div className="flex items-center gap-2 text-muted-foreground"><MapPin className="h-3.5 w-3.5" style={{ color: cls.color }} />{cls.room || "—"}</div>
          <div className="flex items-center gap-2 text-muted-foreground"><Users className="h-3.5 w-3.5" style={{ color: cls.color }} />{studentCount} aluno(s)</div>
        </div>
      </div>
    </GlassCard>
  );
}

function ClassForm({ cls, onClose, onSave }: { cls: SchoolClass | null; onClose: () => void; onSave: (c: Omit<SchoolClass, "id">) => void }) {
  const [name, setName] = useState(cls?.name ?? "");
  const [subject, setSubject] = useState(cls?.subject ?? "");
  const [schedule, setSchedule] = useState(cls?.schedule ?? "");
  const [room, setRoom] = useState(cls?.room ?? "");
  const [color, setColor] = useState(cls?.color ?? CLASS_COLORS[0]);

  return (
    <Modal open onClose={onClose} title={cls ? "Editar Turma" : "Nova Turma"}>
      <form onSubmit={(e) => { e.preventDefault(); if (!name) return; onSave({ name, subject, schedule, room, color }); }} className="space-y-4">
        <Field label="Nome da Turma"><input required className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Matemática 9º Ano" /></Field>
        <Field label="Disciplina"><input className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Ex: Matemática" /></Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Horário"><input className={inputCls} value={schedule} onChange={(e) => setSchedule(e.target.value)} placeholder="Seg/Qua 19:00" /></Field>
          <Field label="Sala"><input className={inputCls} value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Sala 1" /></Field>
        </div>
        <Field label="Cor de Identidade">
          <div className="flex flex-wrap gap-2">
            {CLASS_COLORS.map((c) => (
              <button key={c} type="button" onClick={() => setColor(c)} className={`h-9 w-9 rounded-full transition-all ${color === c ? "ring-2 ring-offset-2 ring-offset-background ring-white scale-110" : "hover:scale-105"}`} style={{ background: c, boxShadow: color === c ? `0 0 20px ${c}` : undefined }} />
            ))}
          </div>
        </Field>
        <div className="flex justify-end gap-2"><Button variant="ghost" type="button" onClick={onClose}>Cancelar</Button><Button type="submit">Salvar</Button></div>
      </form>
    </Modal>
  );
}
