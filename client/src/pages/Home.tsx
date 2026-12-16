import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../auth";
import { Card } from "../components/ui";

export default function Home() {
  const { user } = useAuth();

  if (user?.role === "CLIENT") return <Navigate to="/agendar" replace />;
  if (user?.role === "ADMIN") return <Navigate to="/admin/usuarios" replace />;
  if (user?.role === "ADVISOR") return <Navigate to="/asesor" replace />;

  return (
    <section className="py-12 text-center">
      <h1 className="text-4xl font-bold tracking-tight text-slate-900">Agenda el servicio de tu auto en minutos</h1>
      <p className="mx-auto mt-4 max-w-xl text-lg text-slate-600">
        Elige agencia, vehículo, servicio y horario. Sin llamadas y sin filas.
      </p>
      <Link to="/login" className="mt-8 inline-block rounded-lg bg-indigo-600 px-6 py-3 font-medium text-white hover:bg-indigo-700">
        Empezar
      </Link>
    </section>
  );
}