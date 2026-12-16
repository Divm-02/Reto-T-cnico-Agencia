import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { ROLE_LABEL } from "../types";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"
  }`;

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
        <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-1 px-4 py-3">
          <Link to="/" className="mr-4 text-lg font-bold text-indigo-600">🔧 Citas de Servicio</Link>

          {user?.role === "CLIENT" && (
            <>
              <NavLink to="/agendar" className={linkClass}>Agendar</NavLink>
              <NavLink to="/citas" className={linkClass}>Mis citas</NavLink>
              <NavLink to="/vehiculos" className={linkClass}>Mis vehículos</NavLink>
            </>
          )}
          {user?.role === "ADMIN" && <NavLink to="/admin/usuarios" className={linkClass}>Usuarios</NavLink>}
          {user?.role === "ADVISOR" && <NavLink to="/asesor" className={linkClass}>Citas de mi agencia</NavLink>}
          
          <span className="flex-1" />

          {user ? (
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-slate-500 sm:inline">
                {user.name} · <span className="font-medium">{ROLE_LABEL[user.role]}</span>
              </span>
              <button
                onClick={() => { logout(); navigate("/"); }}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Salir
              </button>
            </div>
          ) : (
            <Link to="/login" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              Iniciar sesión
            </Link>
          )}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}