import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { CheckCircle2, Trash2, Wallet, AlertCircle, Plus } from "lucide-react";
import { useStore, durationHours, lessonValue } from "../lib/store";
import { GlassCard, PageHeader, Button, Field, inputCls, Badge, CountUp } from "../components/ui-bits";

export const Route = createFileRoute("/_authenticated/financial")({
  head: () => ({ meta: [{ title: "Financeiro · EduMaster Pro" }] }),
  component: FinancialPage,
});

function FinancialPage() {
  const { state, addLesson, updateLesson, deleteLesson } = useStore();
  const { settings } = state;

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [startTime, setStart] = useState("19:00");
  const [endTime, setEnd] = useState("21:00");
  const [hourlyRate, setRate] = useState(settings.hourlyRate);
  const [includeTransport, setIncTr] = useState(false);

  const duration = durationHours(startTime, endTime);
  const preview = duration * hourlyRate + (includeTransport ? settings.transportFee : 0);

  const totals = useMemo(() => {
    const paid = state.lessons.filter((l) => l.status === "paid").reduce((a, l) => a + lessonValue(l), 0);
    const pending = state.lessons.filter((l) => l.status === "pending").reduce((a, l) => a + lessonValue(l), 0);
    return { paid, pending };
  }, [state.lessons]);

  const sorted = [...state.lessons].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div>
      <PageHeader title="Controle Financeiro" subtitle="Acompanhe receitas, lance aulas e gerencie pagamentos" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
        <GlassCard className="relative overflow-hidden border-info/30 animate-float-in">
          <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-info/30 blur-3xl" />
          <div className="relative flex items-center gap-4">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-info to-[oklch(0.6_0.13_220)] glow-info"><Wallet className="h-6 w-6 text-white" /></div>
            <div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">Total Recebido</div>
              <div className="text-3xl font-bold text-info">R$ <CountUp value={totals.paid} decimals={2} /></div>
            </div>
          </div>
        </GlassCard>
        <GlassCard className="relative overflow-hidden border-destructive/30 animate-float-in" style={{ animationDelay: "80ms" }}>
          <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-destructive/30 blur-3xl" />
          <div className="relative flex items-center gap-4">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-destructive to-[oklch(0.5_0.22_20)] glow-destructive"><AlertCircle className="h-6 w-6 text-white" /></div>
            <div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">Total Pendente</div>
              <div className="text-3xl font-bold text-destructive">R$ <CountUp value={totals.pending} decimals={2} /></div>
            </div>
          </div>
        </GlassCard>
      </div>

      <GlassCard className="mb-5 animate-float-in" style={{ animationDelay: "120ms" }}>
        <div className="flex items-center gap-2 mb-4">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary/20 text-primary"><Plus className="h-4 w-4" /></div>
          <h2 className="text-lg font-semibold">Registro Rápido de Aula</h2>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addLesson({ date, startTime, endTime, hourlyRate, includeTransport, transportFee: settings.transportFee, status: "pending" });
          }}
          className="grid grid-cols-2 md:grid-cols-5 gap-3"
        >
          <Field label="Dia"><input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Hora Início"><input type="time" className={inputCls} value={startTime} onChange={(e) => setStart(e.target.value)} /></Field>
          <Field label="Hora Término"><input type="time" className={inputCls} value={endTime} onChange={(e) => setEnd(e.target.value)} /></Field>
          <Field label="Valor/Hora"><input type="number" min={0} step={0.01} className={inputCls} value={hourlyRate} onChange={(e) => setRate(+e.target.value)} /></Field>
          <div className="flex items-end"><Button type="submit" className="w-full">Salvar Aula</Button></div>

          <label className="col-span-2 md:col-span-3 flex items-center gap-2.5 cursor-pointer rounded-xl bg-white/[0.04] border border-white/10 px-3.5 py-2.5 hover:bg-white/[0.07] transition">
            <input type="checkbox" checked={includeTransport} onChange={(e) => setIncTr(e.target.checked)} className="h-4 w-4 accent-primary" />
            <span className="text-sm">Incluir Auxílio Transporte <span className="text-muted-foreground">(+ R$ {settings.transportFee.toFixed(2)})</span></span>
          </label>

          <div className="col-span-2 md:col-span-2 rounded-xl bg-gradient-to-br from-success/20 to-transparent border border-success/30 px-4 py-2.5 flex items-center justify-between glow-success">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-success/80">Valor Previsto</div>
              <div className="text-xl font-bold text-success">R$ {preview.toFixed(2)}</div>
            </div>
            <div className="text-xs text-muted-foreground text-right">{duration.toFixed(2)}h<br />× R$ {hourlyRate.toFixed(2)}</div>
          </div>
        </form>
      </GlassCard>

      <GlassCard className="overflow-x-auto p-0 animate-float-in" style={{ animationDelay: "200ms" }}>
        <table className="w-full text-sm min-w-[640px]">
          <thead className="text-xs uppercase tracking-wider text-muted-foreground">
            <tr className="border-b border-white/10">
              <th className="text-left p-4">Data</th>
              <th className="text-left p-4">Horário</th>
              <th className="text-left p-4">Valor</th>
              <th className="text-left p-4">Status</th>
              <th className="text-right p-4">Ações</th>
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && (
              <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">Nenhuma aula registrada.</td></tr>
            )}
            {sorted.map((l) => (
              <tr key={l.id} className="border-b border-white/5 hover:bg-white/[0.03] transition">
                <td className="p-4 font-medium">{new Date(l.date + "T12:00:00").toLocaleDateString("pt-BR")}</td>
                <td className="p-4 text-muted-foreground">{l.startTime} às {l.endTime} <span className="text-xs">({durationHours(l.startTime, l.endTime).toFixed(1)}h)</span></td>
                <td className="p-4 font-semibold">R$ {lessonValue(l).toFixed(2)} {l.includeTransport && <span className="text-[10px] text-info ml-1">+transp</span>}</td>
                <td className="p-4"><Badge color={l.status === "paid" ? "success" : "warning"}>{l.status === "paid" ? "Pago" : "Pendente"}</Badge></td>
                <td className="p-4">
                  <div className="flex justify-end gap-2">
                    {l.status === "pending" && (
                      <Button variant="success" className="!py-1.5 !px-3 !text-xs" onClick={() => updateLesson(l.id, { status: "paid" })}>
                        <CheckCircle2 className="h-3.5 w-3.5" />Receber Pago
                      </Button>
                    )}
                    <button onClick={() => { if (confirm("Excluir aula?")) deleteLesson(l.id); }} className="p-2 rounded-lg hover:bg-destructive/20 text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </GlassCard>
    </div>
  );
}
