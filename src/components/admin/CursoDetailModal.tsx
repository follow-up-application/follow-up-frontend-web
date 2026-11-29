import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Edit2,
  GraduationCap,
  Layers,
  Loader2,
  School,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { getMateriasByCursoDivisionTurno } from '@/services/cursoDivisionTurnoService';
import { getDocentes, type DocenteApi } from '@/services/docenteService';
import type { CursoDivisionTurno } from '@/types/cursoDivisionTurno';
import type { Materia } from '@/types/materia';

interface CursoDetailModalProps {
  curso: (CursoDivisionTurno & { activo?: boolean }) | null;
  isOpen: boolean;
  onClose: () => void;
  onEditar?: (curso: CursoDivisionTurno) => void;
  onToggleInhabilitar?: (curso: CursoDivisionTurno) => void;
  inhabilitando?: boolean;
}

export default function CursoDetailModal({
  curso,
  isOpen,
  onClose,
  onEditar,
  onToggleInhabilitar,
  inhabilitando = false,
}: CursoDetailModalProps) {
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [docentesMap, setDocentesMap] = useState<Map<string, string>>(new Map());
  const [cargandoMaterias, setCargandoMaterias] = useState(false);
  const [errorMaterias, setErrorMaterias] = useState('');
  const [pestaña, setPestaña] = useState<'info' | 'materias'>('info');

  useEffect(() => {
    if (!isOpen || !curso) {
      setMaterias([]);
      setErrorMaterias('');
      return;
    }

    setCargandoMaterias(true);
    setErrorMaterias('');

    Promise.all([
      getMateriasByCursoDivisionTurno(curso.id).catch(() => [] as Materia[]),
      getDocentes().catch(() => [] as DocenteApi[]),
    ])
      .then(([materiasData, docentesData]) => {
        const docMap = new Map<string, string>();
        for (const d of docentesData) {
          docMap.set(String(d.id), `Prof. ${d.first_name} ${d.last_name}`);
        }
        setDocentesMap(docMap);
        setMaterias(materiasData);
      })
      .catch(() => {
        setErrorMaterias('No se pudieron cargar las materias asignadas a este curso.');
      })
      .finally(() => {
        setCargandoMaterias(false);
      });
  }, [isOpen, curso]);

  if (!isOpen || !curso) return null;

  const esActivo = curso.activo !== false;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral/60 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="curso-modal-title"
    >
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl flex flex-col max-h-[90vh]">
        {/* Encabezado */}
        <div className="relative border-b border-border/50 bg-linear-to-r from-primary/10 via-primary/5 to-transparent px-6 py-6">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 rounded-full p-2 text-secondary hover:bg-black/5 hover:text-neutral transition"
            aria-label="Cerrar modal"
          >
            <X className="size-5" />
          </button>

          <div className="flex items-center gap-4">
            <div className="grid size-14 place-items-center rounded-2xl bg-primary text-white shadow-md shadow-primary/20">
              <GraduationCap className="size-8" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="curso-modal-title" className="text-xl font-black text-neutral">
                  {curso.curso}° "{curso.division}"
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    esActivo ? 'bg-success/15 text-success' : 'bg-error/15 text-error'
                  }`}
                >
                  {esActivo ? (
                    <>
                      <CheckCircle2 className="size-3.5" /> Activo
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="size-3.5" /> Inhabilitado
                    </>
                  )}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                  <Clock className="size-3" /> Turno {curso.turno}
                </span>
              </div>
              <p className="text-sm font-medium text-secondary mt-0.5">
                Código institucional #{curso.id} · Capacidad máxima: {curso.capacidad_maxima} alumnos
              </p>
            </div>
          </div>

          {/* Navegación por pestañas */}
          <div className="flex gap-2 mt-6 -mb-6 border-b border-border/60">
            <button
              type="button"
              onClick={() => setPestaña('info')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-bold border-b-2 transition ${
                pestaña === 'info'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-secondary hover:text-neutral'
              }`}
            >
              <Layers className="size-4" /> Información General
            </button>
            <button
              type="button"
              onClick={() => setPestaña('materias')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-bold border-b-2 transition ${
                pestaña === 'materias'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-secondary hover:text-neutral'
              }`}
            >
              <BookOpen className="size-4" /> Materias del Curso {!cargandoMaterias ? `(${materias.length})` : ''}
            </button>
          </div>
        </div>

        {/* Contenido scrolleable */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {pestaña === 'info' ? (
            <div className="space-y-6">
              {/* Grid de Datos Técnicos */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-secondary mb-3">
                  Parámetros Académicos
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border/60 bg-surface/40 p-4">
                    <p className="text-xs font-semibold text-secondary">Grado / Año</p>
                    <p className="mt-1 text-base font-bold text-neutral">
                      {curso.curso}° Grado / Año
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-surface/40 p-4">
                    <p className="text-xs font-semibold text-secondary">División / Letra</p>
                    <p className="mt-1 text-base font-bold text-neutral">
                      División "{curso.division}"
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-surface/40 p-4">
                    <p className="text-xs font-semibold text-secondary">Turno Asignado</p>
                    <p className="mt-1 text-base font-bold text-neutral">
                      {curso.turno}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-surface/40 p-4">
                    <p className="text-xs font-semibold text-secondary">Capacidad Máxima</p>
                    <p className="mt-1 text-base font-bold text-neutral flex items-center gap-1.5">
                      <Users className="size-4 text-primary" /> {curso.capacidad_maxima} alumnos
                    </p>
                  </div>
                </div>
              </div>

              {/* Información institucional / Resumen */}
              <div className="rounded-xl border border-border/60 bg-primary/5 p-4 flex items-start gap-3">
                <Shield className="size-5 text-primary shrink-0 mt-0.5" />
                <div className="text-xs text-secondary leading-relaxed">
                  <p className="font-bold text-neutral">Gestión de Cursos y Divisiones</p>
                  <p className="mt-0.5">
                    Este curso/división se utiliza como referencia organizativa para vincular inscripciones de alumnos y materias académicas del ciclo lectivo.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-secondary">
                  Materias Dictadas en este Curso ({materias.length})
                </h3>
                {cargandoMaterias && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-secondary">
                    <Loader2 className="size-3.5 animate-spin text-primary" /> Actualizando...
                  </span>
                )}
              </div>

              {errorMaterias && (
                <div className="rounded-xl border border-error/30 bg-error/10 p-3 text-xs text-error font-medium">
                  {errorMaterias}
                </div>
              )}

              {cargandoMaterias && materias.length === 0 ? (
                <div className="py-12 text-center">
                  <Loader2 className="size-8 animate-spin mx-auto text-primary" />
                  <p className="mt-2 text-sm text-secondary">Cargando asignaturas...</p>
                </div>
              ) : materias.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border py-10 px-4 text-center">
                  <BookOpen className="size-10 mx-auto text-secondary/40" />
                  <p className="mt-3 text-sm font-bold text-neutral">No hay materias asignadas</p>
                  <p className="mt-1 text-xs text-secondary max-w-sm mx-auto">
                    Aún no se registraron asignaturas vinculadas a este curso y división.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {materias.map((mat) => (
                    <li
                      key={mat.id}
                      className="rounded-xl border border-border/70 bg-white p-4 shadow-2xs hover:border-primary/40 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-neutral text-sm">{mat.nombre}</p>
                          <span className="rounded-md bg-surface px-2 py-0.5 text-[11px] font-semibold text-secondary">
                            #{mat.id}
                          </span>
                        </div>
                        <p className="text-xs text-secondary mt-1 flex items-center gap-1.5">
                          <School className="size-3.5 text-primary" />
                          {docentesMap.get(String(mat.docente_id)) ?? 'Docente a designar'}
                        </p>
                        {mat.descripcion && (
                          <p className="text-xs text-secondary/80 mt-1 line-clamp-1 italic">
                            "{mat.descripcion}"
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-secondary">
                          <Clock className="size-3" /> {mat.turno ? `Turno ${mat.turno}` : 'Regular'}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Pie de acción */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 bg-surface/30 px-6 py-4">
          <div className="flex items-center gap-2">
            {onToggleInhabilitar && (
              <button
                type="button"
                disabled={inhabilitando}
                onClick={() => onToggleInhabilitar(curso)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                  esActivo
                    ? 'border border-error/30 text-error hover:bg-error/10'
                    : 'border border-success/30 text-success hover:bg-success/10'
                }`}
              >
                {inhabilitando ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : esActivo ? (
                  <AlertTriangle className="size-3.5" />
                ) : (
                  <CheckCircle2 className="size-3.5" />
                )}
                {esActivo ? 'Inhabilitar Curso' : 'Reactivar Curso'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border px-4 py-2 text-xs font-bold text-neutral hover:bg-surface transition cursor-pointer"
            >
              Cerrar
            </button>
            {onEditar && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditar(curso);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-primary-dark transition cursor-pointer"
              >
                <Edit2 className="size-3.5" /> Editar Curso
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
