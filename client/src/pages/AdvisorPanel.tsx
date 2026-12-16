import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "../api";
import {
  ACTION_LABEL, STATUS_LABEL,
  type AdvisorAppointment, type AppointmentStatus, type Availability, type HistoryEntry,
} from "../types";
import { formatDateTime, formatTime, todayISO } from "../lib/format";
import { Card, ErrorBox, StatusBadge, dangerBtn, inputClass, primaryBtn } from "../components/ui";

const secondaryBtn = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100";

function History({ id, tz }: { id: number; tz: string }) {
  const [entries, setEntries] = useState<HistoryEntry[] | null>(null);

  useEffect(() => {
    api<HistoryEntry[]>(`/advisor/appointments/${id}/history`).then(setEntries).catch(() => setEntries([]));
  }, [id]);

  if (!entries) return <p className="text-sm text-slate-500">Cargando historial…</p>;
  return (
    <ol className="mt-3 space-y-2 border-l-2 border-slate-200 pl-4 text-sm">
      {entries.map((h) => (
        <li key={h.id}>
          <span className="font-medium">{ACTION_LABEL[h.action]}</span>
          <span className="text-slate-500">
            {" "}· {h.actor?.name ?? "Sistema"} · {formatDateTime(h.createdAt, tz)}
          </span>
          {h.action === "RESCHEDULED" && h.fromSlot && h.toSlot && (
            <p className="text-slate-600">
              {formatDateTime(h.fromSlot, tz)} → {formatDateTime(h.toSlot, tz)}
            </p>
          )}
          {h.note && <p className="italic text-slate-500">“{h.note}”</p>}
        </li>
      ))}
    </ol>
  );
}

function Reschedule({ a, onDone, onCancel }: { a: AdvisorAppointment; onDone: () => void; onCancel: () => void }) {
  const [date, setDate] = useState("");
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState("");
  const tz = a.agency.timezone;

  async function pickDate(value: string) {
    setDate(value);
    setSelected(null);
    setError("");
    try {
      setAvailability(await api<Availability>(`/agencies/${a.agency.id}/availability?date=${value}`));
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function save() {
    if (!selected) return;
    try {
      await api(`/advisor/appointments/${a.id}/reschedule`, { method: "POST", body: { slotStart: selected } });
      onDone();
    } catch (e) {
      setError(errorMessage(e));
      if (date) pickDate(date);
    }
  }

  return (
    <div className="mt-3 rounded-lg bg-slate-50 p-3">
      <input type="date" min={todayISO()} value={date} onChange={(e) => pickDate(e.target.value)} className={`${inputClass} w-auto`} />
      {availability && availability.date === date && (
        <div className="mt-3 flex flex-wrap gap-2">
          {availability.slots.length === 0 && <p className="text-sm text-slate-500">La agencia no da servicio ese día.</p>}
          {availability.slots.map((s) => (
            <button
              key={s.start}
              disabled={s.available === 0}
              onClick={() => setSelected(s.start)}
              className={`rounded-lg border px-3 py-1.5 text-sm ${
                selected === s.start ? "border-indigo-600 bg-indigo-600 text-white"
                : s.available === 0 ? "cursor-not-allowed bg-slate-100 text-slate-400"
                : "bg-white hover:border-indigo-400"
              }`}
            >
              {formatTime(s.start, tz)}
            </button>
          ))}
        </div>
      )}
      <div className="mt-3"><ErrorBox message={error} /></div>
      <div className="mt-3 flex gap-2">
        <button disabled={!selected} onClick={save} className={primaryBtn}>Guardar nueva hora</button>
        <button onClick={onCancel} className={secondaryBtn}>Cerrar</button>
      </div>
    </div>
  );
}

export default function AdvisorPanel() {
  const [items, setItems] = useState<AdvisorAppointment[] | null>(null);
  const [status, setStatus] = useState<AppointmentStatus | "">("");
  const [error, setError] = useState("");
  const [historyOpen, setHistoryOpen] = useState<number | null>(null);
  const [rescheduling, setRescheduling] = useState<number | null>(null);
  const [version, setVersion] = useState(0); // fuerza recargar el historial abierto

  const load = useCallback(async () => {
    try {
      setItems(await api<AdvisorAppointment[]>(`/advisor/appointments${status ? `?status=${status}` : ""}`));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  async function act(path: string, body?: unknown) {
    setError("");
    try {
      await api(path, { method: "POST", body: body ?? {} });
      setVersion((v) => v + 1);
      await load();
    } catch (e) {
      setError(errorMessage(e));
      await load();
    }
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Citas de mi agencia</h1>
        <select className={`${inputClass} w-auto`} value={status} onChange={(e) => setStatus(e.target.value as AppointmentStatus | "")}>
          <option value="">Todas</option>
          {(["PENDING", "CONFIRMED", "CANCELLED"] as const).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
      </div>

      <div className="mb-3"><ErrorBox message={error} /></div>
      {items && items.length === 0 && <Card><p className="text-slate-600">No hay citas con ese filtro.</p></Card>}

      <div className="grid gap-3">
        {items?.map((a) => {
          const tz = a.agency.timezone;
          const active = a.status === "PENDING" || a.status === "CONFIRMED";
          return (
            <Card key={a.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold capitalize">{formatDateTime(a.slotStart, tz)}</p>
                  <p className="text-sm text-slate-700">{a.service.name} · {a.vehicle.brand} {a.vehicle.model} {a.vehicle.year} ({a.vehicle.plates ?? a.vehicle.vin})</p>
                  <p className="text-sm text-slate-500">{a.user.name} · {a.user.email}{a.user.phone && ` · ${a.user.phone}`}</p>
                  {a.notes && <p className="mt-1 text-sm italic text-slate-500">“{a.notes}”</p>}
                </div>
                <StatusBadge status={a.status} />
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {a.status === "PENDING" && (
                  <button className={primaryBtn} onClick={() => act(`/advisor/appointments/${a.id}/confirm`)}>Confirmar</button>
                )}
                {active && (
                  <>
                    <button className={secondaryBtn} onClick={() => setRescheduling(rescheduling === a.id ? null : a.id)}>Reprogramar</button>
                    <button
                      className={dangerBtn}
                      onClick={() => window.confirm("¿Cancelar esta cita?") && act(`/advisor/appointments/${a.id}/cancel`)}
                    >
                      Cancelar
                    </button>
                  </>
                )}
                <button className={secondaryBtn} onClick={() => setHistoryOpen(historyOpen === a.id ? null : a.id)}>Historial</button>
              </div>

              {rescheduling === a.id && (
                <Reschedule
                  a={a}
                  onCancel={() => setRescheduling(null)}
                  onDone={() => { setRescheduling(null); setVersion((v) => v + 1); load(); }}
                />
              )}
              {historyOpen === a.id && <History key={version} id={a.id} tz={tz} />}
            </Card>
          );
        })}
      </div>
    </>
  );
}