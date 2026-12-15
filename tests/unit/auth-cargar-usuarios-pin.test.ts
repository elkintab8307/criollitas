import { describe, expect, it, vi } from "vitest";
import { cargarUsuariosPin } from "@/lib/auth/cargarUsuariosPin";

const SERVIDOR = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];
const LOCALES = [{ id: "a" }];
const sinEspera = () => Promise.resolve();

describe("cargarUsuariosPin", () => {
  it("devuelve la lista del servidor cuando responde a la primera", async () => {
    const pedirServidor = vi.fn().mockResolvedValue(SERVIDOR);
    const listarLocales = vi.fn().mockResolvedValue(LOCALES);
    const r = await cargarUsuariosPin({ pedirServidor, listarLocales, esperar: sinEspera });
    expect(r).toEqual({ origen: "servidor", usuarios: SERVIDOR });
    expect(pedirServidor).toHaveBeenCalledTimes(1);
    expect(listarLocales).not.toHaveBeenCalled();
  });

  it("reintenta ante un fallo momentáneo antes de caer a la lista local", async () => {
    const pedirServidor = vi
      .fn()
      .mockRejectedValueOnce(new Error("red"))
      .mockResolvedValueOnce(SERVIDOR);
    const listarLocales = vi.fn().mockResolvedValue(LOCALES);
    const r = await cargarUsuariosPin({ pedirServidor, listarLocales, esperar: sinEspera });
    expect(r).toEqual({ origen: "servidor", usuarios: SERVIDOR });
    expect(pedirServidor).toHaveBeenCalledTimes(2);
    expect(listarLocales).not.toHaveBeenCalled();
  });

  it("cae a la lista local marcándola como tal si el servidor falla en todos los intentos", async () => {
    const pedirServidor = vi.fn().mockRejectedValue(new Error("red"));
    const listarLocales = vi.fn().mockResolvedValue(LOCALES);
    const r = await cargarUsuariosPin({
      pedirServidor,
      listarLocales,
      intentos: 3,
      esperar: sinEspera,
    });
    expect(r).toEqual({ origen: "local", usuarios: LOCALES });
    expect(pedirServidor).toHaveBeenCalledTimes(3);
  });
});
