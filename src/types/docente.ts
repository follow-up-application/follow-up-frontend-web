import type { Materia } from './materia';

export interface DocenteApi {
  id: string;
  first_name: string;
  last_name: string;
  dni: number;
  telephone?: string;
  username: string;
  fecha_ingreso?: string;
  role?: string;
  activo?: boolean;
}

export interface CreateDocentePayload {
  first_name: string;
  last_name: string;
  dni: number;
  telephone: string;
  fecha_ingreso: string;
  curso_division_turno_id: number;
}

export interface UpdateDocentePayload {
  first_name?: string;
  last_name?: string;
  dni?: number;
  telephone?: string;
  fecha_ingreso?: string;
  curso_division_turno_id?: number;
}

export interface DocenteMateria extends Materia {
  alumnos_count?: number;
  horario?: string;
}
