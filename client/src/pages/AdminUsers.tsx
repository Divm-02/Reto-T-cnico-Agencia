import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, errorMessage } from "../api";
import { ROLE_LABEL, type Role, type User } from "../types";

const emptyForm = { name: "", email: "", password: "", phone: "", role: "CLIENT" as Role };

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setUsers(await api<User[]>("/users"));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Ejecuta una acción, muestra el error si falla y recarga la lista
  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
      await load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  function onCreate(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      await api("/users", { method: "POST", body: { ...form, phone: form.phone || undefined } });
      setForm(emptyForm);
    });
  }

  return (
    <>
      <h2>Usuarios</h2>

      <form className="card form-grid" onSubmit={onCreate}>
        <h3>Nuevo usuario</h3>
        <label>Nombre<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
        <label>Correo<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
        <label>Contraseña (mín. 8)<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></label>
        <label>Teléfono<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
        <label>Rol
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
        </label>
        <div className="full"><button type="submit">Crear usuario</button></div>
      </form>

      {error && <p className="error">{error}</p>}

      <table>
        <thead>
          <tr><th>ID</th><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th /></tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className={u.active ? "" : "inactive"}>
              <td>{u.id}</td>
              <td>{u.name}</td>
              <td>{u.email}</td>
              <td>
                <select value={u.role}
                  onChange={(e) => run(() => api(`/users/${u.id}`, { method: "PATCH", body: { role: e.target.value } }))}>
                  {(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                </select>
              </td>
              <td>{u.active ? "Activo" : "Desactivado"}</td>
              <td>
                {u.active ? (
                  <button className="danger" onClick={() => run(() => api(`/users/${u.id}`, { method: "DELETE" }))}>Desactivar</button>
                ) : (
                  <button onClick={() => run(() => api(`/users/${u.id}`, { method: "PATCH", body: { active: true } }))}>Reactivar</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}