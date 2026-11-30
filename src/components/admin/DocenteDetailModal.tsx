import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Edit2,
  GraduationCap,
  IdCard,
  Loader2,
  Phone,
  Shield,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { getCursosDivisionTurno } from '@/services/cursoDivisionTurnoService';
import { getDocente, getMateriasByDocente } from '@/services/docenteService';
import type { CursoDivisionTurno } from '@/types/cursoDivisionTurno';
import type { DocenteApi } from '@/types/docente';
import type { Materia } from '@/types/materia';
import { iniciales } from '@/utils/session';

interface DocenteDetailModalProps {
  docente: DocenteApi | null;
  isOpen: boolean;
  onClose: () => void;
  onEditar: (docente: DocenteApi) => void;
  onToggleInhabilitar: (docente: DocenteApi) => void;
  inhabilitando?: boolean;
}

function formatearDni(dni: number | string): string {
  return String(dni).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export default function DocenteDetailModal({
  docente,
  isOpen,
  onClose,
  onEditar,
  onToggleInhabilitar,
  inhabilitando = false,
}: DocenteDetailModalProps) {
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [cursosMap, setCursosMap] = useState<Map<number, string>>(new Map());
  const [cargandoMaterias, setCargandoMaterias] = useState(false);
  const [pestaña, setPestaña] = useState<'info' | 'materias'>('info');

  useEffect(() => {
    if (!isOpen || !docente) {
      setMaterias([]);
      return;
    }

    setCargandoMaterias(true);

    Promise.all([
      getMateriasByDocente(docente.id).catch(() => [] as Materia[]),
      getCursosDivisionTurno().catch(() => [] as CursoDivisionTurno[]),
      getDocente(docente.id).catch(() => null),
    ])
      .then(([materiasData, cursosData]) => {
        const map = new Map<number, string>();
        for (const c of cursosData) {
          map.set(c.id, `${c.curso}° "${c.division}" - ${c.turno}`);
        }
        setCursosMap(map);
        setMaterias(materiasData);
      })
      .finally(() => {
        setCargandoMaterias(false);
      });
  }, [isOpen, docente]);

  if (!isOpen || !docente) return null;

  const esActivo = docente.activo !== false;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-2xs" role="dialog" aria-modal="true">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl border border-outline-variant/60 flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header Ficha */}
        <div className="p-6 border-b border-outline-variant/60 bg-surface-container/30 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-white text-lg font-bold shadow-xs">
              {iniciales({
                first_name: docente.first_name,
                last_name: docente.last_name,
              })}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold text-on-surface truncate">
                  {docente.first_name} {docente.last_name}
                </h2>
                {esActivo ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 dark:bg-emerald-950/40 dark:text-emerald-400">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    Activo
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/60 dark:bg-rose-950/40 dark:text-rose-400">
                    <span className="size-1.5 rounded-full bg-rose-500" />
                    Inhabilitado
                  </span>
                )}
              </div>
              <p className="text-xs text-secondary mt-0.5">
                Legajo: <span className="font-mono text-on-surface">{docente.id}</span> &middot;{' '}
                <span className="text-primary font-medium">@{docente.username || 'sin-usuario'}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
            aria-label="Cerrar modal"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Pestañas */}
        <div className="flex border-b border-outline-variant/60 px-6 gap-6 bg-surface-container/10 shrink-0">
          <button
            type="button"
            onClick={() => setPestaña('info')}
            className={`py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
              pestaña === 'info'
                ? 'border-primary text-primary'
                : 'border-transparent text-secondary hover:text-on-surface'
            }`}
          >
            <Shield className="size-4" />
            <span>Datos Generales</span>
          </button>

          <button
            type="button"
            onClick={() => setPestaña('materias')}
            className={`py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
              pestaña === 'materias'
                ? 'border-primary text-primary'
                : 'border-transparent text-secondary hover:text-on-surface'
            }`}
          >
            <BookOpen className="size-4" />
            <span>Materias a Cargo</span>
            <span className="px-1.5 py-0.2 rounded-full text-2xs bg-surface-container text-secondary">
              {materias.length}
            </span>
          </button>
        </div>

        {/* Contenido scrolleable */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {cargandoMaterias ? (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <Loader2 className="size-8 animate-spin text-primary mb-2" />
              <p className="text-xs text-secondary">Cargando legajo institucional...</p>
            </div>
          ) : pestaña === 'info' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-surface-container/30 border border-outline-variant/60">
                  <div className="flex items-center gap-2 text-2xs font-bold uppercase text-secondary tracking-wider mb-1">
                    <IdCard className="size-3.5 text-primary" />
                    <span>Documento de Identidad</span>
                  </div>
                  <p className="text-base font-semibold text-on-surface font-mono">
                    {formatearDni(docente.dni)}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-surface-container/30 border border-outline-variant/60">
                  <div className="flex items-center gap-2 text-2xs font-bold uppercase text-secondary tracking-wider mb-1">
                    <Phone className="size-3.5 text-primary" />
                    <span>Teléfono de Contacto</span>
                  </div>
                  <p className="text-base font-semibold text-on-surface">
                    {docente.telephone || 'No informado'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-surface-container/30 border border-outline-variant/60">
                  <div className="flex items-center gap-2 text-2xs font-bold uppercase text-secondary tracking-wider mb-1">
                    <Calendar className="size-3.5 text-primary" />
                    <span>Fecha de Ingreso</span>
                  </div>
                  <p className="text-base font-semibold text-on-surface">
                    {docente.fecha_ingreso || 'No registrada'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-surface-container/30 border border-outline-variant/60">
                  <div className="flex items-center gap-2 text-2xs font-bold uppercase text-secondary tracking-wider mb-1">
                    <Shield className="size-3.5 text-primary" />
                    <span>Condición Institucional</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                      <GraduationCap className="size-3" />
                      Docente Regular
                    </span>
                    <span className="text-xs text-secondary">
                      {esActivo ? 'Habilitado para dictar clases' : 'Usuario inhabilitado temporalmente'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-outline-variant/60 p-4 bg-surface-container/10">
                <h4 className="text-xs font-bold uppercase tracking-wider text-secondary mb-2">
                  Resumen de Asignación Docente
                </h4>
                <p className="text-xs text-secondary leading-relaxed">
                  El docente posee <strong className="text-on-surface">{materias.length}</strong> materia{materias.length === 1 ? '' : 's'} asignada{materias.length === 1 ? '' : 's'} en el ciclo lectivo actual.
                </p>
              </div>
            </div>
          ) : (
            /* Pestaña Materias */
            <div className="space-y-3">
              {materias.length === 0 ? (
                <div className="p-8 text-center rounded-xl bg-surface-container/20 border border-outline-variant/60">
                  <BookOpen className="size-8 mx-auto text-outline mb-2 opacity-40" />
                  <p className="text-sm font-semibold text-on-surface">Sin materias asignadas</p>
                  <p className="text-xs text-secondary mt-1">
                    Este docente no tiene materias asignadas a su cargo actualmente.
                  </p>
                </div>
              ) : (
                materias.map((m) => (
                  <div
                    key={m.id}
                    className="p-4 rounded-xl bg-surface-container/20 border border-outline-variant/60 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-on-surface text-sm truncate">{m.nombre}</p>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-2xs font-semibold bg-primary/10 text-primary">
                          <GraduationCap className="size-3" />
                          ID #{m.id}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-secondary flex-wrap">
                        <span>
                          Curso:{' '}
                          <strong className="text-on-surface">
                            {cursosMap.get(m.curso_division_turno_id) ||
                              `Curso ID #${m.curso_division_turno_id}`}
                          </strong>
                        </span>
                        {m.turno ? (
                          <span className="flex items-center gap-1">
                            <Clock className="size-3" />
                            Turno {m.turno}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 dark:bg-emerald-950/40 dark:text-emerald-400 shrink-0">
                      <CheckCircle2 className="size-3" />
                      Titular
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer de Acciones */}
        <div className="p-4 border-t border-outline-variant/60 bg-surface-container/30 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-semibold text-secondary hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
          >
            Cerrar Ficha
          </button>

          <div className="w-full sm:w-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEditar(docente)}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200/60 hover:bg-amber-100 transition-colors cursor-pointer"
            >
              <Edit2 className="size-3.5" />
              <span>Editar Docente</span>
            </button>

            {esActivo ? (
              <button
                type="button"
                onClick={() => onToggleInhabilitar(docente)}
                disabled={inhabilitando}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200/60 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-50"
              >
                {inhabilitando ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <UserX className="size-3.5" />
                )}
                <span>Inhabilitar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onToggleInhabilitar(docente)}
                disabled={inhabilitando}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/60 hover:bg-emerald-100 transition-colors cursor-pointer disabled:opacity-50"
              >
                {inhabilitando ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <UserCheck className="size-3.5" />
                )}
                <span>Habilitar</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
