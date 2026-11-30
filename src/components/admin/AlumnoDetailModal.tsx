import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit2,
  GraduationCap,
  IdCard,
  Loader2,
  Mail,
  Phone,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import NuevoVinculoModal from '@/components/admin/NuevoVinculoModal';
import { Button } from '@/components/ui';
import { PALETA_AVATARES } from '@/data/admin';
import { getAlumno } from '@/services/alumnoService';
import { getInscripcionesByAlumno } from '@/services/inscripcionService';
import { getMaterias } from '@/services/materiaService';
import {
  getTutoresByAlumno,
  inhabilitarVinculo,
} from '@/services/tutorAlumnoService';
import type { AlumnoApi } from '@/types/alumno';
import type { Inscripcion } from '@/types/inscripcion';
import type { TutorVinculado } from '@/types/tutorAlumno';
import { iniciales } from '@/utils/session';

interface AlumnoDetailModalProps {
  alumno: AlumnoApi | null;
  isOpen: boolean;
  onClose: () => void;
  onEditar: (alumno: AlumnoApi) => void;
  onToggleInhabilitar: (alumno: AlumnoApi) => void;
  inhabilitando?: boolean;
}

export default function AlumnoDetailModal({
  alumno,
  isOpen,
  onClose,
  onEditar,
  onToggleInhabilitar,
  inhabilitando = false,
}: AlumnoDetailModalProps) {
  const [tutores, setTutores] = useState<TutorVinculado[]>([]);
  const [inscripciones, setInscripciones] = useState<Inscripcion[]>([]);
  const [materiasMap, setMateriasMap] = useState<Map<number, string>>(new Map());
  const [cargandoRelaciones, setCargandoRelaciones] = useState(false);
  const [pestaña, setPestaña] = useState<'info' | 'tutores' | 'materias'>('info');

  // Modales de Vínculo
  const [modalNuevoVinculoAbierto, setModalNuevoVinculoAbierto] = useState(false);
  const [vinculoAInhabilitar, setVinculoAInhabilitar] = useState<TutorVinculado | null>(null);
  const [inhabilitandoVinculo, setInhabilitandoVinculo] = useState(false);
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  const cargarTutores = async (alumnoId: string) => {
    try {
      const data = await getTutoresByAlumno(alumnoId);
      setTutores(data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!isOpen || !alumno) {
      setTutores([]);
      setInscripciones([]);
      return;
    }

    setCargandoRelaciones(true);

    Promise.all([
      getTutoresByAlumno(alumno.id).catch(() => [] as TutorVinculado[]),
      getInscripcionesByAlumno(alumno.id).catch(() => [] as Inscripcion[]),
      getAlumno(alumno.id).catch(() => null),
      getMaterias().catch(() => []),
    ])
      .then(([tutoresData, inscripcionesData, _alumnoData, materiasData]) => {
        const map = new Map<number, string>();
        for (const m of materiasData) {
          map.set(m.id, m.nombre);
        }
        setMateriasMap(map);
        setTutores(tutoresData);
        setInscripciones(inscripcionesData);
      })
      .finally(() => {
        setCargandoRelaciones(false);
      });
  }, [isOpen, alumno]);

  if (!isOpen || !alumno) return null;

  const nombreCompleto = `${alumno.first_name} ${alumno.last_name}`;
  const inicial = iniciales({ first_name: alumno.first_name, last_name: alumno.last_name });
  const activo = alumno.activo ?? true;

  const formatearDni = (dni: number | string) => {
    return dni.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };

  const formatearFecha = (fecha: string) => {
    if (!fecha) return 'No especificada';
    if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      const [y, m, d] = fecha.split('-');
      return `${d}/${m}/${y}`;
    }
    return fecha;
  };

  const handleInhabilitarVinculo = async () => {
    if (!vinculoAInhabilitar?.vinculo_id) return;
    setInhabilitandoVinculo(true);
    try {
      await inhabilitarVinculo(vinculoAInhabilitar.vinculo_id);
      setTutores((prev) => prev.filter((t) => t.id !== vinculoAInhabilitar.id));
      setVinculoAInhabilitar(null);
    } catch {
      // ignore
    } finally {
      setInhabilitandoVinculo(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl border border-outline-variant animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-alumno-title"
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-outline-variant/60 px-6 py-4 bg-surface-container-low shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <GraduationCap className="size-5" aria-hidden />
            </div>
            <div>
              <h3 id="modal-alumno-title" className="text-base font-semibold text-on-surface">
                Ficha Institucional del Alumno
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

        {/* Contenido scrolleable */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Identidad */}
          <div className="flex items-start gap-4">
            <div className="relative flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-xl font-bold text-on-primary shadow-md">
              {inicial}
              <span
                className={`absolute -bottom-1 -right-1 size-4 rounded-full border-2 border-white ${
                  activo ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
                title={activo ? 'Alumno regular activo' : 'Alumno inhabilitado'}
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-lg font-bold text-on-surface truncate">{nombreCompleto}</h4>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                    activo
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-700 border-slate-300'
                  }`}
                >
                  {activo ? 'Activo' : 'Inhabilitado'}
                </span>
              </div>
              <p className="text-sm font-medium text-primary mt-0.5">@{alumno.username}</p>
              <p className="text-xs text-on-surface-variant mt-1">
                DNI {formatearDni(alumno.dni)} • Curso: <span className="font-semibold text-on-surface">{alumno.curso_division}</span>
              </p>
            </div>
          </div>

          {/* Selector de Pestañas de la Ficha */}
          <div className="flex items-center gap-1.5 border-b border-outline-variant/60 pb-2">
            <button
              type="button"
              onClick={() => setPestaña('info')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                pestaña === 'info'
                  ? 'bg-primary text-white shadow-2xs'
                  : 'text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              Datos Generales
            </button>
            <button
              type="button"
              onClick={() => setPestaña('tutores')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                pestaña === 'tutores'
                  ? 'bg-primary text-white shadow-2xs'
                  : 'text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              <Users className="size-3.5" />
              Tutores ({tutores.length})
            </button>
            <button
              type="button"
              onClick={() => setPestaña('materias')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                pestaña === 'materias'
                  ? 'bg-primary text-white shadow-2xs'
                  : 'text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              <BookOpen className="size-3.5" />
              Inscripciones ({inscripciones.length})
            </button>
          </div>

          {cargandoRelaciones ? (
            <div className="py-8 text-center space-y-2">
              <Loader2 className="size-6 text-primary animate-spin mx-auto" />
              <p className="text-xs text-on-surface-variant">Cargando relaciones del alumno...</p>
            </div>
          ) : pestaña === 'info' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 space-y-1">
                <span className="text-xs font-medium text-on-surface-variant flex items-center gap-1.5">
                  <GraduationCap className="size-3.5 text-primary" />
                  División Académica
                </span>
                <p className="font-semibold text-on-surface">{alumno.curso_division}</p>
                <p className="text-xs text-on-surface-variant">Turno y división asignados</p>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 space-y-1">
                <span className="text-xs font-medium text-on-surface-variant flex items-center gap-1.5">
                  <Calendar className="size-3.5 text-primary" />
                  Fecha de Nacimiento
                </span>
                <p className="font-semibold text-on-surface">
                  {formatearFecha(alumno.fecha_nacimiento)}
                </p>
                <p className="text-xs text-on-surface-variant">Registro civil verificado</p>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 space-y-1">
                <span className="text-xs font-medium text-on-surface-variant flex items-center gap-1.5">
                  <IdCard className="size-3.5 text-primary" />
                  Documento de Identidad
                </span>
                <p className="font-semibold text-on-surface">{formatearDni(alumno.dni)}</p>
                <p className="text-xs text-on-surface-variant">DNI Argentino</p>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 space-y-1">
                <span className="text-xs font-medium text-on-surface-variant flex items-center gap-1.5">
                  <Shield className="size-3.5 text-primary" />
                  Condición Institucional
                </span>
                <p className="font-semibold text-on-surface capitalize">
                  {activo ? 'Matriculado Regular' : 'Inhabilitado temporalmente'}
                </p>
                <p className="text-xs text-on-surface-variant">Rol de sistema: alumno</p>
              </div>
            </div>
          ) : pestaña === 'tutores' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-1">
                <span className="text-xs font-semibold text-secondary uppercase tracking-wider">
                  Tutores Vinculados
                </span>
                <button
                  type="button"
                  onClick={() => setModalNuevoVinculoAbierto(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-primary text-white hover:bg-primary/90 shadow-2xs transition-colors cursor-pointer"
                >
                  <UserPlus className="size-3.5" />
                  <span>Vincular Tutor</span>
                </button>
              </div>

              {tutores.length === 0 ? (
                <div className="p-8 text-center rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-xs text-on-surface-variant space-y-3">
                  <Users className="size-8 mx-auto text-outline mb-1 opacity-40" />
                  <p>No hay tutores vinculados actualmente para este alumno.</p>
                  <Button
                    title="Vincular Primer Tutor"
                    onClick={() => setModalNuevoVinculoAbierto(true)}
                    icon={<UserPlus className="size-3.5" />}
                    className="mx-auto"
                  />
                </div>
              ) : (
                tutores.map((t) => (
                  <div
                    key={t.id}
                    className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div
                        className="flex size-10 shrink-0 items-center justify-center rounded-xl font-bold text-xs text-white shadow-xs"
                        style={{
                          backgroundColor:
                            PALETA_AVATARES[
                              Math.abs(t.first_name.charCodeAt(0) || 0) % PALETA_AVATARES.length
                            ],
                        }}
                      >
                        {iniciales({ first_name: t.first_name, last_name: t.last_name })}
                      </div>
                      <div className="flex-1 min-w-0 text-xs space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-on-surface truncate">
                            {t.first_name} {t.last_name}
                          </p>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary capitalize">
                            {t.relationship === 'madre'
                              ? 'Madre'
                              : t.relationship === 'padre'
                                ? 'Padre'
                                : t.otra_relacion || 'Tutor Legal'}
                          </span>
                        </div>
                        <p className="text-on-surface-variant">DNI: {formatearDni(t.dni)}</p>
                        <div className="flex items-center gap-3 text-[11px] text-on-surface-variant pt-0.5 flex-wrap">
                          {t.telephone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="size-3 text-primary" /> {t.telephone}
                            </span>
                          )}
                          {t.email && (
                            <span className="inline-flex items-center gap-1 truncate">
                              <Mail className="size-3 text-primary" /> {t.email}
                            </span>
                          )}
                        </div>

                        {t.codigo_institucional ? (
                          <div className="flex items-center gap-1.5 pt-1">
                            <span className="text-[11px] text-secondary">Código:</span>
                            <code className="font-mono text-xs font-bold text-neutral bg-surface px-1.5 py-0.5 rounded border border-border">
                              {t.codigo_institucional}
                            </code>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(t.codigo_institucional || '');
                                setCopiadoId(t.id);
                                setTimeout(() => setCopiadoId(null), 2000);
                              }}
                              className="p-1 text-secondary hover:text-primary cursor-pointer rounded"
                              title="Copiar código institucional"
                            >
                              {copiadoId === t.id ? (
                                <Check className="size-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="size-3.5" />
                              )}
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {t.vinculo_id ? (
                      <button
                        type="button"
                        onClick={() => setVinculoAInhabilitar(t)}
                        title="Inhabilitar vínculo tutor-alumno"
                        className="p-1.5 rounded-lg text-secondary hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {inscripciones.length === 0 ? (
                <div className="p-6 text-center rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-xs text-on-surface-variant">
                  <BookOpen className="size-8 mx-auto text-outline mb-2 opacity-40" />
                  El alumno no registra solicitudes ni materias inscriptas.
                </div>
              ) : (
                inscripciones.map((ins) => (
                  <div
                    key={ins.id}
                    className="p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 flex items-center justify-between text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-on-surface truncate">
                        {materiasMap.get(ins.materia_id) ?? `Materia #${ins.materia_id}`}
                      </p>
                      <p className="text-[11px] text-on-surface-variant">
                        Materia ID #{ins.materia_id} &middot; Inscripción:{' '}
                        {formatearFecha(ins.fecha_inscripcion)}
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        ins.estado === 'aprobado'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : ins.estado === 'rechazado'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {ins.estado === 'aprobado' ? (
                        <CheckCircle2 className="size-3" />
                      ) : ins.estado === 'rechazado' ? (
                        <XCircle className="size-3" />
                      ) : (
                        <Clock className="size-3" />
                      )}
                      {ins.estado_label ?? ins.estado}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer de Acciones */}
        <div className="p-4 border-t border-outline-variant/60 bg-surface-container-lowest flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-medium text-on-surface-variant hover:bg-surface-container transition-colors"
          >
            Cerrar Ficha
          </button>

          <div className="w-full sm:w-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleInhabilitar(alumno)}
              disabled={inhabilitando}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors disabled:opacity-50 ${
                activo
                  ? 'text-rose-700 bg-rose-50 hover:bg-rose-100 border-rose-200'
                  : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
              }`}
            >
              {inhabilitando ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : activo ? (
                <UserX className="size-3.5" />
              ) : (
                <UserCheck className="size-3.5" />
              )}
              {activo ? 'Inhabilitar' : 'Habilitar Alumno'}
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onEditar(alumno);
              }}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-primary hover:bg-primary/90 shadow-xs transition-colors"
            >
              <Edit2 className="size-3.5" />
              Editar Alumno
            </button>
          </div>
        </div>
      </div>

      {/* Modal para Crear Nuevo Vínculo (T46) */}
      <NuevoVinculoModal
        isOpen={modalNuevoVinculoAbierto}
        onClose={() => setModalNuevoVinculoAbierto(false)}
        alumnoPreseleccionado={alumno}
        onVinculoCreado={() => {
          setModalNuevoVinculoAbierto(false);
          if (alumno) cargarTutores(alumno.id);
        }}
      />

      {/* Modal de Confirmación para Inhabilitar Vínculo (T47) */}
      {vinculoAInhabilitar ? (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl border border-border/50 p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3.5">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                <AlertTriangle className="size-6" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-neutral">
                  ¿Inhabilitar vínculo tutor-alumno?
                </h3>
                <p className="text-xs text-secondary mt-1 leading-relaxed">
                  Se desvinculará a <strong>{vinculoAInhabilitar.first_name} {vinculoAInhabilitar.last_name}</strong> como tutor de este alumno. El tutor ya no tendrá acceso a la información académica del alumno en el portal.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-border/50">
              <Button
                title="Cancelar"
                variant="outline"
                disabled={inhabilitandoVinculo}
                onClick={() => setVinculoAInhabilitar(null)}
              />
              <Button
                title={inhabilitandoVinculo ? 'Inhabilitando...' : 'Sí, inhabilitar'}
                disabled={inhabilitandoVinculo}
                onClick={handleInhabilitarVinculo}
                className="bg-rose-600 hover:bg-rose-700 text-white"
                icon={
                  inhabilitandoVinculo ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Trash2 className="size-4" />
                  )
                }
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
