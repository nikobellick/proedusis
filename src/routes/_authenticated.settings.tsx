import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Save } from "lucide-react";
import { useStore } from "../lib/store";
import { GlassCard, PageHeader, Button, Field, inputCls } from "../components/ui-bits";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Configurações · EduMaster Pro" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { state, updateSettings } = useStore();
  const [hourlyRate, setHr] = useState(state.settings.hourlyRate);
  const [transportFee, setTr] = useState(state.settings.transportFee);
  const [saved, setSaved] = useState(false);

  return (
    <div>
      <PageHeader title="Configurações" subtitle="Defina valores padrão para o cálculo de aulas" />
      <GlassCard className="max-w-xl animate-float-in">
        <form
          onSubmit={(e) => { e.preventDefault(); updateSettings({ hourlyRate, transportFee }); setSaved(true); setTimeout(() => setSaved(false), 2000); }}
          className="space-y-4"
        >
          <Field label="Valor / Hora padrão (R$)"><input type="number" min={0} step={0.01} className={inputCls} value={hourlyRate} onChange={(e) => setHr(+e.target.value)} /></Field>
          <Field label="Auxílio Transporte padrão (R$)"><input type="number" min={0} step={0.01} className={inputCls} value={transportFee} onChange={(e) => setTr(+e.target.value)} /></Field>
          <div className="flex items-center gap-3">
            <Button type="submit"><Save className="h-4 w-4" />Salvar</Button>
            {saved && <span className="text-sm text-success animate-float-in">Salvo com sucesso!</span>}
          </div>
        </form>
      </GlassCard>
    </div>
  );
}
