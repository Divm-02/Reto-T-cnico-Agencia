export const formatDateTime = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat("es-MX", { dateStyle: "full", timeStyle: "short", timeZone }).format(new Date(iso));

export const formatTime = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat("es-MX", { timeStyle: "short", timeZone }).format(new Date(iso));

// "YYYY-MM-DD" de hoy en hora local del navegador
export const todayISO = () => new Date().toLocaleDateString("sv-SE");