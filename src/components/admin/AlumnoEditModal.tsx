import {
  AlertCircle,
  Calendar,
  Check,
  Edit2,
  GraduationCap,
  IdCard,
  Loader2,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { updateAlumno } from '@/services/alumnoService';
import { ApiError } from '@/services/apiClient';
import type { AlumnoApi, CursoDivisionTurno, UpdateAlumnoRequest } from '@/types/alumno';

interface AlumnoEditModalProps {
  alumno: AlumnoApi | null;
  isOpen: boolean;
  onClose: () => void;
  onAlumnoActualizado: (alumno: AlumnoApi) => void;
  cursos: CursoDivisionTurno[];
}

export default function AlumnoEditModal({
  alumno,
  isOpen,
  onClose,
  onAlumnoActualizado,
  cursos,
}: AlumnoEditModalProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dni, setDni] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [cursoId, setCursoId] = useState<number | ''>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !alumno) return;

    setFirstName(alumno.first_name || '');
    setLastName(alumno.last_name || '');
    setDni(alumno.dni ? String(alumno.dni) : '');

    // Formatear fecha para el input type="date" (YYYY-MM-DD)
    if (alumno.fecha_nacimiento) {
      if (/^\d{2}\/\d{2}\/\d{4}$/.test(alumno.fecha_nacimiento)) {
        const [d, m, y] = alumno.fecha_nacimiento.split('/');
        setFechaNacimiento(`${y}-${m}-${d}`);
      } else if (/^\d{4}-\d{2}-\d{2}$/.test(alumno.fecha_nacimiento)) {
        setFechaNacimiento(alumno.fecha_nacimiento);
      } else {
        setFechaNacimiento('');
      }
    } else {
      setFechaNacimiento('');
    }

    if (alumno.curso_division_turno_id) {
      setCursoId(alumno.curso_division_turno_id);
    } else {
      // Intentar encontrar el curso por matching de curso_division si no viene el id directo
      const match = cursos.find(
        (c) =>
          alumno.curso_division.toLowerCase().includes(`${c.curso}`) &&
          alumno.curso_division.toLowerCase().includes(c.division.toLowerCase()),
      );
      setCursoId(match ? match.id : '');
    }

    setError('');
  }, [isOpen, alumno, cursos]);

  if (!isOpen || !alumno) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!firstName.trim() || !lastName.trim()) {
      setError('El nombre y el apellido son obligatorios.');
      return;
    }

    if (dni.trim() && !/^\d{7,8}$/.test(dni.trim())) {
      setError('El DNI debe tener entre 7 y 8 números.');
      return;
    }

    setLoading(true);

    const payload: UpdateAlumnoRequest = {};
    if (firstName.trim() !== alumno.first_name) payload.first_name = firstName.trim();
    if (lastName.trim() !== alumno.last_name) payload.last_name = lastName.trim();
    if (dni.trim() && Number(dni.trim()) !== alumno.dni) payload.dni = Number(dni.trim());

    if (fechaNacimiento) {
      // Enviar formato dd/mm/yyyy esperado por FechaValida de Laravel
      const [y, m, d] = fechaNacimiento.split('-');
      if (y && m && d) {
        payload.fecha_nacimiento = `${d}/${m}/${y}`;
      }
    }

    if (cursoId && Number(cursoId) !== alumno.curso_division_turno_id) {
      payload.curso_division_turno_id = Number(cursoId);
    }

    // Si no cambió nada, cerrar
    if (Object.keys(payload).length === 0) {
      onClose();
      setLoading(false);
      return;
    }

    try {
      const updated = await updateAlumno(alumno.id, payload);
      onAlumnoActualizado(updated);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Ocurrió un error al actualizar los datos del alumno. Verificá los campos.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl border border-outline-variant animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-editar-alumno-title"
      >
        <div className="flex items-center justify-between border-b border-outline-variant/60 px-6 py-4 bg-surface-container-low">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Edit2 className="size-5" aria-hidden />
            </div>
            <div>
              <h3 id="modal-editar-alumno-title" className="text-base font-semibold text-on-surface">
                Editar Datos del Alumno
              </h3>
              <p className="text-xs text-on-surface-variant">
                Legajo: {alumno.id}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
            aria-label="Cerrar modal"
          >
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="edit-first-name" className="block text-xs font-semibold text-on-surface">
                Nombre <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-on-surface-variant pointer-events-none" />
                <input
                  id="edit-first-name"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  disabled={loading}
                  className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-outline-variant bg-surface-container-lowest focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-last-name" className="block text-xs font-semibold text-on-surface">
                Apellido <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-on-surface-variant pointer-events-none" />
                <input
                  id="edit-last-name"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  disabled={loading}
                  className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-outline-variant bg-surface-container-lowest focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="edit-dni" className="block text-xs font-semibold text-on-surface">
                DNI <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <IdCard className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-on-surface-variant pointer-events-none" />
                <input
                  id="edit-dni"
                  type="text"
                  value={dni}
                  onChange={(e) => setDni(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  disabled={loading}
                  className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-outline-variant bg-surface-container-lowest focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-fecha" className="block text-xs font-semibold text-on-surface">
                Fecha de Nacimiento
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-on-surface-variant pointer-events-none" />
                <input
                  id="edit-fecha"
                  type="date"
                  value={fechaNacimiento}
                  onChange={(e) => setFechaNacimiento(e.target.value)}
                  disabled={loading}
                  className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-outline-variant bg-surface-container-lowest focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="edit-curso" className="block text-xs font-semibold text-on-surface">
              Curso / División / Turno <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-on-surface-variant pointer-events-none" />
              <select
                id="edit-curso"
                value={cursoId}
                onChange={(e) => setCursoId(e.target.value ? Number(e.target.value) : '')}
                disabled={loading}
                className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-outline-variant bg-surface-container-lowest focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
              >
                <option value="">Seleccioná un curso...</option>
                {cursos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.curso}° "{c.division}" — {c.turno} (Capacidad: {c.capacidad_maxima})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-outline-variant/60 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-medium text-on-surface-variant hover:bg-surface-container rounded-xl transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary/90 rounded-xl shadow-xs transition-colors disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              Guardar Cambios
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
