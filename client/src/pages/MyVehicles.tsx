import { useEffect, useState, type FormEvent } from "react";
import { api, errorMessage } from "../api";
import type { Vehicle } from "../types";
import { Card, ErrorBox, Field, inputClass, primaryBtn } from "../components/ui";

const empty = { brand: "", model: "", year: "", vin: "", plates: "" };

export default function MyVehicles() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");

  const load = () => api<Vehicle[]>("/vehicles").then(setVehicles).catch((e) => setError(errorMessage(e)));

  useEffect(() => {
    load();
  }, []);

  const set = (field: keyof typeof empty, value: string) => setForm({ ...form, [field]: value });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api("/vehicles", {
        method: "POST",
        body: {
          brand: form.brand,
          model: form.model,
          year: Number(form.year),
          vin: form.vin || undefined,
          plates: form.plates || undefined,
        },
      });
      setForm(empty);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <h1 className="mb-4 text-xl font-bold">Agregar vehículo</h1>
        <form onSubmit={onSubmit} className="grid grid-cols-2 gap-3">
          <Field label="Marca"><input className={inputClass} value={form.brand} onChange={(e) => set("brand", e.target.value)} required /></Field>
          <Field label="Modelo"><input className={inputClass} value={form.model} onChange={(e) => set("model", e.target.value)} required /></Field>
          <Field label="Año"><input type="number" className={inputClass} value={form.year} onChange={(e) => set("year", e.target.value)} required /></Field>
          <Field label="Placas"><input className={inputClass} value={form.plates} onChange={(e) => set("plates", e.target.value)} /></Field>
          <div className="col-span-2">
            <Field label="VIN (17 caracteres)"><input className={inputClass} maxLength={17} value={form.vin} onChange={(e) => set("vin", e.target.value)} /></Field>
          </div>
          <p className="col-span-2 text-xs text-slate-500">Indica al menos VIN o placas.</p>
          <div className="col-span-2"><ErrorBox message={error} /></div>
          <button type="submit" className={`${primaryBtn} col-span-2`}>Guardar vehículo</button>
        </form>
      </Card>

      <div className="grid content-start gap-3">
        <h2 className="text-xl font-bold">Mis vehículos</h2>
        {vehicles.length === 0 && <p className="text-slate-500">Todavía no registras ninguno.</p>}
        {vehicles.map((v) => (
          <Card key={v.id}>
            <p className="font-semibold">{v.brand} {v.model} {v.year}</p>
            <p className="text-sm text-slate-500">
              {v.plates && <>Placas: {v.plates}</>} {v.plates && v.vin && "·"} {v.vin && <>VIN: {v.vin}</>}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}