import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Edit2,
  Eye,
  GraduationCap,
  HeartHandshake,
  IdCard,
  LayoutGrid,
  List,
  Loader2,
  RefreshCw,
  School,
  Search,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AlumnoDetailModal from '@/components/admin/AlumnoDetailModal';
import AlumnoEditModal from '@/components/admin/AlumnoEditModal';
import { Alert, Button, EmptyState, PageHeader } from '@/components/ui';
import { PALETA_AVATARES } from '@/data/admin';
import {
  getAlumnos,
  getCursosDivisionTurno,
  habilitarAlumno,
  inhabilitarAlumno,
} from '@/services/alumnoService';
import type { AlumnoApi, CursoDivisionTurno } from '@/types/alumno';
import { iniciales } from '@/utils/session';

function formatearDni(dni: number): string {
  return dni.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export default function AlumnosListPage() {
  const [alumnos, setAlumnos] = useState<AlumnoApi[]>([]);
  const [cursos, setCursos] = useState<CursoDivisionTurno[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [filtroCurso, setFiltroCurso] = useState<string>('todos');
  const [filtroEstado, setFiltroEstado] = useState<'activos' | 'inactivos' | 'todos'>('activos');
  const [vista, setVista] = useState<'tabla' | 'tarjetas'>('tabla');

  // Modales
  const [alumnoDetalle, setAlumnoDetalle] = useState<AlumnoApi | null>(null);
  const [modalDetalleAbierto, setModalDetalleAbierto] = useState(false);

  const [alumnoAEditar, setAlumnoAEditar] = useState<AlumnoApi | null>(null);
  const [modalEdicionAbierto, setModalEdicionAbierto] = useState(false);

  const [alumnoConfirmarToggle, setAlumnoConfirmarToggle] = useState<AlumnoApi | null>(null);
  const [toggleando, setToggleando] = useState(false);

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [alumnosData, cursosData] = await Promise.all([
        getAlumnos(),
        getCursosDivisionTurno().catch(() => [] as CursoDivisionTurno[]),
      ]);
      // Asegurar que cada alumno tenga la propiedad activo por defecto en true si no viene definida
      setAlumnos(
        alumnosData.map((a) => ({
          ...a,
          activo: a.activo !== undefined ? a.activo : true,
        })),
      );
      setCursos(cursosData);
    } catch {
      setError('No se pudo cargar el listado de alumnos. Por favor, intentá nuevamente.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  // Contadores de métricas
  const totalActivos = useMemo(() => alumnos.filter((a) => a.activo !== false).length, [alumnos]);
  const totalInactivos = useMemo(() => alumnos.filter((a) => a.activo === false).length, [alumnos]);
  const cursosUnicos = useMemo(() => {
    const set = new Set(alumnos.map((a) => a.curso_division).filter(Boolean));
    return set.size;
  }, [alumnos]);

  // Filtrado reactivo
  const filtrados = useMemo(() => {
    const term = busqueda.trim().toLowerCase();
    const termClean = term.replace(/[.\s]/g, '');

    return alumnos.filter((alumno) => {
      // Filtro por texto (Nombre, Apellido, DNI con y sin formato, Usuario, Curso)
      const fullName = `${alumno.first_name} ${alumno.last_name}`.toLowerCase();
      const dniStr = String(alumno.dni);
      const dniFormateado = formatearDni(alumno.dni).toLowerCase();

      const matchTexto =
        !term ||
        fullName.includes(term) ||
        dniStr.includes(termClean) ||
        dniFormateado.includes(term) ||
        (alumno.username && alumno.username.toLowerCase().includes(term)) ||
        (alumno.curso_division && alumno.curso_division.toLowerCase().includes(term));

      // Filtro por Curso (comparación tolerante y normalizada)
      const alumnoCursoNorm = (alumno.curso_division || '').replace(/["'\s]/g, '').toLowerCase();
      const filtroCursoNorm = filtroCurso.replace(/["'\s]/g, '').toLowerCase();

      const matchCurso =
        filtroCurso === 'todos' ||
        alumno.curso_division === filtroCurso ||
        String(alumno.curso_division_turno_id) === filtroCurso ||
        alumnoCursoNorm === filtroCursoNorm;

      // Filtro por Estado
      const esActivo = alumno.activo !== false;
      const matchEstado =
        filtroEstado === 'todos' ||
        (filtroEstado === 'activos' && esActivo) ||
        (filtroEstado === 'inactivos' && !esActivo);

      return matchTexto && matchCurso && matchEstado;
    });
  }, [alumnos, busqueda, filtroCurso, filtroEstado]);

  // Acciones
  const abrirDetalle = (alumno: AlumnoApi) => {
    setAlumnoDetalle(alumno);
    setModalDetalleAbierto(true);
  };

  const abrirEdicion = (alumno: AlumnoApi) => {
    setAlumnoAEditar(alumno);
    setModalEdicionAbierto(true);
  };

  const handleAlumnoActualizado = (actualizado: AlumnoApi) => {
    setAlumnos((prev) =>
      prev.map((a) => (a.id === actualizado.id ? { ...a, ...actualizado } : a)),
    );
    if (alumnoDetalle && alumnoDetalle.id === actualizado.id) {
      setAlumnoDetalle((prev) => (prev ? { ...prev, ...actualizado } : null));
    }
    setExito(`El alumno ${actualizado.first_name} ${actualizado.last_name} fue actualizado con éxito.`);
    setTimeout(() => setExito(''), 4000);
  };

  const handleToggleEstado = async (alumno: AlumnoApi) => {
    const esActivo = alumno.activo !== false;
    setToggleando(true);
    setError('');
    try {
      if (esActivo) {
        await inhabilitarAlumno(alumno.id);
        const updated: AlumnoApi = { ...alumno, activo: false };
        setAlumnos((prev) => prev.map((a) => (a.id === alumno.id ? updated : a)));
        if (alumnoDetalle && alumnoDetalle.id === alumno.id) {
          setAlumnoDetalle(updated);
        }
        setExito(`El alumno ${alumno.first_name} ${alumno.last_name} fue inhabilitado.`);
      } else {
        await habilitarAlumno(alumno.id);
        const updated: AlumnoApi = { ...alumno, activo: true };
        setAlumnos((prev) => prev.map((a) => (a.id === alumno.id ? updated : a)));
        if (alumnoDetalle && alumnoDetalle.id === alumno.id) {
          setAlumnoDetalle(updated);
        }
        setExito(`El alumno ${alumno.first_name} ${alumno.last_name} fue reactivado con éxito.`);
      }
      setTimeout(() => setExito(''), 4000);
    } catch {
      setError(
        `No se pudo ${esActivo ? 'inhabilitar' : 'habilitar'} el alumno. Por favor intentá nuevamente.`,
      );
    } finally {
      setToggleando(false);
      setAlumnoConfirmarToggle(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestión de Alumnos"
        subtitle={`${alumnos.length} alumno${alumnos.length === 1 ? '' : 's'} registrado${alumnos.length === 1 ? '' : 's'} en el ciclo lectivo actual`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              title="Actualizar datos"
              variant="outline"
              onClick={cargarDatos}
              disabled={loading}
              icon={<RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} aria-hidden />}
            />
            <Link to="/admin/vinculos">
              <Button
                title="Vínculos Tutor-Alumno"
                variant="outline"
                icon={<HeartHandshake className="size-4 text-primary" aria-hidden />}
              />
            </Link>
            <Link to="/admin/alumnos/nuevo">
              <Button title="Cargar Alumno" icon={<UserPlus className="size-4" aria-hidden />} />
            </Link>
          </div>
        }
      />

      {error ? <Alert variant="error" message={error} /> : null}
      {exito ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-50 p-4 text-sm font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-300">
          <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
          <span>{exito}</span>
        </div>
      ) : null}

      {/* Tarjetas de Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="flex items-center gap-3.5 p-4 rounded-xl bg-white border border-outline-variant/60 shadow-2xs">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Users className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-2xs font-semibold uppercase text-secondary">
              Total Alumnos
            </p>
            <p className="text-xl font-bold text-on-surface">{alumnos.length}</p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 p-4 rounded-xl bg-white border border-outline-variant/60 shadow-2xs">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50">
            <UserCheck className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-2xs font-semibold uppercase text-secondary">
              Alumnos Activos
            </p>
            <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400">{totalActivos}</p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 p-4 rounded-xl bg-white border border-outline-variant/60 shadow-2xs">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/50">
            <UserX className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-2xs font-semibold uppercase text-secondary">
              Inhabilitados
            </p>
            <p className="text-xl font-bold text-rose-700 dark:text-rose-400">{totalInactivos}</p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 p-4 rounded-xl bg-white border border-outline-variant/60 shadow-2xs">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50">
            <School className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-2xs font-semibold uppercase text-secondary">
              Cursos Activos
            </p>
            <p className="text-xl font-bold text-indigo-700 dark:text-indigo-400">{cursosUnicos}</p>
          </div>
        </div>
      </div>

      {/* Controles de Vista, Pestañas y Búsqueda */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-outline-variant/60 pb-3">
          {/* Pestañas de estado */}
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setFiltroEstado('activos')}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                filtroEstado === 'activos'
                  ? 'bg-primary text-white shadow-2xs'
                  : 'text-secondary hover:text-on-surface hover:bg-surface-container'
              }`}
            >
              <UserCheck className="size-4" />
              <span>Activos</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-xs ${
                  filtroEstado === 'activos' ? 'bg-white/20 text-white' : 'bg-surface-container-high text-secondary'
                }`}
              >
                {totalActivos}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFiltroEstado('inactivos')}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                filtroEstado === 'inactivos'
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'text-secondary hover:text-on-surface hover:bg-surface-container'
              }`}
            >
              <UserX className="size-4" />
              <span>Inhabilitados</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-xs ${
                  filtroEstado === 'inactivos' ? 'bg-white/20 text-white' : 'bg-surface-container-high text-secondary'
                }`}
              >
                {totalInactivos}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFiltroEstado('todos')}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                filtroEstado === 'todos'
                  ? 'bg-secondary text-white shadow-2xs'
                  : 'text-secondary hover:text-on-surface hover:bg-surface-container'
              }`}
            >
              <Users className="size-4" />
              <span>Todos</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-xs ${
                  filtroEstado === 'todos' ? 'bg-white/20 text-white' : 'bg-surface-container-high text-secondary'
                }`}
              >
                {alumnos.length}
              </span>
            </button>
          </div>

          {/* Toggle de Vista Tabla / Tarjetas */}
          <div className="flex items-center gap-1 self-end sm:self-auto rounded-lg border border-outline-variant/60 bg-white p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setVista('tabla')}
              className={`p-1.5 rounded-md text-sm transition-colors cursor-pointer ${
                vista === 'tabla'
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-secondary hover:text-on-surface'
              }`}
              title="Vista de Tabla"
              aria-label="Vista de Tabla"
            >
              <List className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setVista('tarjetas')}
              className={`p-1.5 rounded-md text-sm transition-colors cursor-pointer ${
                vista === 'tarjetas'
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-secondary hover:text-on-surface'
              }`}
              title="Vista de Tarjetas"
              aria-label="Vista de Tarjetas"
            >
              <LayoutGrid className="size-4" />
            </button>
          </div>
        </div>

        {/* Barra de Filtros: Buscador reactivo y Selector de Curso */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-outline"
              aria-hidden
            />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, apellido, DNI, usuario o curso..."
              aria-label="Buscar alumno"
              className="field-input pl-10 pr-9 text-sm"
            />
            {busqueda ? (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded p-1 text-outline hover:text-secondary"
                aria-label="Limpiar búsqueda"
              >
                <X className="size-4" aria-hidden />
              </button>
            ) : null}
          </div>

          <div className="w-full md:w-64">
            <select
              value={filtroCurso}
              onChange={(e) => setFiltroCurso(e.target.value)}
              className="field-input text-sm cursor-pointer"
              aria-label="Filtrar por curso"
            >
              <option value="todos">Todos los cursos</option>
              {cursos.length > 0 ? (
                cursos.map((c) => (
                  <option key={c.id} value={`${c.curso}°${c.division} - ${c.turno}`}>
                    {c.curso}° &quot;{c.division}&quot; - {c.turno}
                  </option>
                ))
              ) : (
                Array.from(new Set(alumnos.map((a) => a.curso_division).filter(Boolean))).map(
                  (cursoStr) => (
                    <option key={cursoStr} value={cursoStr}>
                      {cursoStr}
                    </option>
                  ),
                )
              )}
            </select>
          </div>
        </div>
      </div>

      {/* Contenido Principal: Cargando / Vacío / Tabla / Tarjetas */}
      {loading ? (
        <div className="flex flex-col items-center justify-center p-16 text-center bg-white rounded-2xl border border-outline-variant/60 shadow-2xs">
          <Loader2 className="size-8 animate-spin text-primary mb-3" aria-hidden />
          <p className="text-base font-semibold text-on-surface">Cargando listado de alumnos...</p>
          <p className="text-xs text-secondary mt-1">Conectando con el servidor institucional</p>
        </div>
      ) : filtrados.length === 0 ? (
        <EmptyState
          icon={Users}
          title={
            busqueda || filtroCurso !== 'todos' || filtroEstado !== 'activos'
              ? 'No se encontraron alumnos'
              : 'No hay alumnos registrados'
          }
          subtitle={
            busqueda || filtroCurso !== 'todos' || filtroEstado !== 'activos'
              ? 'Probá ajustando los términos de búsqueda o cambiando los filtros seleccionados.'
              : 'Comenzá cargando los alumnos correspondientes a este ciclo lectivo.'
          }
        >
          {busqueda || filtroCurso !== 'todos' || filtroEstado !== 'activos' ? (
            <Button
              title="Restablecer filtros"
              variant="outline"
              onClick={() => {
                setBusqueda('');
                setFiltroCurso('todos');
                setFiltroEstado('activos');
              }}
            />
          ) : (
            <Link to="/admin/alumnos/nuevo">
              <Button title="Cargar primer alumno" icon={<UserPlus className="size-4" aria-hidden />} />
            </Link>
          )}
        </EmptyState>
      ) : vista === 'tabla' ? (
        /* VISTA TABLA DESKTOP */
        <div className="overflow-hidden rounded-2xl bg-white border border-outline-variant/60 shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant/60 bg-surface-container/50 text-2xs font-bold uppercase tracking-wider text-secondary">
                  <th scope="col" className="px-4 py-3">
                    Alumno
                  </th>
                  <th scope="col" className="px-3 py-3">
                    DNI
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Curso y División
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Fecha Nac.
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Estado
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40 text-sm">
                {filtrados.map((alumno, index) => {
                  const esActivo = alumno.activo !== false;
                  return (
                    <tr
                      key={alumno.id}
                      className="hover:bg-surface-container/30 transition-colors group"
                    >
                      {/* Columna Alumno */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="grid size-8.5 shrink-0 place-items-center rounded-full text-xs font-bold text-white shadow-2xs"
                            style={{
                              backgroundColor: PALETA_AVATARES[index % PALETA_AVATARES.length],
                            }}
                          >
                            {iniciales({
                              first_name: alumno.first_name,
                              last_name: alumno.last_name,
                            })}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-on-surface truncate leading-tight">
                              {alumno.first_name} {alumno.last_name}
                            </p>
                            <p className="text-2xs text-secondary truncate">
                              @{alumno.username || 'sin-usuario'}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Columna DNI */}
                      <td className="px-3 py-3 text-on-surface font-medium whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-xs text-secondary bg-surface-container px-2 py-0.5 rounded-md font-mono">
                          <IdCard className="size-3 text-secondary/70" />
                          {formatearDni(alumno.dni)}
                        </span>
                      </td>

                      {/* Columna Curso */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                          <GraduationCap className="size-3.5 shrink-0" />
                          {alumno.curso_division || 'Sin curso'}
                        </span>
                      </td>

                      {/* Columna Fecha Nacimiento */}
                      <td className="px-3 py-3 text-secondary text-xs whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="size-3 text-secondary/60" />
                          {alumno.fecha_nacimiento || 'No registrada'}
                        </span>
                      </td>

                      {/* Columna Estado */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        {esActivo ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 dark:bg-emerald-950/40 dark:text-emerald-400">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            Activo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/60 dark:bg-rose-950/40 dark:text-rose-400">
                            <span className="size-1.5 rounded-full bg-rose-500" />
                            Inhabilitado
                          </span>
                        )}
                      </td>

                      {/* Columna Acciones */}
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => abrirDetalle(alumno)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-secondary hover:text-primary hover:bg-primary/5 transition-colors cursor-pointer"
                            title="Ver ficha completa de alumno"
                          >
                            <Eye className="size-3.5" />
                            <span className="hidden sm:inline">Detalle</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => abrirEdicion(alumno)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-secondary hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                            title="Editar datos del alumno"
                          >
                            <Edit2 className="size-3.5" />
                            <span className="hidden sm:inline">Editar</span>
                          </button>

                          {esActivo ? (
                            <button
                              type="button"
                              onClick={() => setAlumnoConfirmarToggle(alumno)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-secondary hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Inhabilitar alumno"
                            >
                              <UserX className="size-3.5" />
                              <span className="hidden sm:inline">Inhabilitar</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setAlumnoConfirmarToggle(alumno)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-secondary hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                              title="Reactivar alumno"
                            >
                              <UserCheck className="size-3.5" />
                              <span className="hidden sm:inline">Habilitar</span>
                            </button>
                          )}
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
        /* VISTA TARJETAS RESPONSIVE */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtrados.map((alumno, index) => {
            const esActivo = alumno.activo !== false;
            return (
              <div
                key={alumno.id}
                className="flex flex-col justify-between p-4.5 rounded-2xl bg-white border border-outline-variant/60 shadow-2xs hover:shadow-xs transition-shadow"
              >
                <div>
                  <div className="flex items-start justify-between gap-2.5 mb-3">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span
                        className="grid size-10 shrink-0 place-items-center rounded-full text-xs font-bold text-white shadow-2xs"
                        style={{
                          backgroundColor: PALETA_AVATARES[index % PALETA_AVATARES.length],
                        }}
                      >
                        {iniciales({
                          first_name: alumno.first_name,
                          last_name: alumno.last_name,
                        })}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-on-surface truncate text-sm leading-tight">
                          {alumno.first_name} {alumno.last_name}
                        </p>
                        <p className="text-2xs text-secondary truncate">
                          @{alumno.username || 'sin-usuario'}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {esActivo ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-2xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 dark:bg-emerald-950/40 dark:text-emerald-400">
                          <span className="size-1.5 rounded-full bg-emerald-500" />
                          Activo
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-2xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/60 dark:bg-rose-950/40 dark:text-rose-400">
                          <span className="size-1.5 rounded-full bg-rose-500" />
                          Inactivo
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 py-2 border-y border-outline-variant/40 text-xs">
                    <div className="flex items-center justify-between text-secondary">
                      <span className="flex items-center gap-1.5">
                        <IdCard className="size-3.5 text-secondary/70" />
                        DNI
                      </span>
                      <span className="font-mono font-medium text-on-surface">
                        {formatearDni(alumno.dni)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-secondary">
                      <span className="flex items-center gap-1.5">
                        <GraduationCap className="size-3.5 text-secondary/70" />
                        Curso
                      </span>
                      <span className="font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                        {alumno.curso_division || 'Sin curso'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-secondary">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="size-3.5 text-secondary/70" />
                        Nacimiento
                      </span>
                      <span className="text-on-surface font-medium">
                        {alumno.fecha_nacimiento || 'No registrada'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 mt-4 pt-2">
                  <button
                    type="button"
                    onClick={() => abrirDetalle(alumno)}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium text-secondary hover:text-primary hover:bg-primary/5 border border-outline-variant/60 transition-colors cursor-pointer"
                  >
                    <Eye className="size-3.5" />
                    <span>Ficha</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => abrirEdicion(alumno)}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium text-secondary hover:text-amber-600 hover:bg-amber-50 border border-outline-variant/60 transition-colors cursor-pointer"
                  >
                    <Edit2 className="size-3.5" />
                    <span>Editar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAlumnoConfirmarToggle(alumno)}
                    className={`py-1.5 px-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      esActivo
                        ? 'text-rose-600 border-rose-200/60 hover:bg-rose-50'
                        : 'text-emerald-600 border-emerald-200/60 hover:bg-emerald-50'
                    }`}
                    title={esActivo ? 'Inhabilitar alumno' : 'Reactivar alumno'}
                  >
                    {esActivo ? <UserX className="size-3.5" /> : <UserCheck className="size-3.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Detalle de Alumno (T9) */}
      <AlumnoDetailModal
        alumno={alumnoDetalle}
        isOpen={modalDetalleAbierto}
        onClose={() => setModalDetalleAbierto(false)}
        onEditar={(a) => {
          setModalDetalleAbierto(false);
          abrirEdicion(a);
        }}
        onToggleInhabilitar={(a) => {
          setModalDetalleAbierto(false);
          setAlumnoConfirmarToggle(a);
        }}
      />

      {/* Modal de Edición de Alumno (T10) */}
      <AlumnoEditModal
        alumno={alumnoAEditar}
        isOpen={modalEdicionAbierto}
        onClose={() => setModalEdicionAbierto(false)}
        onAlumnoActualizado={handleAlumnoActualizado}
        cursos={cursos}
      />

      {/* Diálogo de Confirmación para Inhabilitar / Habilitar Alumno (T11) */}
      {alumnoConfirmarToggle ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-outline-variant/60 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start gap-4">
              <div
                className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
                  alumnoConfirmarToggle.activo !== false
                    ? 'bg-rose-50 text-rose-600'
                    : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                {alumnoConfirmarToggle.activo !== false ? (
                  <AlertTriangle className="size-6" />
                ) : (
                  <UserCheck className="size-6" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-on-surface">
                  {alumnoConfirmarToggle.activo !== false
                    ? '¿Inhabilitar alumno?'
                    : '¿Reactivar alumno?'}
                </h3>
                <p className="mt-1.5 text-sm text-secondary leading-relaxed">
                  {alumnoConfirmarToggle.activo !== false ? (
                    <>
                      ¿Estás seguro de que deseás inhabilitar a{' '}
                      <strong className="text-on-surface">
                        {alumnoConfirmarToggle.first_name} {alumnoConfirmarToggle.last_name}
                      </strong>{' '}
                      (DNI {formatearDni(alumnoConfirmarToggle.dni)})? Su usuario perderá acceso al
                      sistema institucional. Podrás reactivarlo en cualquier momento desde la pestaña de
                      Inhabilitados.
                    </>
                  ) : (
                    <>
                      ¿Deseás reactivar a{' '}
                      <strong className="text-on-surface">
                        {alumnoConfirmarToggle.first_name} {alumnoConfirmarToggle.last_name}
                      </strong>{' '}
                      (DNI {formatearDni(alumnoConfirmarToggle.dni)})? Su usuario volverá a estar
                      activo con acceso regular.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <Button
                title="Cancelar"
                variant="outline"
                disabled={toggleando}
                onClick={() => setAlumnoConfirmarToggle(null)}
              />
              <Button
                title={
                  toggleando
                    ? 'Procesando...'
                    : alumnoConfirmarToggle.activo !== false
                    ? 'Sí, inhabilitar'
                    : 'Sí, reactivar'
                }
                variant={alumnoConfirmarToggle.activo !== false ? 'danger' : 'primary'}
                disabled={toggleando}
                onClick={() => handleToggleEstado(alumnoConfirmarToggle)}
                icon={
                  toggleando ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : alumnoConfirmarToggle.activo !== false ? (
                    <UserX className="size-4" aria-hidden />
                  ) : (
                    <UserCheck className="size-4" aria-hidden />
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
