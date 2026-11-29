import {
  AlertTriangle,
  CheckCircle2,
  Edit2,
  GraduationCap,
  IdCard,
  Layers,
  Loader2,
  Mail,
  Phone,
  Shield,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import NuevoVinculoModal from '@/components/admin/NuevoVinculoModal';
import { getCursosDivisionTurno } from '@/services/cursoDivisionTurnoService';
import { getAlumnosByTutor } from '@/services/tutorService';
import type { AlumnoApi } from '@/types/alumno';
import type { CursoDivisionTurno } from '@/types/cursoDivisionTurno';
import type { Tutor } from '@/types/tutor';
import { iniciales } from '@/utils/session';

interface TutorDetailModalProps {
  tutor: Tutor | null;
  isOpen: boolean;
  onClose: () => void;
  onEditar?: (tutor: Tutor) => void;
  onToggleInhabilitar?: (tutor: Tutor) => void;
  inhabilitando?: boolean;
}

function formatearDni(dni: number | string): string {
  return String(dni).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export default function TutorDetailModal({
  tutor,
  isOpen,
  onClose,
  onEditar,
  onToggleInhabilitar,
  inhabilitando = false,
}: TutorDetailModalProps) {
  const [alumnos, setAlumnos] = useState<AlumnoApi[]>([]);
  const [cursosMap, setCursosMap] = useState<Map<number, string>>(new Map());
  const [cargandoAlumnos, setCargandoAlumnos] = useState(false);
  const [errorAlumnos, setErrorAlumnos] = useState('');
  const [pestaña, setPestaña] = useState<'info' | 'alumnos'>('info');
  const [modalNuevoVinculoAbierto, setModalNuevoVinculoAbierto] = useState(false);

  const cargarAlumnos = (tutorId: string) => {
    setCargandoAlumnos(true);
    getAlumnosByTutor(tutorId)
      .then((data) => setAlumnos(data))
      .catch(() => setErrorAlumnos('Error al recargar alumnos vinculados'))
      .finally(() => setCargandoAlumnos(false));
  };

  useEffect(() => {
    if (!isOpen || !tutor) {
      setAlumnos([]);
      setErrorAlumnos('');
      return;
    }

    setCargandoAlumnos(true);
    setErrorAlumnos('');

    Promise.all([
      getAlumnosByTutor(tutor.id).catch(() => [] as AlumnoApi[]),
      getCursosDivisionTurno().catch(() => [] as CursoDivisionTurno[]),
    ])
      .then(([alumnosData, cursosData]) => {
        const cMap = new Map<number, string>();
        for (const c of cursosData) {
          cMap.set(c.id, `${c.curso}° "${c.division}" — ${c.turno}`);
        }
        setCursosMap(cMap);
        setAlumnos(alumnosData);
      })
      .catch(() => {
        setErrorAlumnos('No se pudieron cargar los alumnos vinculados a este tutor.');
      })
      .finally(() => {
        setCargandoAlumnos(false);
      });
  }, [isOpen, tutor]);

  if (!isOpen || !tutor) return null;

  const esActivo = tutor.activo !== false;
  const inicialesTutor = iniciales({
    first_name: tutor.first_name,
    last_name: tutor.last_name,
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral/60 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutor-modal-title"
    >
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl flex flex-col max-h-[90vh]">
        {/* Encabezado */}
        <div className="relative border-b border-border/50 bg-linear-to-r from-primary/10 via-primary/5 to-transparent px-6 py-6">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 rounded-full p-2 text-secondary hover:bg-black/5 hover:text-neutral transition cursor-pointer"
            aria-label="Cerrar modal"
          >
            <X className="size-5" />
          </button>

          <div className="flex items-center gap-4">
            <div className="grid size-14 place-items-center rounded-2xl bg-primary text-white font-bold text-lg shadow-md shadow-primary/20">
              {inicialesTutor}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="tutor-modal-title" className="text-xl font-black text-neutral">
                  {tutor.first_name} {tutor.last_name}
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
              </div>
              <p className="text-sm font-medium text-secondary mt-0.5">
                DNI {formatearDni(tutor.dni)} · {tutor.email}
              </p>
            </div>
          </div>

          {/* Navegación por pestañas */}
          <div className="flex gap-2 mt-6 -mb-6 border-b border-border/60">
            <button
              type="button"
              onClick={() => setPestaña('info')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-bold border-b-2 transition cursor-pointer ${
                pestaña === 'info'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-secondary hover:text-neutral'
              }`}
            >
              <Layers className="size-4" /> Información Personal
            </button>
            <button
              type="button"
              onClick={() => setPestaña('alumnos')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-bold border-b-2 transition cursor-pointer ${
                pestaña === 'alumnos'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-secondary hover:text-neutral'
              }`}
            >
              <Users className="size-4" /> Alumnos a Cargo {!cargandoAlumnos ? `(${alumnos.length})` : ''}
            </button>
          </div>
        </div>

        {/* Contenido scrolleable */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {pestaña === 'info' ? (
            <div className="space-y-6">
              {/* Datos de contacto y credenciales */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-secondary mb-3">
                  Datos de Contacto e Identidad
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border/60 bg-surface/40 p-4">
                    <p className="text-xs font-semibold text-secondary flex items-center gap-1.5">
                      <IdCard className="size-3.5 text-primary" /> Documento Nacional de Identidad
                    </p>
                    <p className="mt-1 text-base font-bold text-neutral">
                      {formatearDni(tutor.dni)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-surface/40 p-4">
                    <p className="text-xs font-semibold text-secondary flex items-center gap-1.5">
                      <Phone className="size-3.5 text-primary" /> Teléfono de Contacto
                    </p>
                    <p className="mt-1 text-base font-bold text-neutral">
                      {tutor.telephone || 'No registrado'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-surface/40 p-4 sm:col-span-2">
                    <p className="text-xs font-semibold text-secondary flex items-center gap-1.5">
                      <Mail className="size-3.5 text-primary" /> Correo Electrónico (Usuario Institucional)
                    </p>
                    <p className="mt-1 text-base font-bold text-neutral">
                      {tutor.email}
                    </p>
                  </div>
                </div>
              </div>

              {/* Tarjeta de rol institucional */}
              <div className="rounded-xl border border-border/60 bg-primary/5 p-4 flex items-start gap-3">
                <Shield className="size-5 text-primary shrink-0 mt-0.5" />
                <div className="text-xs text-secondary leading-relaxed">
                  <p className="font-bold text-neutral">Rol: Tutor / Responsable Legal</p>
                  <p className="mt-0.5">
                    Cuenta con acceso al portal de tutores para consultar asistencias, notas, comunicados y agenda de los alumnos a su cargo.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-secondary">
                  Alumnos Vinculados ({alumnos.length})
                </h3>
                <div className="flex items-center gap-2">
                  {cargandoAlumnos && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-secondary">
                      <Loader2 className="size-3.5 animate-spin text-primary" /> Cargando...
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setModalNuevoVinculoAbierto(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-primary text-white hover:bg-primary/90 shadow-2xs transition-colors cursor-pointer"
                  >
                    <UserPlus className="size-3.5" />
                    <span>Vincular Alumno</span>
                  </button>
                </div>
              </div>

              {errorAlumnos && (
                <div className="rounded-xl border border-error/30 bg-error/10 p-3 text-xs text-error font-medium">
                  {errorAlumnos}
                </div>
              )}

              {cargandoAlumnos && alumnos.length === 0 ? (
                <div className="py-12 text-center">
                  <Loader2 className="size-8 animate-spin mx-auto text-primary" />
                  <p className="mt-2 text-sm text-secondary">Buscando alumnos vinculados...</p>
                </div>
              ) : alumnos.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border py-10 px-4 text-center">
                  <Users className="size-10 mx-auto text-secondary/40" />
                  <p className="mt-3 text-sm font-bold text-neutral">Sin alumnos vinculados</p>
                  <p className="mt-1 text-xs text-secondary max-w-sm mx-auto">
                    Este tutor aún no posee estudiantes vinculados a su cuenta institucional.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {alumnos.map((alumno) => {
                    const cursoNombre = alumno.curso_division || (alumno.curso_division_turno_id
                      ? cursosMap.get(alumno.curso_division_turno_id) ?? `Curso #${alumno.curso_division_turno_id}`
                      : 'Sin curso asignado');
                    const inicialesAlumno = iniciales({
                      first_name: alumno.first_name,
                      last_name: alumno.last_name,
                    });

                    return (
                      <li
                        key={alumno.id}
                        className="rounded-xl border border-border/70 bg-white p-4 shadow-2xs hover:border-primary/40 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary font-bold text-sm shrink-0">
                            {inicialesAlumno}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-neutral text-sm truncate">
                              {alumno.first_name} {alumno.last_name}
                            </p>
                            <p className="text-xs text-secondary mt-0.5">
                              DNI {formatearDni(alumno.dni)} · {alumno.username}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-neutral">
                            <GraduationCap className="size-3.5 text-primary" />
                            {cursoNombre}
                          </span>
                        </div>
                      </li>
                    );
                  })}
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
                onClick={() => onToggleInhabilitar(tutor)}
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
                  <UserCheck className="size-3.5" />
                )}
                {esActivo ? 'Inhabilitar Tutor' : 'Reactivar Tutor'}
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
                  onEditar(tutor);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-primary-dark transition cursor-pointer"
              >
                <Edit2 className="size-3.5" /> Editar Tutor
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modal para Crear Nuevo Vínculo desde el Tutor (T46) */}
      <NuevoVinculoModal
        isOpen={modalNuevoVinculoAbierto}
        onClose={() => setModalNuevoVinculoAbierto(false)}
        tutorPreseleccionado={tutor}
        onVinculoCreado={() => {
          setModalNuevoVinculoAbierto(false);
          if (tutor) cargarAlumnos(tutor.id);
        }}
      />
    </div>
  );
}
