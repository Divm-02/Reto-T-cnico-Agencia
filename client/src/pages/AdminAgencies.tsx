import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, errorMessage } from "../api";
import type { Agency, User } from "../types";

const emptyForm = { userId: "", name: "", phone: "", contactEmail: "", address: "", city: "" };

export default function AdminAgencies() {
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [owners, setOwners] = useState<User[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [a, u] = await Promise.all([api<Agency[]>("/agencies"), api<User[]>("/users?role=AGENCY")]);
      setAgencies(a);
      setOwners(u.filter((user) => user.active));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const set = (field: keyof typeof emptyForm, value: string) => setForm({ ...form, [field]: value });

  function startEdit(a: Agency) {
    setEditingId(a.id);
    setForm({
      userId: String(a.userId), name: a.name, phone: a.phone ?? "",
      contactEmail: a.contactEmail, address: a.address, city: a.city,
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
    const body = { ...form, userId: Number(form.userId), phone: form.phone || undefined };
    try {
      if (editingId) await api(`/agencies/${editingId}`, { method: "PATCH", body });
      else await api("/agencies", { method: "POST", body });
      cancelEdit();
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function onDelete(a: Agency) {
    if (!window.confirm(`¿Borrar la agencia "${a.name}" y todos sus autos?`)) return;
    setError("");
    try {
      await api(`/agencies/${a.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <>
      <h2>Agencias</h2>

      <form className="card form-grid" onSubmit={onSubmit}>
        <h3>{editingId ? `Editando agencia #${editingId}` : "Nueva agencia"}</h3>
        <label>Dueño (usuario con rol Agencia)
          <select value={form.userId} onChange={(e) => set("userId", e.target.value)} required>
            <option value="">Selecciona…</option>
            {owners.map((o) => <option key={o.id} value={o.id}>{o.name} ({o.email})</option>)}
          </select>
        </label>
        <label>Nombre<input value={form.name} onChange={(e) => set("name", e.target.value)} required /></label>
        <label>Correo de contacto<input type="email" value={form.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} required /></label>
        <label>Teléfono<input value={form.phone} onChange={(e) => set("phone", e.target.value)} /></label>
        <label>Dirección<input value={form.address} onChange={(e) => set("address", e.target.value)} required /></label>
        <label>Ciudad<input value={form.city} onChange={(e) => set("city", e.target.value)} required /></label>
        <div className="full row">
          <button type="submit">{editingId ? "Guardar cambios" : "Crear agencia"}</button>
          {editingId && <button type="button" className="secondary" onClick={cancelEdit}>Cancelar</button>}
        </div>
      </form>

      {error && <p className="error">{error}</p>}

      <table>
        <thead>
          <tr><th>ID</th><th>Nombre</th><th>Ciudad</th><th>Dueño (id)</th><th>Autos</th><th /></tr>
        </thead>
        <tbody>
          {agencies.map((a) => (
            <tr key={a.id}>
              <td>{a.id}</td>
              <td>{a.name}</td>
              <td>{a.city}</td>
              <td>{a.userId}</td>
              <td>{a._count.cars}</td>
              <td className="row">
                <button onClick={() => startEdit(a)}>Editar</button>
                <button className="danger" onClick={() => onDelete(a)}>Borrar</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}