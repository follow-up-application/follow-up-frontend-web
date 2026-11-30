import {
  AlertTriangle,
  CheckCircle2,
  Edit2,
  Eye,
  HeartHandshake,
  LayoutGrid,
  List,
  Loader2,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import TutorDetailModal from '@/components/admin/TutorDetailModal';
import TutorEditModal from '@/components/admin/TutorEditModal';
import { Alert, EmptyState, PageHeader } from '@/components/ui';
import { PALETA_AVATARES } from '@/data/admin';
import {
  getTutores,
  habilitarTutor,
  inhabilitarTutor,
} from '@/services/tutorService';
import type { Tutor } from '@/types/tutor';
import { iniciales } from '@/utils/session';

type FiltroEstado = 'activos' | 'inactivos' | 'todos';

function formatearDni(dni: number | string): string {
  return String(dni).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export default function TutoresListPage() {
  const [tutores, setTutores] = useState<Tutor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>('activos');
  const [vista, setVista] = useState<'tabla' | 'tarjetas'>('tabla');

  // Modales
  const [tutorDetalle, setTutorDetalle] = useState<Tutor | null>(null);
  const [modalDetalleAbierto, setModalDetalleAbierto] = useState(false);

  const [tutorAEditar, setTutorAEditar] = useState<Tutor | null>(null);
  const [modalEdicionAbierto, setModalEdicionAbierto] = useState(false);

  const [tutorConfirmarToggle, setTutorConfirmarToggle] = useState<Tutor | null>(null);
  const [toggleando, setToggleando] = useState(false);

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getTutores();
      setTutores(
        data.map((t) => ({
          ...t,
          activo: t.activo !== undefined ? t.activo : true,
        })),
      );
    } catch {
      setError('No se pudo cargar el listado de tutores. Por favor, intentá nuevamente.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  // Contadores de métricas
  const totalActivos = useMemo(() => tutores.filter((t) => t.activo !== false).length, [tutores]);
  const totalInactivos = useMemo(() => tutores.filter((t) => t.activo === false).length, [tutores]);
  const tutoresConTelefono = useMemo(
    () => tutores.filter((t) => t.activo !== false && Boolean(t.telephone)).length,
    [tutores],
  );

  // Filtrado reactivo tolerante
  const filtrados = useMemo(() => {
    const term = busqueda.trim().toLowerCase();
    const termSinPuntos = term.replace(/\./g, '');

    return tutores.filter((t) => {
      // Filtro de estado
      if (filtroEstado === 'activos' && t.activo === false) return false;
      if (filtroEstado === 'inactivos' && t.activo !== false) return false;

      if (!term) return true;

      const nombreCompleto = `${t.first_name} ${t.last_name}`.toLowerCase();
      const dniStr = String(t.dni);
      const dniFormateado = formatearDni(t.dni).toLowerCase();

      return (
        nombreCompleto.includes(term) ||
        dniStr.includes(termSinPuntos) ||
        dniFormateado.includes(term) ||
        t.email.toLowerCase().includes(term) ||
        t.telephone.toLowerCase().includes(term)
      );
    });
  }, [tutores, busqueda, filtroEstado]);

  // Manejo de inhabilitar / habilitar (T23)
  const handleToggleEstado = async () => {
    if (!tutorConfirmarToggle) return;
    const esActivo = tutorConfirmarToggle.activo !== false;
    setToggleando(true);
    setError('');
    setExito('');

    try {
      if (esActivo) {
        await inhabilitarTutor(tutorConfirmarToggle.id);
        setTutores((prev) =>
          prev.map((t) => (t.id === tutorConfirmarToggle.id ? { ...t, activo: false } : t)),
        );
        if (tutorDetalle?.id === tutorConfirmarToggle.id) {
          setTutorDetalle((prev) => (prev ? { ...prev, activo: false } : null));
        }
        setExito(`El tutor ${tutorConfirmarToggle.first_name} ${tutorConfirmarToggle.last_name} fue inhabilitado.`);
      } else {
        await habilitarTutor(tutorConfirmarToggle.id);
        setTutores((prev) =>
          prev.map((t) => (t.id === tutorConfirmarToggle.id ? { ...t, activo: true } : t)),
        );
        if (tutorDetalle?.id === tutorConfirmarToggle.id) {
          setTutorDetalle((prev) => (prev ? { ...prev, activo: true } : null));
        }
        setExito(`El tutor ${tutorConfirmarToggle.first_name} ${tutorConfirmarToggle.last_name} fue reactivado.`);
      }
      setTutorConfirmarToggle(null);
    } catch {
      setError(`No se pudo ${esActivo ? 'inhabilitar' : 'reactivar'} al tutor. Intentá nuevamente.`);
    } finally {
      setToggleando(false);
    }
  };

  const handleTutorActualizado = (actualizado: Tutor) => {
    setTutores((prev) =>
      prev.map((t) => (t.id === actualizado.id ? { ...actualizado, activo: t.activo } : t)),
    );
    if (tutorDetalle?.id === actualizado.id) {
      setTutorDetalle({ ...actualizado, activo: tutorDetalle.activo });
    }
    setExito(`Tutor ${actualizado.first_name} ${actualizado.last_name} actualizado exitosamente.`);
  };

  return (
    <div className="space-y-6">
      {/* Encabezado con acción rápida */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Listado de Tutores"
          subtitle="Padrón institucional de padres, madres y tutores responsables de los alumnos."
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={cargarDatos}
            disabled={loading}
            className="btn-outline inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold cursor-pointer"
            title="Recargar listado"
          >
            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
          <Link
            to="/admin/vinculos"
            className="btn-outline inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold cursor-pointer text-primary border-primary/30 hover:bg-primary/5 transition"
            title="Ver y gestionar vínculos familiares tutor-alumno"
          >
            <HeartHandshake className="size-4" />
            Vínculos Tutor-Alumno
          </Link>
          <Link
            to="/admin/tutores/nuevo"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-primary-dark transition cursor-pointer"
          >
            <Plus className="size-4" />
            Cargar Tutor
          </Link>
        </div>
      </div>

      {/* Alertas */}
      {error && <Alert variant="error" message={error} />}
      {exito && <Alert variant="success" message={exito} />}

      {/* Tarjetas de Métricas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4 flex items-center gap-3.5 border-l-4 border-l-primary">
          <div className="grid size-11 place-items-center rounded-xl bg-primary-light text-primary shrink-0">
            <Users className="size-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-secondary">Total Tutores</p>
            <p className="text-2xl font-black text-neutral">{tutores.length}</p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3.5 border-l-4 border-l-success">
          <div className="grid size-11 place-items-center rounded-xl bg-success/15 text-success shrink-0">
            <UserCheck className="size-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-secondary">Activos</p>
            <p className="text-2xl font-black text-neutral">{totalActivos}</p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3.5 border-l-4 border-l-error">
          <div className="grid size-11 place-items-center rounded-xl bg-error/15 text-error shrink-0">
            <UserX className="size-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-secondary">Inhabilitados</p>
            <p className="text-2xl font-black text-neutral">{totalInactivos}</p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3.5 border-l-4 border-l-primary/60">
          <div className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary shrink-0">
            <Phone className="size-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-secondary">Con Teléfono</p>
            <p className="text-2xl font-black text-neutral">{tutoresConTelefono}</p>
          </div>
        </div>
      </div>

      {/* Controles de Búsqueda y Filtros */}
      <div className="card p-4 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Buscador reactivo */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 size-4 text-secondary/60 pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar por nombre, apellido, DNI, teléfono o email..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface/50 pl-9 pr-9 py-2 text-sm text-neutral focus:border-primary focus:bg-white focus:outline-hidden transition"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                className="absolute right-3 top-2.5 text-secondary hover:text-neutral cursor-pointer"
                aria-label="Limpiar búsqueda"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {/* Alternador de vista */}
          <div className="flex rounded-xl border border-border/80 bg-surface/50 p-1">
            <button
              type="button"
              onClick={() => setVista('tabla')}
              className={`rounded-lg p-1.5 transition cursor-pointer ${
                vista === 'tabla'
                  ? 'bg-white text-primary shadow-2xs'
                  : 'text-secondary hover:text-neutral'
              }`}
              title="Vista en tabla"
              aria-label="Vista en tabla"
            >
              <List className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setVista('tarjetas')}
              className={`rounded-lg p-1.5 transition cursor-pointer ${
                vista === 'tarjetas'
                  ? 'bg-white text-primary shadow-2xs'
                  : 'text-secondary hover:text-neutral'
              }`}
              title="Vista en tarjetas"
              aria-label="Vista en tarjetas"
            >
              <LayoutGrid className="size-4" />
            </button>
          </div>
        </div>

        {/* Pestañas de Estado (Activos / Inactivos / Todos) */}
        <div className="flex gap-2 border-t border-border/50 pt-3">
          <button
            type="button"
            onClick={() => setFiltroEstado('activos')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              filtroEstado === 'activos'
                ? 'bg-primary text-white shadow-xs'
                : 'bg-surface text-secondary hover:bg-surface-dark hover:text-neutral'
            }`}
          >
            <CheckCircle2 className="size-3.5" />
            Activos ({totalActivos})
          </button>
          <button
            type="button"
            onClick={() => setFiltroEstado('inactivos')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              filtroEstado === 'inactivos'
                ? 'bg-primary text-white shadow-xs'
                : 'bg-surface text-secondary hover:bg-surface-dark hover:text-neutral'
            }`}
          >
            <AlertTriangle className="size-3.5" />
            Inhabilitados ({totalInactivos})
          </button>
          <button
            type="button"
            onClick={() => setFiltroEstado('todos')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              filtroEstado === 'todos'
                ? 'bg-primary text-white shadow-xs'
                : 'bg-surface text-secondary hover:bg-surface-dark hover:text-neutral'
            }`}
          >
            Todos ({tutores.length})
          </button>
        </div>
      </div>

      {/* Contenido principal */}
      {loading ? (
        <div className="card py-16 text-center">
          <Loader2 className="size-8 animate-spin mx-auto text-primary" />
          <p className="mt-3 text-sm font-semibold text-neutral">Cargando tutores...</p>
          <p className="text-xs text-secondary">Obteniendo datos de la institución</p>
        </div>
      ) : filtrados.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No se encontraron tutores"
            subtitle={
              busqueda || filtroEstado !== 'todos'
                ? 'No hay registros que coincidan con los filtros o el término de búsqueda ingresado.'
                : 'Aún no se han registrado tutores en el sistema.'
            }
          >
            {busqueda || filtroEstado !== 'todos' ? (
              <button
                type="button"
                onClick={() => {
                  setBusqueda('');
                  setFiltroEstado('todos');
                }}
                className="btn-outline text-xs cursor-pointer mt-2"
              >
                Limpiar filtros
              </button>
            ) : (
              <Link to="/admin/tutores/nuevo" className="btn-primary text-xs mt-2">
                Cargar primer tutor
              </Link>
            )}
          </EmptyState>
        </div>
      ) : vista === 'tabla' ? (
        /* Vista de Tabla Desktop */
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface/60 text-xs font-bold uppercase tracking-wider text-secondary">
                <tr>
                  <th scope="col" className="px-5 py-3.5">Tutor / Responsable</th>
                  <th scope="col" className="px-5 py-3.5">DNI</th>
                  <th scope="col" className="px-5 py-3.5">Contacto</th>
                  <th scope="col" className="px-5 py-3.5">Estado</th>
                  <th scope="col" className="px-5 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtrados.map((tutor, idx) => {
                  const esActivo = tutor.activo !== false;
                  const colorAvatar = PALETA_AVATARES[idx % PALETA_AVATARES.length];
                  const ini = iniciales({ first_name: tutor.first_name, last_name: tutor.last_name });

                  return (
                    <tr key={tutor.id} className="hover:bg-surface/40 transition group">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span
                            className="grid size-10 place-items-center rounded-xl font-bold text-white text-sm shrink-0"
                            style={{ backgroundColor: colorAvatar }}
                          >
                            {ini}
                          </span>
                          <div>
                            <p className="font-bold text-neutral">
                              {tutor.first_name} {tutor.last_name}
                            </p>
                            <p className="text-xs text-secondary flex items-center gap-1">
                              <Mail className="size-3 text-secondary/70" />
                              {tutor.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 font-medium text-neutral">
                        {formatearDni(tutor.dni)}
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1 text-xs text-secondary">
                          <Phone className="size-3.5 text-primary" />
                          {tutor.telephone || 'Sin teléfono'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            esActivo
                              ? 'bg-success/15 text-success'
                              : 'bg-error/15 text-error'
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
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setTutorDetalle(tutor);
                              setModalDetalleAbierto(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-primary hover:bg-primary/10 transition cursor-pointer"
                            title="Ver ficha y alumnos a cargo"
                          >
                            <Eye className="size-3.5" />
                            Ficha
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTutorAEditar(tutor);
                              setModalEdicionAbierto(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-secondary hover:bg-surface hover:text-neutral transition cursor-pointer"
                            title="Editar tutor"
                          >
                            <Edit2 className="size-3.5" />
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => setTutorConfirmarToggle(tutor)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                              esActivo
                                ? 'text-error/80 hover:bg-error/10 hover:text-error'
                                : 'text-success hover:bg-success/10'
                            }`}
                            title={esActivo ? 'Inhabilitar tutor' : 'Reactivar tutor'}
                          >
                            {esActivo ? 'Inhabilitar' : 'Reactivar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Vista de Tarjetas Responsive */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtrados.map((tutor, idx) => {
            const esActivo = tutor.activo !== false;
            const colorAvatar = PALETA_AVATARES[idx % PALETA_AVATARES.length];
            const ini = iniciales({ first_name: tutor.first_name, last_name: tutor.last_name });

            return (
              <div
                key={tutor.id}
                className="card p-5 flex flex-col justify-between hover:border-primary/40 hover:shadow-md transition group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2.5 mb-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span
                        className="grid size-12 place-items-center rounded-xl font-bold text-white text-base shrink-0"
                        style={{ backgroundColor: colorAvatar }}
                      >
                        {ini}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-base text-neutral truncate">
                          {tutor.first_name} {tutor.last_name}
                        </h3>
                        <p className="text-xs text-secondary truncate" title={tutor.email}>{tutor.email}</p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold shrink-0 ${
                        esActivo ? 'bg-success/15 text-success' : 'bg-error/15 text-error'
                      }`}
                    >
                      {esActivo ? 'Activo' : 'Inhabilitado'}
                    </span>
                  </div>

                  <div className="space-y-2 py-3 border-y border-border/50 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-secondary">DNI:</span>
                      <span className="font-bold text-neutral">{formatearDni(tutor.dni)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-secondary">Teléfono:</span>
                      <span className="font-bold text-neutral">{tutor.telephone || 'Sin teléfono'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 mt-4 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTutorDetalle(tutor);
                      setModalDetalleAbierto(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-primary hover:bg-primary/10 transition cursor-pointer"
                  >
                    <Eye className="size-3.5" /> Ficha
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setTutorAEditar(tutor);
                        setModalEdicionAbierto(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-secondary hover:bg-surface hover:text-neutral transition cursor-pointer"
                      title="Editar tutor"
                    >
                      <Edit2 className="size-3.5" /> Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setTutorConfirmarToggle(tutor)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                        esActivo
                          ? 'text-error/80 hover:bg-error/10 hover:text-error'
                          : 'text-success hover:bg-success/10'
                      }`}
                      title={esActivo ? 'Inhabilitar tutor' : 'Reactivar tutor'}
                    >
                      {esActivo ? 'Inhabilitar' : 'Reactivar'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Detalle Institucional (T20 y T21) */}
      <TutorDetailModal
        tutor={tutorDetalle}
        isOpen={modalDetalleAbierto}
        onClose={() => {
          setModalDetalleAbierto(false);
          setTutorDetalle(null);
        }}
        onEditar={(t) => {
          setTutorAEditar(t);
          setModalEdicionAbierto(true);
        }}
        onToggleInhabilitar={(t) => setTutorConfirmarToggle(t)}
      />

      {/* Modal de Edición Rápida (T22) */}
      <TutorEditModal
        tutor={tutorAEditar}
        isOpen={modalEdicionAbierto}
        onClose={() => {
          setModalEdicionAbierto(false);
          setTutorAEditar(null);
        }}
        onTutorActualizado={handleTutorActualizado}
      />

      {/* Modal de Confirmación de Inhabilitación / Reactivación (T23) */}
      {tutorConfirmarToggle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral/60 backdrop-blur-xs animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div
                className={`grid size-11 place-items-center rounded-xl shrink-0 ${
                  tutorConfirmarToggle.activo !== false
                    ? 'bg-error/15 text-error'
                    : 'bg-success/15 text-success'
                }`}
              >
                {tutorConfirmarToggle.activo !== false ? (
                  <AlertTriangle className="size-6" />
                ) : (
                  <CheckCircle2 className="size-6" />
                )}
              </div>
              <div>
                <h3 className="font-bold text-neutral text-base">
                  {tutorConfirmarToggle.activo !== false
                    ? '¿Inhabilitar tutor institucional?'
                    : '¿Reactivar tutor institucional?'}
                </h3>
                <p className="text-xs text-secondary">
                  {tutorConfirmarToggle.first_name} {tutorConfirmarToggle.last_name} · DNI {formatearDni(tutorConfirmarToggle.dni)}
                </p>
              </div>
            </div>

            <p className="text-sm text-secondary leading-relaxed mb-6">
              {tutorConfirmarToggle.activo !== false
                ? 'Al inhabilitar al tutor, su cuenta de acceso quedará suspendida temporalmente y no podrá ingresar al portal de seguimiento escolar.'
                : 'Al reactivar al tutor, recuperará el acceso regular a su cuenta y al seguimiento de los alumnos a su cargo.'}
            </p>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setTutorConfirmarToggle(null)}
                disabled={toggleando}
                className="rounded-xl border border-border px-4 py-2 text-xs font-bold text-neutral hover:bg-surface transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleToggleEstado}
                disabled={toggleando}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white transition cursor-pointer ${
                  tutorConfirmarToggle.activo !== false
                    ? 'bg-error hover:bg-error/90'
                    : 'bg-success hover:bg-success/90'
                }`}
              >
                {toggleando ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : null}
                {tutorConfirmarToggle.activo !== false ? 'Sí, inhabilitar' : 'Sí, reactivar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
