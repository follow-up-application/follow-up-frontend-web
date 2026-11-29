import { api } from './apiClient';
import type {
  CreateTutorAlumnoPayload,
  TutorAlumnoResponse,
  TutorVinculado,
} from '@/types/tutorAlumno';
import type { AlumnoApi } from '@/types/alumno';

/**
 * POST /tutor-alumno — Crear un nuevo vínculo entre un tutor y un alumno (Admin).
 * Retorna el vínculo creado junto con el código institucional.
 */
export async function crearVinculoTutorAlumno(
  payload: CreateTutorAlumnoPayload,
): Promise<TutorAlumnoResponse> {
  return api.post<TutorAlumnoResponse>('/tutor-alumno', payload);
}

/**
 * PATCH /tutor-alumno/{id}/inhabilitar — Inhabilita lógicamente el vínculo (Admin).
 */
export async function inhabilitarVinculo(id: string): Promise<void> {
  await api.patch<void>(`/tutor-alumno/${encodeURIComponent(id)}/inhabilitar`);
}

/**
 * PATCH /tutor-alumno/{id}/habilitar — Reactiva un vínculo inhabilitado (Admin).
 */
export async function habilitarVinculo(id: string): Promise<void> {
  await api.patch<void>(`/tutor-alumno/${encodeURIComponent(id)}/habilitar`);
}

/**
 * GET /alumnos/{id}/tutores — Consulta los tutores vinculados a un alumno (Admin, Tutor, Alumno).
 */
export async function getTutoresByAlumno(
  alumnoId: string,
  signal?: AbortSignal,
): Promise<TutorVinculado[]> {
  return api.get<TutorVinculado[]>(`/alumnos/${encodeURIComponent(alumnoId)}/tutores`, {
    signal,
  });
}

/**
 * GET /tutores/{id}/alumnos — Consulta los alumnos vinculados a un tutor (Admin, Tutor).
 */
export async function getAlumnosByTutor(
  tutorId: string,
  signal?: AbortSignal,
): Promise<AlumnoApi[]> {
  return api.get<AlumnoApi[]>(`/tutores/${encodeURIComponent(tutorId)}/alumnos`, {
    signal,
  });
}
