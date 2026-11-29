import { api } from './apiClient';
import type {
  CreateDocentePayload,
  DocenteApi,
  UpdateDocentePayload,
} from '@/types/docente';
import type { Materia } from '@/types/materia';

export type { DocenteApi, CreateDocentePayload, UpdateDocentePayload };

/** GET /docentes — Listado de todos los docentes */
export async function getDocentes(signal?: AbortSignal): Promise<DocenteApi[]> {
  return api.get<DocenteApi[]>('/docentes', { signal });
}

/** GET /docentes/{id} — Detalle de un docente específico */
export async function getDocente(
  id: string | number,
  signal?: AbortSignal,
): Promise<DocenteApi> {
  return api.get<DocenteApi>(`/docentes/${encodeURIComponent(String(id))}`, { signal });
}

/** POST /docentes — Crear un nuevo docente (Admin) */
export async function crearDocente(payload: CreateDocentePayload): Promise<DocenteApi> {
  return api.post<DocenteApi>('/docentes', payload);
}

/** PUT /docentes/{id} — Actualizar datos de un docente (Admin) */
export async function updateDocente(
  id: string | number,
  payload: UpdateDocentePayload,
): Promise<DocenteApi> {
  return api.put<DocenteApi>(`/docentes/${encodeURIComponent(String(id))}`, payload);
}

/** PATCH /docentes/{id}/inhabilitar — Inhabilitar docente (Admin) */
export async function inhabilitarDocente(id: string | number): Promise<void> {
  await api.patch<void>(`/docentes/${encodeURIComponent(String(id))}/inhabilitar`);
}

/** PATCH /docentes/{id}/habilitar — Reactivar docente (Admin) */
export async function habilitarDocente(id: string | number): Promise<void> {
  await api.patch<void>(`/docentes/${encodeURIComponent(String(id))}/habilitar`);
}

/** GET /docentes/{id}/materias — Materias a cargo del docente */
export async function getMateriasByDocente(
  docenteId: string | number,
  signal?: AbortSignal,
): Promise<Materia[]> {
  return api.get<Materia[]>(`/docentes/${encodeURIComponent(String(docenteId))}/materias`, { signal });
}
