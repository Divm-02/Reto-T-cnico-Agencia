import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorMessage } from "../api";
import type { Appointment } from "../types";
import { formatDateTime } from "../lib/format.ts";
import { Card, ErrorBox, StatusBadge, primaryBtn } from "../components/ui";

export default function MyAppointments() {
  const [items, setItems] = useState<Appointment[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Appointment[]>("/appointments/mine").then(setItems).catch((e) => setError(errorMessage(e)));
  }, []);

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Mis citas</h1>
        <Link to="/agendar" className={primaryBtn}>Nueva cita</Link>
      </div>
      <ErrorBox message={error} />

      {items && items.length === 0 && <Card><p className="text-slate-600">Aún no tienes citas.</p></Card>}

      <div className="grid gap-3">
        {items?.map((a) => (
          <Card key={a.id} className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold capitalize">{formatDateTime(a.slotStart, a.agency.timezone)}</p>
              <p className="text-sm text-slate-600">{a.service.name} · {a.vehicle.brand} {a.vehicle.model} {a.vehicle.year}</p>
              <p className="text-sm text-slate-500">{a.agency.name}, {a.agency.city}</p>
              {a.notes && <p className="mt-1 text-sm italic text-slate-500">“{a.notes}”</p>}
            </div>
            <StatusBadge status={a.status} />
          </Card>
        ))}
      </div>
    </>
  );
}