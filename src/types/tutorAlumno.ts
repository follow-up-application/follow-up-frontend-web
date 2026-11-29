export type Parentesco = 'padre' | 'madre' | 'otra';

export interface CreateTutorAlumnoPayload {
  alumno_id: string;
  tutor_id: string;
  relationship: Parentesco;
  otra_relacion?: string;
}

export interface TutorAlumnoResponse {
  id: string;
  alumno_id: string;
  tutor_id: string;
  relationship: Parentesco;
  otra_relacion?: string | null;
  codigo_institucional: string;
}

export interface TutorVinculado {
  id: string; // ID del tutor
  first_name: string;
  last_name: string;
  dni: number;
  telephone?: string;
  email?: string;
  vinculo_id?: string;
  relationship?: Parentesco;
  otra_relacion?: string | null;
  codigo_institucional?: string;
  activo?: boolean;
}

export interface VinculoCompleto {
  id: string; // ID del vínculo
  alumno_id: string;
  alumno_nombre: string;
  alumno_dni: number;
  alumno_curso: string;
  tutor_id: string;
  tutor_nombre: string;
  tutor_dni: number;
  tutor_telefono?: string;
  tutor_email?: string;
  relationship: Parentesco;
  otra_relacion?: string | null;
  codigo_institucional: string;
  activo: boolean;
}
