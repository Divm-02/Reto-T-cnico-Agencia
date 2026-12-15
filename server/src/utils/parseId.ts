import { HttpError } from "./httpError";

export function parseId(raw: unknown) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(400, "ID inválido");
  return id;
}