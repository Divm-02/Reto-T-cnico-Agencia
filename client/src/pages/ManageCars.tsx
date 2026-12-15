import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, errorMessage } from "../api";
import { useAuth } from "../auth";
import type { Agency, Car, Transmission } from "../types";
import { formatPrice } from "./Cars";

const emptyForm = {
  brand: "", model: "", year: "", price: "", versions: "", engine: "",
  transmission: "AUTOMATIC" as Transmission, power: "", torque: "", description: "", agencyId: "",
};

export default function ManageCars() {
  const { user } = useAuth();
  const role = user?.role;
  const [cars, setCars] = useState<Car[]>([]);
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      if (role === "ADMIN") {
        const [c, a] = await Promise.all([api<Car[]>("/cars"), api<Agency[]>("/agencies")]);
        setCars(c);
        setAgencies(a);
      } else {
        const mine = await api<Agency>("/agencies/me");
        setCars(await api<Car[]>(`/cars?agencyId=${mine.id}`));
      }
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [role]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (field: keyof typeof emptyForm, value: string) => setForm({ ...form, [field]: value });

  function startEdit(car: Car) {
    setEditingId(car.id);
    setForm({
      brand: car.brand, model: car.model, year: String(car.year), price: String(car.price),
      versions: car.versions.join(", "), engine: car.engine, transmission: car.transmission,
      power: String(car.power), torque: String(car.torque), description: car.description ?? "",
      agencyId: String(car.agencyId),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const body = {
      brand: form.brand,
      model: form.model,
      year: Number(form.year),
      price: Number(form.price),
      versions: form.versions.split(",").map((v) => v.trim()).filter(Boolean),
      engine: form.engine,
      transmission: form.transmission,
      power: Number(form.power),
      torque: Number(form.torque),
      description: form.description,
      // Solo el admin envía agencyId; una agencia usa la suya automáticamente
      ...(role === "ADMIN" && form.agencyId ? { agencyId: Number(form.agencyId) } : {}),
    };
    try {
      if (editingId) await api(`/cars/${editingId}`, { method: "PATCH", body });
      else await api("/cars", { method: "POST", body });
      cancelEdit();
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function onDelete(car: Car) {
    if (!window.confirm(`¿Borrar ${car.brand} ${car.model}?`)) return;
    setError("");
    try {
      await api(`/cars/${car.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <>
      <h2>{role === "ADMIN" ? "Todos los autos" : "Mis autos"}</h2>

      <form className="card form-grid" onSubmit={onSubmit}>
        <h3>{editingId ? `Editando auto #${editingId}` : "Nuevo auto"}</h3>
        {role === "ADMIN" && (
          <label>Agencia
            <select value={form.agencyId} onChange={(e) => set("agencyId", e.target.value)} required>
              <option value="">Selecciona…</option>
              {agencies.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.city})</option>)}
            </select>
          </label>
        )}
        <label>Marca<input value={form.brand} onChange={(e) => set("brand", e.target.value)} required /></label>
        <label>Modelo<input value={form.model} onChange={(e) => set("model", e.target.value)} required /></label>
        <label>Año<input type="number" value={form.year} onChange={(e) => set("year", e.target.value)} required /></label>
        <label>Precio<input type="number" step="0.01" value={form.price} onChange={(e) => set("price", e.target.value)} required /></label>
        <label>Motor<input value={form.engine} onChange={(e) => set("engine", e.target.value)} required /></label>
        <label>Transmisión
          <select value={form.transmission} onChange={(e) => set("transmission", e.target.value)}>
            <option value="AUTOMATIC">Automática</option>
            <option value="MANUAL">Manual</option>
          </select>
        </label>
        <label>Potencia (hp)<input type="number" value={form.power} onChange={(e) => set("power", e.target.value)} required /></label>
        <label>Torque (Nm)<input type="number" value={form.torque} onChange={(e) => set("torque", e.target.value)} required /></label>
        <label>Versiones (separadas por coma)<input value={form.versions} onChange={(e) => set("versions", e.target.value)} /></label>
        <label className="full">Descripción
          <textarea value={form.description} onChange={(e) => set("description", e.target.value)} />
        </label>
        <div className="full row">
          <button type="submit">{editingId ? "Guardar cambios" : "Crear auto"}</button>
          {editingId && <button type="button" className="secondary" onClick={cancelEdit}>Cancelar</button>}
        </div>
      </form>

      {error && <p className="error">{error}</p>}

      <table>
        <thead>
          <tr><th>ID</th><th>Auto</th><th>Precio</th><th>Agencia</th><th /></tr>
        </thead>
        <tbody>
          {cars.map((car) => (
            <tr key={car.id}>
              <td>{car.id}</td>
              <td>{car.brand} {car.model} {car.year}</td>
              <td>{formatPrice(car.price)}</td>
              <td>{car.agency.name}</td>
              <td className="row">
                <button onClick={() => startEdit(car)}>Editar</button>
                <button className="danger" onClick={() => onDelete(car)}>Borrar</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}