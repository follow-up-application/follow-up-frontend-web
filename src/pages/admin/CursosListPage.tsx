import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Edit2,
  Eye,
  GraduationCap,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CursoDetailModal from '@/components/admin/CursoDetailModal';
import CursoEditModal from '@/components/admin/CursoEditModal';
import { Alert, EmptyState, PageHeader } from '@/components/ui';
import {
  getCursosDivisionTurno,
  habilitarCursoDivisionTurno,
  inhabilitarCursoDivisionTurno,
} from '@/services/cursoDivisionTurnoService';
import type { CursoDivisionTurno } from '@/types/cursoDivisionTurno';

type FiltroTurno = 'todos' | 'mañana' | 'tarde';
type FiltroEstado = 'activos' | 'inactivos' | 'todos';

export default function CursosListPage() {
  const [cursos, setCursos] = useState<(CursoDivisionTurno & { activo?: boolean })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [filtroTurno, setFiltroTurno] = useState<FiltroTurno>('todos');
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>('activos');
  const [vista, setVista] = useState<'tabla' | 'tarjetas'>('tabla');

  // Modales
  const [cursoDetalle, setCursoDetalle] = useState<(CursoDivisionTurno & { activo?: boolean }) | null>(null);
  const [modalDetalleAbierto, setModalDetalleAbierto] = useState(false);

  const [cursoAEditar, setCursoAEditar] = useState<CursoDivisionTurno | null>(null);
  const [modalEdicionAbierto, setModalEdicionAbierto] = useState(false);

  const [cursoConfirmarToggle, setCursoConfirmarToggle] = useState<(CursoDivisionTurno & { activo?: boolean }) | null>(null);
  const [toggleando, setToggleando] = useState(false);

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getCursosDivisionTurno();
      setCursos(
        data.map((c) => ({
          ...c,
          activo: c.activo !== undefined ? c.activo : true,
        })),
      );
    } catch {
      setError('No se pudo cargar el listado de cursos y divisiones. Por favor, intentá nuevamente.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  // Métricas calculadas
  const totalActivos = useMemo(() => cursos.filter((c) => c.activo !== false).length, [cursos]);
  const totalInactivos = useMemo(() => cursos.filter((c) => c.activo === false).length, [cursos]);
  const cursosMañana = useMemo(
    () => cursos.filter((c) => c.activo !== false && c.turno.toLowerCase().includes('mañana')).length,
    [cursos],
  );
  const cursosTarde = useMemo(
    () => cursos.filter((c) => c.activo !== false && c.turno.toLowerCase().includes('tarde')).length,
    [cursos],
  );
  const capacidadTotal = useMemo(
    () => cursos.filter((c) => c.activo !== false).reduce((acc, c) => acc + (c.capacidad_maxima || 0), 0),
    [cursos],
  );

  // Filtrado reactivo
  const filtrados = useMemo(() => {
    const term = busqueda.trim().toLowerCase();

    return cursos.filter((c) => {
      // Filtro de estado
      if (filtroEstado === 'activos' && c.activo === false) return false;
      if (filtroEstado === 'inactivos' && c.activo !== false) return false;

      // Filtro de turno
      if (filtroTurno === 'mañana' && !c.turno.toLowerCase().includes('mañana')) return false;
      if (filtroTurno === 'tarde' && !c.turno.toLowerCase().includes('tarde')) return false;

      // Filtro de texto (busca por grado, división, turno, ID)
      if (!term) return true;

      const textoCurso = `${c.curso} ${c.curso}° grado año division ${c.division} turno ${c.turno} id #${c.id}`.toLowerCase();
      return (
        textoCurso.includes(term) ||
        String(c.curso).includes(term) ||
        c.division.toLowerCase().includes(term) ||
        c.turno.toLowerCase().includes(term)
      );
    });
  }, [cursos, busqueda, filtroTurno, filtroEstado]);

  // Manejo de inhabilitar / reactivar
  const handleToggleEstado = async () => {
    if (!cursoConfirmarToggle) return;
    const esActivo = cursoConfirmarToggle.activo !== false;
    setToggleando(true);
    setError('');
    setExito('');

    try {
      if (esActivo) {
        await inhabilitarCursoDivisionTurno(cursoConfirmarToggle.id);
        setCursos((prev) =>
          prev.map((c) => (c.id === cursoConfirmarToggle.id ? { ...c, activo: false } : c)),
        );
        if (cursoDetalle?.id === cursoConfirmarToggle.id) {
          setCursoDetalle((prev) => (prev ? { ...prev, activo: false } : null));
        }
        setExito(`El curso ${cursoConfirmarToggle.curso}° "${cursoConfirmarToggle.division}" fue inhabilitado.`);
      } else {
        await habilitarCursoDivisionTurno(cursoConfirmarToggle.id);
        setCursos((prev) =>
          prev.map((c) => (c.id === cursoConfirmarToggle.id ? { ...c, activo: true } : c)),
        );
        if (cursoDetalle?.id === cursoConfirmarToggle.id) {
          setCursoDetalle((prev) => (prev ? { ...prev, activo: true } : null));
        }
        setExito(`El curso ${cursoConfirmarToggle.curso}° "${cursoConfirmarToggle.division}" fue reactivado.`);
      }
      setCursoConfirmarToggle(null);
    } catch {
      setError(`No se pudo ${esActivo ? 'inhabilitar' : 'reactivar'} el curso. Intentá nuevamente.`);
    } finally {
      setToggleando(false);
    }
  };

  const handleCursoActualizado = (actualizado: CursoDivisionTurno) => {
    setCursos((prev) =>
      prev.map((c) => (c.id === actualizado.id ? { ...actualizado, activo: c.activo } : c)),
    );
    if (cursoDetalle?.id === actualizado.id) {
      setCursoDetalle({ ...actualizado, activo: cursoDetalle.activo });
    }
    setExito(`Curso ${actualizado.curso}° "${actualizado.division}" actualizado exitosamente.`);
  };

  return (
    <div className="space-y-6">
      {/* Encabezado con acción rápida */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Listado de Cursos / Divisiones"
          subtitle="Padrón institucional de grados, divisiones, turnos y capacidades áulicas."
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
            to="/admin/cursos/nuevo"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-primary-dark transition cursor-pointer"
          >
            <Plus className="size-4" />
            Cargar Curso
          </Link>
        </div>
      </div>

      {/* Alertas */}
      {error && <Alert variant="error" message={error} />}
      {exito && <Alert variant="success" message={exito} />}

      {/* Tarjetas de Métricas Institucionales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4 flex items-center gap-3.5 border-l-4 border-l-primary">
          <div className="grid size-11 place-items-center rounded-xl bg-primary-light text-primary shrink-0">
            <GraduationCap className="size-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-secondary">Cursos Activos</p>
            <p className="text-2xl font-black text-neutral">{totalActivos}</p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3.5 border-l-4 border-l-success">
          <div className="grid size-11 place-items-center rounded-xl bg-success/15 text-success shrink-0">
            <Clock className="size-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-secondary">Turno Mañana</p>
            <p className="text-2xl font-black text-neutral">{cursosMañana}</p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3.5 border-l-4 border-l-warning">
          <div className="grid size-11 place-items-center rounded-xl bg-warning/15 text-warning shrink-0">
            <Clock className="size-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-secondary">Turno Tarde</p>
            <p className="text-2xl font-black text-neutral">{cursosTarde}</p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3.5 border-l-4 border-l-primary/60">
          <div className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary shrink-0">
            <Users className="size-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-secondary">Capacidad Total</p>
            <p className="text-2xl font-black text-neutral">{capacidadTotal} bancas</p>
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
              placeholder="Buscar por año, división (ej. 1°, A) o turno..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface/50 pl-9 pr-9 py-2 text-sm text-neutral focus:border-primary focus:bg-white focus:outline-hidden transition"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                className="absolute right-3 top-2.5 text-secondary hover:text-neutral"
                aria-label="Limpiar búsqueda"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {/* Filtros de turno y selector de vista */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Pestañas de Turno */}
            <div className="flex rounded-xl border border-border/80 bg-surface/50 p-1">
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'mañana', label: 'Mañana' },
                  { id: 'tarde', label: 'Tarde' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFiltroTurno(t.id)}
                  className={`rounded-lg px-3 py-1 text-xs font-bold transition cursor-pointer ${
                    filtroTurno === t.id
                      ? 'bg-white text-primary shadow-2xs'
                      : 'text-secondary hover:text-neutral'
                  }`}
                >
                  {t.label}
                </button>
              ))}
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
            Todos ({cursos.length})
          </button>
        </div>
      </div>

      {/* Contenido principal */}
      {loading ? (
        <div className="card py-16 text-center">
          <Loader2 className="size-8 animate-spin mx-auto text-primary" />
          <p className="mt-3 text-sm font-semibold text-neutral">Cargando cursos y divisiones...</p>
          <p className="text-xs text-secondary">Obteniendo datos de la institución</p>
        </div>
      ) : filtrados.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No se encontraron cursos"
            subtitle={
              busqueda || filtroTurno !== 'todos' || filtroEstado !== 'todos'
                ? 'No hay registros que coincidan con los filtros o el término de búsqueda ingresado.'
                : 'Aún no se han registrado cursos ni divisiones en el sistema.'
            }
          >
            {busqueda || filtroTurno !== 'todos' || filtroEstado !== 'todos' ? (
              <button
                type="button"
                onClick={() => {
                  setBusqueda('');
                  setFiltroTurno('todos');
                  setFiltroEstado('todos');
                }}
                className="btn-outline text-xs cursor-pointer mt-2"
              >
                Limpiar filtros
              </button>
            ) : (
              <Link to="/admin/cursos/nuevo" className="btn-primary text-xs mt-2">
                Cargar primer curso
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
                  <th scope="col" className="px-5 py-3.5">Curso / División</th>
                  <th scope="col" className="px-5 py-3.5">Turno</th>
                  <th scope="col" className="px-5 py-3.5">Capacidad Máxima</th>
                  <th scope="col" className="px-5 py-3.5">Estado</th>
                  <th scope="col" className="px-5 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtrados.map((curso) => {
                  const esActivo = curso.activo !== false;
                  return (
                    <tr
                      key={curso.id}
                      className="hover:bg-surface/40 transition group"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary font-black shrink-0">
                            {curso.curso}°
                          </div>
                          <div>
                            <p className="font-bold text-neutral">
                              {curso.curso}° Año — División "{curso.division}"
                            </p>
                            <p className="text-xs text-secondary">Código #{curso.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-neutral">
                          <Clock className="size-3 text-secondary" />
                          {curso.turno}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1 text-sm font-semibold text-neutral">
                          <Users className="size-4 text-primary" />
                          {curso.capacidad_maxima} alumnos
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
                              setCursoDetalle(curso);
                              setModalDetalleAbierto(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-primary hover:bg-primary/10 transition cursor-pointer"
                            title="Ver ficha y materias"
                          >
                            <Eye className="size-3.5" />
                            Ficha
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCursoAEditar(curso);
                              setModalEdicionAbierto(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-secondary hover:bg-surface hover:text-neutral transition cursor-pointer"
                            title="Editar curso"
                          >
                            <Edit2 className="size-3.5" />
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => setCursoConfirmarToggle(curso)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                              esActivo
                                ? 'text-error/80 hover:bg-error/10 hover:text-error'
                                : 'text-success hover:bg-success/10'
                            }`}
                            title={esActivo ? 'Inhabilitar curso' : 'Reactivar curso'}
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
          {filtrados.map((curso) => {
            const esActivo = curso.activo !== false;
            return (
              <div
                key={curso.id}
                className="card p-5 flex flex-col justify-between hover:border-primary/40 hover:shadow-md transition group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="grid size-12 place-items-center rounded-xl bg-primary/10 text-primary font-black text-lg">
                        {curso.curso}°
                      </div>
                      <div>
                        <h3 className="font-bold text-base text-neutral">
                          {curso.curso}° "{curso.division}"
                        </h3>
                        <p className="text-xs text-secondary">Código #{curso.id}</p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${
                        esActivo ? 'bg-success/15 text-success' : 'bg-error/15 text-error'
                      }`}
                    >
                      {esActivo ? 'Activo' : 'Inhabilitado'}
                    </span>
                  </div>

                  <div className="space-y-2 py-3 border-y border-border/50 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-secondary">Turno:</span>
                      <span className="font-bold text-neutral flex items-center gap-1">
                        <Clock className="size-3.5 text-primary" /> {curso.turno}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-secondary">Capacidad máxima:</span>
                      <span className="font-bold text-neutral flex items-center gap-1">
                        <Users className="size-3.5 text-primary" /> {curso.capacidad_maxima} alumnos
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 mt-4 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCursoDetalle(curso);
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
                        setCursoAEditar(curso);
                        setModalEdicionAbierto(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-secondary hover:bg-surface hover:text-neutral transition cursor-pointer"
                      title="Editar curso"
                    >
                      <Edit2 className="size-3.5" /> Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setCursoConfirmarToggle(curso)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                        esActivo
                          ? 'text-error/80 hover:bg-error/10 hover:text-error'
                          : 'text-success hover:bg-success/10'
                      }`}
                      title={esActivo ? 'Inhabilitar curso' : 'Reactivar curso'}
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

      {/* Modal de Detalle Institucional (T30 y T33) */}
      <CursoDetailModal
        curso={cursoDetalle}
        isOpen={modalDetalleAbierto}
        onClose={() => {
          setModalDetalleAbierto(false);
          setCursoDetalle(null);
        }}
        onEditar={(c) => {
          setCursoAEditar(c);
          setModalEdicionAbierto(true);
        }}
        onToggleInhabilitar={(c) => setCursoConfirmarToggle(c)}
      />

      {/* Modal de Edición Rápida (T31) */}
      <CursoEditModal
        curso={cursoAEditar}
        isOpen={modalEdicionAbierto}
        onClose={() => {
          setModalEdicionAbierto(false);
          setCursoAEditar(null);
        }}
        onCursoActualizado={handleCursoActualizado}
      />

      {/* Modal de Confirmación de Inhabilitación / Reactivación (T32) */}
      {cursoConfirmarToggle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral/60 backdrop-blur-xs animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div
                className={`grid size-11 place-items-center rounded-xl shrink-0 ${
                  cursoConfirmarToggle.activo !== false
                    ? 'bg-error/15 text-error'
                    : 'bg-success/15 text-success'
                }`}
              >
                {cursoConfirmarToggle.activo !== false ? (
                  <AlertTriangle className="size-6" />
                ) : (
                  <CheckCircle2 className="size-6" />
                )}
              </div>
              <div>
                <h3 className="font-bold text-neutral text-base">
                  {cursoConfirmarToggle.activo !== false
                    ? '¿Inhabilitar curso / división?'
                    : '¿Reactivar curso / división?'}
                </h3>
                <p className="text-xs text-secondary">
                  {cursoConfirmarToggle.curso}° "{cursoConfirmarToggle.division}" — Turno {cursoConfirmarToggle.turno}
                </p>
              </div>
            </div>

            <p className="text-sm text-secondary leading-relaxed mb-6">
              {cursoConfirmarToggle.activo !== false
                ? 'Al inhabilitar este curso, no estará disponible para nuevas asignaciones de materias ni inscripciones de alumnos en el ciclo lectivo.'
                : 'Al reactivar este curso, volverá a estar habilitado para cursado, asignaciones académicas e inscripciones.'}
            </p>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setCursoConfirmarToggle(null)}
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
                  cursoConfirmarToggle.activo !== false
                    ? 'bg-error hover:bg-error/90'
                    : 'bg-success hover:bg-success/90'
                }`}
              >
                {toggleando ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : null}
                {cursoConfirmarToggle.activo !== false ? 'Sí, inhabilitar' : 'Sí, reactivar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
