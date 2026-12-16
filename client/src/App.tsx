import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth";
import type { Role } from "./types";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Book from "./pages/Book";
import MyAppointments from "./pages/MyAppointments";
import MyVehicles from "./pages/MyVehicles";
import AdminUsers from "./pages/AdminUsers";
import AdvisorPanel from "./pages/AdvisorPanel";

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
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/agendar" element={<RequireRole roles={["CLIENT"]}><Book /></RequireRole>} />
        <Route path="/citas" element={<RequireRole roles={["CLIENT"]}><MyAppointments /></RequireRole>} />
        <Route path="/vehiculos" element={<RequireRole roles={["CLIENT"]}><MyVehicles /></RequireRole>} />
        <Route path="/admin/usuarios" element={<RequireRole roles={["ADMIN"]}><AdminUsers /></RequireRole>} />
        <Route path="*" element={<Navigate to="/" replace />} />
        <Route path="/asesor" element={<RequireRole roles={["ADVISOR"]}><AdvisorPanel /></RequireRole>} />
      </Route>
    </Routes>
  );
}