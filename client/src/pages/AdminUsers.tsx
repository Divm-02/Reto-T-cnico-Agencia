import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, errorMessage } from "../api";
import { ROLE_LABEL, type Agency, type Role, type User } from "../types";
import { Card, ErrorBox, Field, dangerBtn, inputClass, primaryBtn } from "../components/ui";

const emptyForm = { name: "", email: "", password: "", phone: "", role: "CLIENT" as Role, agencyId: "" };
const allRoles = Object.keys(ROLE_LABEL) as Role[];

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [u, a] = await Promise.all([api<User[]>("/users"), api<Agency[]>("/agencies")]);
      setUsers(u);
      setAgencies(a);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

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
      await api("/users", {
        method: "POST",
        body: {
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
          phone: form.phone || undefined,
          agencyId: form.role === "ADVISOR" ? Number(form.agencyId) : undefined,
        },
      });
      setForm(emptyForm);
    });
  }

  const agencyName = (id: number | null) => agencies.find((a) => a.id === id)?.name;

  return (
    <div className="grid gap-6">
      <Card>
        <h1 className="mb-4 text-xl font-bold">Nuevo usuario</h1>
        <form onSubmit={onCreate} className="grid gap-3 sm:grid-cols-3">
          <Field label="Nombre"><input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
          <Field label="Correo"><input type="email" className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></Field>
          <Field label="Contraseña (mín. 8)"><input type="password" className={inputClass} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></Field>
          <Field label="Teléfono"><input className={inputClass} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Rol">
            <select className={inputClass} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
              {allRoles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
            </select>
          </Field>
          {form.role === "ADVISOR" && (
            <Field label="Agencia del asesor">
              <select className={inputClass} value={form.agencyId} onChange={(e) => setForm({ ...form, agencyId: e.target.value })} required>
                <option value="">Selecciona…</option>
                {agencies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </Field>
          )}
          <div className="flex items-end"><button type="submit" className={primaryBtn}>Crear usuario</button></div>
        </form>
      </Card>

      <ErrorBox message={error} />

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3">Usuario</th>
              <th className="px-4 py-3">Rol</th>
              <th className="px-4 py-3">Agencia</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id} className={u.active ? "" : "opacity-50"}>
                <td className="px-4 py-3">
                  <p className="font-medium">{u.name}</p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </td>
                <td className="px-4 py-3">
                  <select
                    className={`${inputClass} w-auto`}
                    value={u.role}
                    onChange={(e) => run(() => api(`/users/${u.id}`, { method: "PATCH", body: { role: e.target.value } }))}
                  >
                    {(u.role === "ADVISOR" ? allRoles : allRoles.filter((r) => r !== "ADVISOR")).map((r) => (
                      <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3">
                  {/* Elegir una agencia convierte al usuario en asesor de esa agencia */}
                  <select
                    className={`${inputClass} w-auto`}
                    value={u.agencyId ?? ""}
                    onChange={(e) =>
                      run(() => api(`/users/${u.id}`, { method: "PATCH", body: { role: "ADVISOR", agencyId: Number(e.target.value) } }))
                    }
                  >
                    <option value="" disabled>{u.role === "ADVISOR" ? "—" : "Asignar como asesor…"}</option>
                    {agencies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                  {u.agencyId && <span className="sr-only">{agencyName(u.agencyId)}</span>}
                </td>
                <td className="px-4 py-3">{u.active ? "Activo" : "Desactivado"}</td>
                <td className="px-4 py-3 text-right">
                  {u.active ? (
                    <button className={dangerBtn} onClick={() => run(() => api(`/users/${u.id}`, { method: "DELETE" }))}>Desactivar</button>
                  ) : (
                    <button className={primaryBtn} onClick={() => run(() => api(`/users/${u.id}`, { method: "PATCH", body: { active: true } }))}>Reactivar</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}