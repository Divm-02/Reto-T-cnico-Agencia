import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { errorMessage } from "../api";
import { Card, ErrorBox, Field, inputClass, primaryBtn } from "../components/ui";

export default function Login() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (field: keyof typeof form, value: string) => setForm({ ...form, [field]: value });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "login") await login(form.email, form.password);
      else await register({ ...form, phone: form.phone || undefined });
      navigate("/");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <Card>
        <h1 className="mb-4 text-xl font-bold">{mode === "login" ? "Iniciar sesión" : "Crear cuenta de cliente"}</h1>
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          {mode === "register" && (
            <Field label="Nombre">
              <input className={inputClass} value={form.name} onChange={(e) => set("name", e.target.value)} required />
            </Field>
          )}
          <Field label="Correo">
            <input type="email" className={inputClass} value={form.email} onChange={(e) => set("email", e.target.value)} required />
          </Field>
          <Field label={mode === "register" ? "Contraseña (mínimo 8)" : "Contraseña"}>
            <input type="password" className={inputClass} value={form.password} onChange={(e) => set("password", e.target.value)} required />
          </Field>
          {mode === "register" && (
            <Field label="Teléfono (opcional)">
              <input className={inputClass} value={form.phone} onChange={(e) => set("phone", e.target.value)} />
            </Field>
          )}
          <ErrorBox message={error} />
          <button type="submit" disabled={loading} className={primaryBtn}>
            {loading ? "Un momento…" : mode === "login" ? "Entrar" : "Registrarme"}
          </button>
        </form>
        <button
          onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
          className="mt-4 w-full text-center text-sm text-indigo-600 hover:underline"
        >
          {mode === "login" ? "¿No tienes cuenta? Regístrate" : "¿Ya tienes cuenta? Inicia sesión"}
        </button>
      </Card>

      <p className="mt-4 text-center text-xs text-slate-500">
        Demo (contraseña <code>Password123</code>): cliente@test.com · asesor1@test.com · admin@test.com
      </p>
    </div>
  );
}