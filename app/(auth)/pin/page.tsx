"use client";

import { useCallback, useEffect, useState } from "react";
import { PinPad, type UsuarioPin } from "@/components/auth/PinPad";
import { ClayButton } from "@/components/ui/ClayButton";
import { cargarUsuariosPin } from "@/lib/auth/cargarUsuariosPin";
import { SEDE_DEFAULT_ID } from "@/lib/auth/roles";
import { listarIdentidades } from "@/lib/offline/identidad";

const SEDE_ID = process.env.NEXT_PUBLIC_SEDE_ID ?? SEDE_DEFAULT_ID;

async function pedirUsuariosServidor(): Promise<UsuarioPin[]> {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/login-pin/usuarios?sede_id=${SEDE_ID}`,
    { cache: "no-store", headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! } },
  );
  if (!res.ok) throw new Error("respuesta no ok");
  return res.json();
}

// Sin conexión: lista cacheada localmente -- solo contiene Cajera/Admin,
// los únicos roles con respaldo offline (Bloque J2).
async function listarUsuariosLocales(): Promise<UsuarioPin[]> {
  const identidades = await listarIdentidades();
  return identidades.map((i) => ({
    id: i.usuarioId,
    nombre: i.nombre,
    avatar_url: null,
    rol: i.rol,
  }));
}

export default function PinPage() {
  const [usuarios, setUsuarios] = useState<UsuarioPin[]>([]);
  const [listaParcial, setListaParcial] = useState(false);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async (cancelado: () => boolean) => {
    setCargando(true);
    const resultado = await cargarUsuariosPin({
      pedirServidor: pedirUsuariosServidor,
      listarLocales: listarUsuariosLocales,
    });
    if (cancelado()) return;
    setUsuarios(resultado.usuarios);
    setListaParcial(resultado.origen === "local");
    setCargando(false);
  }, []);

  useEffect(() => {
    let cancelado = false;
    cargar(() => cancelado);
    return () => {
      cancelado = true;
    };
  }, [cargar]);

  if (cargando) return null;

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
      {listaParcial && (
        <div
          role="status"
          className="flex w-full max-w-md flex-col items-center gap-3 rounded-clay-md bg-brand-mostaza p-4 text-center text-brand-chocolate shadow-clay-sm"
        >
          <p className="text-base font-medium">
            No pudimos conectarnos. Solo aparecen los perfiles guardados en este equipo.
          </p>
          <ClayButton variant="secondary" size="sm" onClick={() => cargar(() => false)}>
            Reintentar
          </ClayButton>
        </div>
      )}
      <PinPad usuarios={usuarios} />
    </main>
  );
}
