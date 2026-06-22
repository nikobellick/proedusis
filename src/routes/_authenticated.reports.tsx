import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { FileDown, Printer, Search } from "lucide-react";
import { useStore } from "../lib/store";
import { GlassCard, PageHeader, Button, Badge, inputCls } from "../components/ui-bits";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [{ title: "Relatórios · EduMaster Pro" }] }),
  component: ReportsPage,
});

type Row = {
  id: string;
  name: string;
  className: string;
  classCompleted: boolean;
  finalGrade: number | null;
  status: "Aprovado" | "Recuperação" | "Sem nota";
};

function classifyGrade(v: number | null): Row["status"] {
  if (v === null) return "Sem nota";
  if (v >= 60) return "Aprovado";
  return "Recuperação";
}

function ReportsPage() {
  const { state } = useStore();
  const [q, setQ] = useState("");
  const [classFilter, setClassFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | Row["status"]>("all");

  const rows = useMemo<Row[]>(() => {
    return state.students.map((s) => {
      const cls = state.classes.find((c) => c.id === s.classId);
      const grades = state.grades.filter((g) => g.studentId === s.id);
      const finalGrade = grades.length ? grades.reduce((a, g) => a + g.value, 0) / grades.length : null;
      return {
        id: s.id,
        name: s.name,
        className: cls?.name ?? "—",
        classCompleted: !!cls?.completed,
        finalGrade,
        status: classifyGrade(finalGrade),
      };
    });
  }, [state]);

  const filtered = rows.filter((r) => {
    if (q && !r.name.toLowerCase().includes(q.toLowerCase())) return false;
    if (classFilter && r.className !== classFilter) return false;
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    return true;
  });

  const totals = {
    total: filtered.length,
    aprovado: filtered.filter((r) => r.status === "Aprovado").length,
    recuperacao: filtered.filter((r) => r.status === "Recuperação").length,
    sem: filtered.filter((r) => r.status === "Sem nota").length,
  };

  function exportCSV() {
    const header = ["Nome do Aluno", "Turma", "Turma Concluída", "Nota Final", "Status"];
    const lines = filtered.map((r) => [
      r.name,
      r.className,
      r.classCompleted ? "Sim" : "Não",
      r.finalGrade !== null ? r.finalGrade.toFixed(1) : "—",
      r.status,
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","));
    const csv = [header.join(","), ...lines].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `relatorio-notas-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageHeader
        title="Relatórios"
        subtitle="Notas finais, status de aprovação e conclusão de turma"
        action={
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => window.print()}><Printer className="h-4 w-4" />Imprimir</Button>
            <Button onClick={exportCSV}><FileDown className="h-4 w-4" />Exportar CSV</Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <GlassCard><div className="text-[11px] uppercase tracking-widest text-muted-foreground">Alunos</div><div className="text-2xl font-bold mt-1">{totals.total}</div></GlassCard>
        <GlassCard><div className="text-[11px] uppercase tracking-widest text-success">Aprovados</div><div className="text-2xl font-bold mt-1 text-success">{totals.aprovado}</div></GlassCard>
        <GlassCard><div className="text-[11px] uppercase tracking-widest text-destructive">Recuperação</div><div className="text-2xl font-bold mt-1 text-destructive">{totals.recuperacao}</div></GlassCard>
        <GlassCard><div className="text-[11px] uppercase tracking-widest text-muted-foreground">Sem nota</div><div className="text-2xl font-bold mt-1">{totals.sem}</div></GlassCard>
      </div>

      <GlassCard className="mb-5 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar aluno..." className={`${inputCls} pl-10`} />
        </div>
        <select className={inputCls} value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
          <option value="">Todas as turmas</option>
          {state.classes.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
        </select>
        <select className={inputCls} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}>
          <option value="all">Todos os status</option>
          <option value="Aprovado">Aprovado</option>
          <option value="Recuperação">Recuperação</option>
          <option value="Sem nota">Sem nota</option>
        </select>
      </GlassCard>

      <GlassCard className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="text-xs uppercase tracking-wider text-muted-foreground">
            <tr className="border-b border-white/10">
              <th className="text-left p-4">Nome do Aluno</th>
              <th className="text-left p-4">Turma</th>
              <th className="text-left p-4">Turma Concluída</th>
              <th className="text-left p-4">Nota Final</th>
              <th className="text-left p-4">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={5} className="text-center text-muted-foreground py-8">Nenhum aluno encontrado.</td></tr>
            )}
            {filtered.map((r) => (
              <tr key={r.id} className="border-b border-white/5 hover:bg-white/[0.03]">
                <td className="p-4 font-medium">{r.name}</td>
                <td className="p-4">{r.className}</td>
                <td className="p-4">
                  <Badge color={r.classCompleted ? "success" : "muted"}>
                    {r.classCompleted ? "Concluída" : "Em andamento"}
                  </Badge>
                </td>
                <td className={`p-4 font-bold ${r.finalGrade === null ? "text-muted-foreground" : r.finalGrade >= 60 ? "text-success" : "text-destructive"}`}>
                  {r.finalGrade !== null ? `${r.finalGrade.toFixed(1)} / 100` : "—"}
                </td>
                <td className="p-4">
                  <Badge color={r.status === "Aprovado" ? "success" : r.status === "Recuperação" ? "destructive" : "muted"}>
                    {r.status}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </GlassCard>

      <p className="text-xs text-muted-foreground mt-4">
        Critério: notas de 1 a 50 indicam <span className="text-destructive font-semibold">Recuperação</span>; notas a partir de 60 indicam <span className="text-success font-semibold">Aprovação</span>. A nota final corresponde à média das avaliações lançadas.
      </p>
    </div>
  );
}
