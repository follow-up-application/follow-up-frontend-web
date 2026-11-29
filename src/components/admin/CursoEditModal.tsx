import {
  AlertCircle,
  Check,
  Clock,
  Edit2,
  GraduationCap,
  Loader2,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { DIVISIONES_CURSO, GRADOS, TURNOS } from '@/data/admin';
import { ApiError } from '@/services/apiClient';
import { updateCursoDivisionTurno } from '@/services/cursoDivisionTurnoService';
import type { CursoDivisionTurno, UpdateCursoDivisionTurnoRequest } from '@/types/cursoDivisionTurno';

interface CursoEditModalProps {
  curso: CursoDivisionTurno | null;
  isOpen: boolean;
  onClose: () => void;
  onCursoActualizado: (curso: CursoDivisionTurno) => void;
}

export default function CursoEditModal({
  curso,
  isOpen,
  onClose,
  onCursoActualizado,
}: CursoEditModalProps) {
  const [grado, setGrado] = useState('');
  const [division, setDivision] = useState('');
  const [turno, setTurno] = useState('');
  const [capacidad, setCapacidad] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !curso) return;

    setGrado(String(curso.curso));
    setDivision(curso.division);
    setTurno(curso.turno);
    setCapacidad(String(curso.capacidad_maxima));
    setError('');
  }, [isOpen, curso]);

  if (!isOpen || !curso) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    // Validaciones
    if (!grado) {
      setError('Por favor, seleccioná un año/grado.');
      return;
    }

    if (!division.trim()) {
      setError('Por favor, seleccioná una división (A-Z).');
      return;
    }

    if (!turno) {
      setError('Por favor, seleccioná un turno (Mañana o Tarde).');
      return;
    }

    const capNum = Number(capacidad);
    if (!capacidad || isNaN(capNum) || capNum < 1 || capNum > 200) {
      setError('La capacidad máxima debe ser un número entero entre 1 y 200.');
      return;
    }

    const payload: UpdateCursoDivisionTurnoRequest = {
      curso: Number(grado),
      division: division.trim().toUpperCase(),
      turno,
      capacidad_maxima: capNum,
    };

    setLoading(true);

    try {
      const actualizado = await updateCursoDivisionTurno(curso.id, payload);
      onCursoActualizado(actualizado);
      onClose();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setError('Ya existe un curso registrado con el mismo grado, división y turno.');
        } else {
          setError(err.message || 'Error al actualizar el curso.');
        }
      } else {
        setError('Ocurrió un error inesperado al actualizar el curso.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral/60 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-curso-modal-title"
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl flex flex-col">
        {/* Encabezado */}
        <div className="relative border-b border-border/50 bg-linear-to-r from-primary/10 via-primary/5 to-transparent px-6 py-5">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 rounded-full p-2 text-secondary hover:bg-black/5 hover:text-neutral transition cursor-pointer"
            aria-label="Cerrar modal"
          >
            <X className="size-5" />
          </button>

          <div className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-xl bg-primary text-white shadow-md shadow-primary/20">
              <Edit2 className="size-5" />
            </div>
            <div>
              <h2 id="edit-curso-modal-title" className="text-lg font-black text-neutral">
                Editar Curso / División
              </h2>
              <p className="text-xs text-secondary mt-0.5">
                Código institucional #{curso.id} · Modificación de parámetros académicos
              </p>
            </div>
          </div>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-error/30 bg-error/10 p-3.5 text-xs text-error font-medium">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Grado / Año */}
            <div>
              <label htmlFor="curso-grado" className="block text-xs font-bold text-neutral mb-1.5">
                Año / Grado <span className="text-error">*</span>
              </label>
              <div className="relative">
                <GraduationCap className="absolute left-3 top-2.5 size-4 text-secondary/60 pointer-events-none" />
                <select
                  id="curso-grado"
                  value={grado}
                  onChange={(e) => setGrado(e.target.value)}
                  className="w-full rounded-xl border border-border bg-white pl-9 pr-3 py-2 text-sm text-neutral font-medium focus:border-primary focus:outline-hidden transition"
                  disabled={loading}
                >
                  <option value="">Seleccionar año...</option>
                  {GRADOS.filter((g) => Number(g.value) <= 7).map((g) => (
                    <option key={g.value} value={g.value}>
                      {g.label}° Año
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* División */}
            <div>
              <label htmlFor="curso-division" className="block text-xs font-bold text-neutral mb-1.5">
                División <span className="text-error">*</span>
              </label>
              <select
                id="curso-division"
                value={division}
                onChange={(e) => setDivision(e.target.value)}
                className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm text-neutral font-medium focus:border-primary focus:outline-hidden transition"
                disabled={loading}
              >
                <option value="">Seleccionar división...</option>
                {DIVISIONES_CURSO.map((d) => (
                  <option key={d.value} value={d.value}>
                    División "{d.label}"
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Turno */}
            <div>
              <label htmlFor="curso-turno" className="block text-xs font-bold text-neutral mb-1.5">
                Turno <span className="text-error">*</span>
              </label>
              <div className="relative">
                <Clock className="absolute left-3 top-2.5 size-4 text-secondary/60 pointer-events-none" />
                <select
                  id="curso-turno"
                  value={turno}
                  onChange={(e) => setTurno(e.target.value)}
                  className="w-full rounded-xl border border-border bg-white pl-9 pr-3 py-2 text-sm text-neutral font-medium focus:border-primary focus:outline-hidden transition"
                  disabled={loading}
                >
                  <option value="">Seleccionar turno...</option>
                  {TURNOS.map((t) => (
                    <option key={t.value} value={t.value}>
                      Turno {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Capacidad Máxima */}
            <div>
              <label htmlFor="curso-capacidad" className="block text-xs font-bold text-neutral mb-1.5">
                Capacidad Máxima <span className="text-error">*</span>
              </label>
              <div className="relative">
                <Users className="absolute left-3 top-2.5 size-4 text-secondary/60 pointer-events-none" />
                <input
                  id="curso-capacidad"
                  type="number"
                  min="1"
                  max="200"
                  value={capacidad}
                  onChange={(e) => setCapacidad(e.target.value)}
                  placeholder="Ej: 35"
                  className="w-full rounded-xl border border-border bg-white pl-9 pr-3 py-2 text-sm text-neutral font-medium focus:border-primary focus:outline-hidden transition"
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          {/* Pie de acciones */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border/50">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-border px-4 py-2 text-xs font-bold text-neutral hover:bg-surface transition cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-primary-dark transition cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Guardando...
                </>
              ) : (
                <>
                  <Check className="size-4" /> Guardar Cambios
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
