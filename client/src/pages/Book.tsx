import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, errorMessage } from "../api";
import type { Agency, Availability, Service, Vehicle } from "../types";
import { formatDateTime, formatTime, todayISO } from "../lib/format.ts";
import { Card, ErrorBox, Field, inputClass, primaryBtn } from "../components/ui";

export default function Book() {
  const navigate = useNavigate();
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [agencyId, setAgencyId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api<Agency[]>("/agencies"), api<Service[]>("/services"), api<Vehicle[]>("/vehicles")])
      .then(([a, s, v]) => { setAgencies(a); setServices(s); setVehicles(v); })
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoaded(true));
  }, []);

  async function loadAvailability(agency: string, day: string) {
    if (!agency || !day) return;
    try {
      setAvailability(await api<Availability>(`/agencies/${agency}/availability?date=${day}`));
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  function onAgencyChange(value: string) {
    setAgencyId(value);
    setSelected(null);
    setError("");
    loadAvailability(value, date);
  }

  function onDateChange(value: string) {
    setDate(value);
    setSelected(null);
    setError("");
    loadAvailability(agencyId, value);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setError("");
    setSaving(true);
    try {
      await api("/appointments", {
        method: "POST",
        body: {
          agencyId: Number(agencyId),
          vehicleId: Number(vehicleId),
          serviceId: Number(serviceId),
          slotStart: selected,
          notes: notes || undefined,
        },
      });
      navigate("/citas");
    } catch (err) {
      setError(errorMessage(err));
      setSelected(null);
      loadAvailability(agencyId, date); // por si alguien más tomó la franja
    } finally {
      setSaving(false);
    }
  }

  if (loaded && vehicles.length === 0) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <h1 className="text-xl font-bold">Primero registra tu vehículo</h1>
        <p className="mt-2 text-slate-600">Necesitamos el VIN o las placas para agendar tu cita.</p>
        <Link to="/vehiculos" className={`${primaryBtn} mt-4 inline-block`}>Agregar vehículo</Link>
      </Card>
    );
  }

  const agency = agencies.find((a) => String(a.id) === agencyId);
  const tz = availability?.timezone ?? agency?.timezone ?? "America/Tijuana";
  const showSlots = agencyId && date && availability && availability.date === date;
  const ready = agencyId && serviceId && vehicleId && selected;

  return (
    <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-5">
      <Card className="flex flex-col gap-4 lg:col-span-2">
        <h1 className="text-xl font-bold">Agendar cita</h1>

        <Field label="1. Agencia">
          <select className={inputClass} value={agencyId} onChange={(e) => onAgencyChange(e.target.value)} required>
            <option value="">Selecciona…</option>
            {agencies.map((a) => <option key={a.id} value={a.id}>{a.name} — {a.city}</option>)}
          </select>
        </Field>
        {agency && (
          <p className="-mt-2 text-xs text-slate-500">
            {agency.address} · {agency.openTime}–{agency.closeTime} · franjas de {agency.slotMinutes} min
          </p>
        )}

        <Field label="2. Vehículo">
          <select className={inputClass} value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} required>
            <option value="">Selecciona…</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>{v.brand} {v.model} {v.year} · {v.plates ?? v.vin}</option>
            ))}
          </select>
        </Field>

        <Field label="3. Servicio">
          <select className={inputClass} value={serviceId} onChange={(e) => setServiceId(e.target.value)} required>
            <option value="">Selecciona…</option>
            {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>

        <Field label="4. Fecha">
          <input type="date" min={todayISO()} className={inputClass} value={date} onChange={(e) => onDateChange(e.target.value)} required />
        </Field>

        <Field label="Comentarios (opcional)">
          <textarea className={inputClass} rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </Card>

      <Card className="flex flex-col gap-4 lg:col-span-3">
        <h2 className="text-lg font-semibold">5. Elige un horario</h2>

        {!showSlots && <p className="text-sm text-slate-500">Selecciona agencia y fecha para ver los horarios disponibles.</p>}

        {showSlots && availability.slots.length === 0 && (
          <p className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600">La agencia no da servicio ese día.</p>
        )}

        {showSlots && availability.slots.length > 0 && (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {availability.slots.map((s) => {
                const full = s.available === 0;
                const active = selected === s.start;
                return (
                  <button
                    key={s.start}
                    type="button"
                    disabled={full}
                    onClick={() => setSelected(s.start)}
                    className={`rounded-lg border px-3 py-2 text-left text-sm transition ${
                      active
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : full
                          ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
                          : "border-slate-300 bg-white hover:border-indigo-400 hover:bg-indigo-50"
                    }`}
                  >
                    <span className="block font-semibold">{formatTime(s.start, tz)}</span>
                    <span className="text-xs opacity-80">{full ? "Lleno" : `${s.available} disponible(s)`}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-500">Horarios en la zona de la agencia ({tz}).</p>
          </>
        )}

        {selected && (
          <p className="rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-800">
            Tu cita: <strong>{formatDateTime(selected, tz)}</strong>
          </p>
        )}

        <ErrorBox message={error} />
        <button type="submit" disabled={!ready || saving} className={`${primaryBtn} self-start`}>
          {saving ? "Agendando…" : "Confirmar cita"}
        </button>
      </Card>
    </form>
  );
}