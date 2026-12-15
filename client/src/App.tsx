import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth";
import type { Role } from "./types";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Cars from "./pages/Cars";
import ManageCars from "./pages/ManageCars";
import AdminUsers from "./pages/AdminUsers";
import AdminAgencies from "./pages/AdminAgencies";

// Protege una página por rol (el backend igual valida; esto solo mejora la experiencia)
function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Cars />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/mis-autos"
          element={<RequireRole roles={["AGENCY", "ADMIN"]}><ManageCars /></RequireRole>}
        />
        <Route
          path="/admin/usuarios"
          element={<RequireRole roles={["ADMIN"]}><AdminUsers /></RequireRole>}
        />
        <Route
          path="/admin/agencias"
          element={<RequireRole roles={["ADMIN"]}><AdminAgencies /></RequireRole>}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}