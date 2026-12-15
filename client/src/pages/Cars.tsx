import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, errorMessage } from "../api";
import type { Car } from "../types";

const emptyFilters = { brand: "", transmission: "", maxPrice: "" };

export const formatPrice = (value: string) =>
  Number(value).toLocaleString("es-MX", { style: "currency", currency: "MXN" });

export default function Cars() {
  const [cars, setCars] = useState<Car[]>([]);
  const [filters, setFilters] = useState(emptyFilters);
  const [error, setError] = useState("");

  const search = useCallback(async (f: typeof emptyFilters) => {
    const params = new URLSearchParams();
    if (f.brand) params.set("brand", f.brand);
    if (f.transmission) params.set("transmission", f.transmission);
    if (f.maxPrice) params.set("maxPrice", f.maxPrice);
    try {
      setError("");
      setCars(await api<Car[]>(`/cars?${params}`));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    search(emptyFilters);
  }, [search]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    search(filters);
  }

  return (
    <>
      <h2>Autos disponibles</h2>
      <form className="filters" onSubmit={onSubmit}>
        <input placeholder="Marca" value={filters.brand}
          onChange={(e) => setFilters({ ...filters, brand: e.target.value })} />
        <select value={filters.transmission}
          onChange={(e) => setFilters({ ...filters, transmission: e.target.value })}>
          <option value="">Cualquier transmisión</option>
          <option value="AUTOMATIC">Automática</option>
          <option value="MANUAL">Manual</option>
        </select>
        <input type="number" placeholder="Precio máximo" value={filters.maxPrice}
          onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />
        <button type="submit">Buscar</button>
        <button type="button" className="secondary"
          onClick={() => { setFilters(emptyFilters); search(emptyFilters); }}>Limpiar</button>
      </form>

      {error && <p className="error">{error}</p>}
      {!error && cars.length === 0 && <p>No hay autos que coincidan.</p>}

      <div className="grid">
        {cars.map((car) => (
          <article key={car.id} className="card">
            <h3>{car.brand} {car.model} {car.year}</h3>
            <p className="price">{formatPrice(car.price)}</p>
            <p>{car.engine} · {car.transmission === "AUTOMATIC" ? "Automática" : "Manual"}</p>
            <p>{car.power} hp · {car.torque} Nm</p>
            {car.versions.length > 0 && <p>Versiones: {car.versions.join(", ")}</p>}
            {car.description && <p className="muted">{car.description}</p>}
            <p className="muted">{car.agency.name} · {car.agency.city}</p>
          </article>
        ))}
      </div>
    </>
  );
}