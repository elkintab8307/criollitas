/** Resultado de cargar la lista de perfiles de /pin: `local` significa que
 *  el servidor no respondió y se muestran solo los perfiles guardados en
 *  este equipo (Cajera/Admin que ya entraron aquí, Bloque J2) -- la UI debe
 *  avisarlo, nunca mostrarlo como si fuera la lista completa. */
export type ResultadoUsuariosPin<T> =
  | { origen: "servidor"; usuarios: T[] }
  | { origen: "local"; usuarios: T[] };

interface Dependencias<T> {
  pedirServidor: () => Promise<T[]>;
  listarLocales: () => Promise<T[]>;
  intentos?: number;
  esperar?: (ms: number) => Promise<void>;
}

const PAUSA_ENTRE_INTENTOS_MS = 800;

/** Bug real (2026-12-14): un solo fallo momentáneo del GET de usuarios
 *  (wifi lenta, timeout de 5s del Service Worker) mandaba /pin en silencio
 *  a la lista local, mostrando solo "Cajera". Ahora se reintenta antes de
 *  rendirse, y el llamador sabe que la lista es parcial. */
export async function cargarUsuariosPin<T>({
  pedirServidor,
  listarLocales,
  intentos = 3,
  esperar = (ms) => new Promise((r) => setTimeout(r, ms)),
}: Dependencias<T>): Promise<ResultadoUsuariosPin<T>> {
  for (let intento = 1; intento <= intentos; intento++) {
    try {
      return { origen: "servidor", usuarios: await pedirServidor() };
    } catch {
      if (intento < intentos) await esperar(PAUSA_ENTRE_INTENTOS_MS);
    }
  }
  return { origen: "local", usuarios: await listarLocales() };
}
