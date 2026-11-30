import { BookOpen, ClipboardCheck, GraduationCap, HeartHandshake, School, ShieldCheck, Users } from 'lucide-react';

export const GRADOS = Array.from({ length: 9 }, (_, i) => ({
  value: String(i + 1),
  label: String(i + 1),
}));

export const DIVISIONES_CURSO = ['A', 'B', 'C', 'D', 'E'].map((value) => ({ value, label: value }));

export const DIVISIONES_DOCENTE = ['1', '2', '3', 'A', 'B', 'C', 'D', 'E'].map((value) => ({
  value,
  label: value,
}));

export const TURNOS = [
  { value: 'Mañana', label: 'Mañana' },
  { value: 'Tarde', label: 'Tarde' },
];

export const MATERIAS = [
  'Matemáticas',
  'Prácticas del Lenguaje',
  'Ciencias Naturales',
  'Ciencias Sociales',
  'Educación Física',
  'Inglés',
  'Arte',
].map((value) => ({ value, label: value }));

export const OPCIONES_PARENTESCO = [
  { value: 'padre', label: 'Padre' },
  { value: 'madre', label: 'Madre' },
  { value: 'otra', label: 'Otra' },
];

export const PALETA_AVATARES = ['#6750A4', '#B3261E', '#386A20', '#625B71', '#E65100'];

export const MODULOS_ADMIN = [
  {
    id: '1',
    titulo: 'Administradores',
    descripcion: 'Gestionar altas, edición, detalle e inhabilitación de administradores.',
    icon: ShieldCheck,
    to: '/admin/administradores',
    tone: 'primary' as const,
  },
  {
    id: '2',
    titulo: 'Directorio de Usuarios',
    descripcion: 'Directorio general de todas las cuentas y roles institucionales.',
    icon: Users,
    to: '/admin/usuarios',
    tone: 'primary' as const,
  },
  {
    id: '3',
    titulo: 'Alumnos',
    descripcion: 'Gestión integral de alumnos, datos académicos, altas y bajas.',
    icon: GraduationCap,
    to: '/admin/alumnos',
    tone: 'success' as const,
  },
  {
    id: '4',
    titulo: 'Docentes',
    descripcion: 'Gestionar el padrón docente, asignaciones y materias a cargo.',
    icon: School,
    to: '/admin/docentes',
    tone: 'warning' as const,
  },
  {
    id: '5',
    titulo: 'Tutores',
    descripcion: 'Gestionar el padrón de tutores y consultar alumnos vinculados.',
    icon: Users,
    to: '/admin/tutores',
    tone: 'primary' as const,
  },
  {
    id: '6',
    titulo: 'Vínculos Tutor-Alumno',
    descripcion: 'Consultar y administrar vínculos familiares, códigos institucionales e inhabilitaciones.',
    icon: HeartHandshake,
    to: '/admin/vinculos',
    tone: 'success' as const,
  },
  {
    id: '7',
    titulo: 'Cursos y Divisiones',
    descripcion: 'Consultar, editar, crear y organizar cursos, divisiones y turnos.',
    icon: GraduationCap,
    to: '/admin/cursos',
    tone: 'primary' as const,
  },
  {
    id: '8',
    titulo: 'Materias',
    descripcion: 'Consultar, registrar asignaciones, cursos, turnos y docentes titulares.',
    icon: BookOpen,
    to: '/admin/materias',
    tone: 'warning' as const,
  },
  {
    id: '9',
    titulo: 'Inscripciones',
    descripcion: 'Supervisar, aprobar y gestionar las solicitudes de inscripción a materias.',
    icon: ClipboardCheck,
    to: '/admin/inscripciones',
    tone: 'primary' as const,
  },
];
