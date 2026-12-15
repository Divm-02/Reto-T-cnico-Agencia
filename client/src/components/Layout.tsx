import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { ROLE_LABEL } from "../types";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <>
      <header className="nav">
        <strong>AutoReserva</strong>
        <Link to="/">Autos</Link>
        {(user?.role === "AGENCY" || user?.role === "ADMIN") && <Link to="/mis-autos">Mis autos</Link>}
        {user?.role === "ADMIN" && (
          <>
            <Link to="/admin/usuarios">Usuarios</Link>
            <Link to="/admin/agencias">Agencias</Link>
          </>
        )}
        <span className="spacer" />
        {user ? (
          <>
            <span>{user.name} ({ROLE_LABEL[user.role]})</span>
            <button onClick={() => { logout(); navigate("/"); }}>Salir</button>
          </>
        ) : (
          <Link to="/login">Iniciar sesión</Link>
        )}
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}