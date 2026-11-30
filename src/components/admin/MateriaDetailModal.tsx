import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Edit2,
  GraduationCap,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  School,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Alert, Button } from '@/components/ui';
import { PALETA_AVATARES } from '@/data/admin';
import type { DocenteApi } from '@/services/docenteService';
import { getInscripcionesByMateria } from '@/services/inscripcionService';
import { getMateria } from '@/services/materiaService';
import type { CursoDivisionTurno } from '@/types/cursoDivisionTurno';
import type { Inscripcion } from '@/types/inscripcion';
import type { Materia } from '@/types/materia';
import { iniciales } from '@/utils/session';

interface MateriaDetailModalProps {
  materiaId: number | null;
  materiaFallback?: Materia | null;
  docentes: DocenteApi[];
  cursos: CursoDivisionTurno[];
  isOpen: boolean;
  onClose: () => void;
  onEdit: (materia: Materia) => void;
  onToggleInhabilitar: (materia: Materia) => void;
}

export default function MateriaDetailModal({
  materiaId,
  materiaFallback,
  docentes,
  cursos,
  isOpen,
  onClose,
  onEdit,
  onToggleInhabilitar,
}: MateriaDetailModalProps) {
  const [materia, setMateria] = useState<Materia | null>(materiaFallback || null);
  const [inscripciones, setInscripciones] = useState<Inscripcion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !materiaId) {
      setMateria(null);
      setInscripciones([]);
      setError('');
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError('');

    // Obtener detalle de materia (GET /materias/{id}) e inscripciones vinculadas
    Promise.all([
      getMateria(materiaId),
      getInscripcionesByMateria(materiaId).catch(() => [] as Inscripcion[]),
    ])
      .then(([materiaData, inscripcionesData]) => {
        if (!isMounted) return;
        setMateria({
          ...materiaData,
          activo: materiaFallback?.activo !== undefined ? materiaFallback.activo : true,
        });
        setInscripciones(inscripcionesData);
      })
      .catch(() => {
        if (!isMounted) return;
        if (materiaFallback) {
          setMateria(materiaFallback);
        } else {
          setError('No se pudo cargar la información detallada de la materia.');
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, materiaId, materiaFallback]);

  if (!isOpen) return null;

  const mat = materia || materiaFallback;
  const esActiva = mat?.activo !== false;

  const docente = docentes.find((d) => String(d.id) === String(mat?.docente_id));
  const docenteNombre = docente
    ? `Prof. ${docente.first_name} ${docente.last_name}`
    : 'Docente no asignado';

  const cursoEncontrado = cursos.find((c) => c.id === mat?.curso_division_turno_id);
  const cursoLabel = mat?.curso_division
    ? mat.curso_division
    : cursoEncontrado
      ? `${cursoEncontrado.curso}° "${cursoEncontrado.division}" — Turno ${cursoEncontrado.turno}`
      : `Curso #${mat?.curso_division_turno_id || ''}`;

  const turnoLabel = mat?.turno || cursoEncontrado?.turno || 'No especificado';

  // Desglose de inscripciones
  const aprobadas = inscripciones.filter((i) => i.estado === 'aprobado').length;
  const pendientes = inscripciones.filter((i) => i.estado === 'pendiente').length;
  const rechazadas = inscripciones.filter((i) => i.estado === 'rechazado').length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-materia-detail-title"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl border border-border/50 animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/50 px-6 py-4 bg-surface/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BookOpen className="size-5" aria-hidden />
            </div>
            <div>
              <h3 id="modal-materia-detail-title" className="text-base font-bold text-neutral">
                Ficha Curricular de Materia
              </h3>
              <p className="text-xs text-secondary">
                Información académica, docente a cargo e inscripciones
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-secondary hover:bg-surface hover:text-neutral transition-colors cursor-pointer"
            aria-label="Cerrar modal"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {loading && !mat ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-secondary">
              <Loader2 className="size-8 animate-spin text-primary" />
              <p className="text-sm">Cargando datos de la materia...</p>
            </div>
          ) : error && !mat ? (
            <div className="space-y-4">
              <Alert message={error} />
              <div className="flex justify-center">
                <Button
                  title="Reintentar"
                  onClick={() => {
                    if (materiaId) {
                      setLoading(true);
                      setError('');
                      getMateria(materiaId)
                        .then((d) => setMateria(d))
                        .catch(() => setError('Error al recargar la materia'))
                        .finally(() => setLoading(false));
                    }
                  }}
                  icon={<RefreshCw className="size-4" />}
                />
              </div>
            </div>
          ) : mat ? (
            <>
              {/* Banner Principal */}
              <div className="flex items-start gap-4 p-4 rounded-xl border border-border/50 bg-surface/40">
                <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-white shadow-sm font-bold text-xl">
                  <BookOpen className="size-7" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-lg font-bold text-neutral truncate">{mat.nombre}</h4>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        esActiva
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {esActiva ? 'Activa' : 'Inhabilitada'}
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-center gap-3 text-xs text-secondary flex-wrap">
                    <span className="flex items-center gap-1">
                      <GraduationCap className="size-3.5 text-primary" />
                      <strong className="text-neutral">{cursoLabel}</strong>
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="size-3.5 text-primary" />
                      <span>Turno {turnoLabel}</span>
                    </span>
                    <span>•</span>
                    <span className="font-mono text-[11px] text-outline">ID #{mat.id}</span>
                  </div>
                </div>
              </div>

              {/* Ficha de Docente Asignado */}
              <div className="rounded-xl border border-border/50 p-4 space-y-3 bg-white">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-secondary uppercase tracking-wider flex items-center gap-1.5">
                    <School className="size-3.5 text-primary" />
                    Docente a Cargo
                  </span>
                  {docente ? (
                    <span className="badge bg-primary/10 text-primary text-xs">
                      Titular Asignado
                    </span>
                  ) : (
                    <span className="badge bg-amber-50 text-amber-700 border border-amber-200 text-xs">
                      Sin Docente
                    </span>
                  )}
                </div>

                {docente ? (
                  <div className="flex items-center gap-3.5 pt-1">
                    <div
                      className="flex size-11 shrink-0 items-center justify-center rounded-full font-bold text-sm text-white shadow-xs"
                      style={{
                        backgroundColor:
                          PALETA_AVATARES[
                            Math.abs(docente.first_name.charCodeAt(0) || 0) % PALETA_AVATARES.length
                          ],
                      }}
                    >
                      {iniciales(docente)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-neutral truncate">{docenteNombre}</p>
                      <div className="flex items-center gap-3 text-xs text-secondary flex-wrap">
                        <span className="flex items-center gap-1 truncate">
                          <Mail className="size-3 shrink-0 text-outline" />
                          <span className="truncate">@{docente.username}</span>
                        </span>
                        {docente.telephone ? (
                          <span className="flex items-center gap-1">
                            <Phone className="size-3 shrink-0 text-outline" />
                            <span>{docente.telephone}</span>
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 p-3 rounded-lg border border-amber-200">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>No hay un docente vinculado actualmente a esta materia.</span>
                  </div>
                )}
              </div>

              {/* Descripción / Programa */}
              <div className="rounded-xl border border-border/50 p-4 space-y-2 bg-white">
                <span className="text-xs font-semibold text-secondary uppercase tracking-wider block">
                  Descripción / Programa Curricular
                </span>
                <p className="text-xs sm:text-sm text-neutral leading-relaxed bg-surface/50 p-3 rounded-lg border border-border/40 whitespace-pre-wrap">
                  {mat.descripcion || 'Sin descripción adicional registrada para esta materia.'}
                </p>
              </div>

              {/* Métricas de Alumnos Inscriptos */}
              <div className="rounded-xl border border-border/50 p-4 space-y-3 bg-white">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-secondary uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="size-3.5 text-primary" />
                    Inscripciones de Alumnos
                  </span>
                  <span className="text-xs font-bold text-neutral">
                    {inscripciones.length} alumno{inscripciones.length === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                  <div className="p-2.5 rounded-lg border border-emerald-100 bg-emerald-50/60">
                    <p className="text-[11px] font-medium text-emerald-700 flex items-center justify-center gap-1">
                      <CheckCircle2 className="size-3" />
                      Aprobadas
                    </p>
                    <p className="text-lg font-bold text-emerald-900 mt-0.5">{aprobadas}</p>
                  </div>
                  <div className="p-2.5 rounded-lg border border-amber-100 bg-amber-50/60">
                    <p className="text-[11px] font-medium text-amber-700 flex items-center justify-center gap-1">
                      <Clock className="size-3" />
                      Pendientes
                    </p>
                    <p className="text-lg font-bold text-amber-900 mt-0.5">{pendientes}</p>
                  </div>
                  <div className="p-2.5 rounded-lg border border-rose-100 bg-rose-50/60">
                    <p className="text-[11px] font-medium text-rose-700 flex items-center justify-center gap-1">
                      <XCircle className="size-3" />
                      Rechazadas
                    </p>
                    <p className="text-lg font-bold text-rose-900 mt-0.5">{rechazadas}</p>
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </div>

        {/* Footer */}
        {mat ? (
          <div className="flex items-center justify-between border-t border-border/50 px-6 py-4 bg-surface/50 shrink-0 gap-3">
            <button
              type="button"
              onClick={() => onToggleInhabilitar(mat)}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                esActiva
                  ? 'border border-rose-300 text-rose-700 hover:bg-rose-50'
                  : 'border border-emerald-300 text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <Trash2 className="size-3.5" />
              {esActiva ? 'Inhabilitar Materia' : 'Habilitar Materia'}
            </button>

            <div className="flex items-center gap-2">
              <Button
                title="Editar Materia"
                variant="outline"
                icon={<Edit2 className="size-3.5" />}
                onClick={() => {
                  onClose();
                  onEdit(mat);
                }}
              />
              <Button title="Cerrar" onClick={onClose} />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
