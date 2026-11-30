import {
  AlertTriangle,
  BookCheck,
  BookOpen,
  BookPlus,
  BookX,
  CheckCircle2,
  Clock,
  Edit2,
  Eye,
  GraduationCap,
  LayoutGrid,
  List,
  Loader2,
  RefreshCw,
  School,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import MateriaDetailModal from '@/components/admin/MateriaDetailModal';
import MateriaEditModal from '@/components/admin/MateriaEditModal';
import { Alert, Button, EmptyState, PageHeader } from '@/components/ui';
import { PALETA_AVATARES } from '@/data/admin';
import { getCursosDivisionTurno } from '@/services/cursoDivisionTurnoService';
import { getDocentes, type DocenteApi } from '@/services/docenteService';
import {
  getMaterias,
  habilitarMateria,
  inhabilitarMateria,
} from '@/services/materiaService';
import type { CursoDivisionTurno } from '@/types/cursoDivisionTurno';
import type { Materia } from '@/types/materia';
import { iniciales } from '@/utils/session';

type FiltroEstado = 'activos' | 'inactivos' | 'todos';

export default function MateriasListPage() {
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [docentes, setDocentes] = useState<DocenteApi[]>([]);
  const [cursos, setCursos] = useState<CursoDivisionTurno[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  // Filtros y vistas
  const [busqueda, setBusqueda] = useState('');
  const [filtroTurno, setFiltroTurno] = useState<string>('todos');
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>('activos');
  const [vista, setVista] = useState<'tabla' | 'tarjetas'>('tabla');

  // Modales
  const [materiaDetalleId, setMateriaDetalleId] = useState<number | null>(null);
  const [materiaDetalleFallback, setMateriaDetalleFallback] = useState<Materia | null>(null);
  const [modalDetalleAbierto, setModalDetalleAbierto] = useState(false);

  const [materiaAEditar, setMateriaAEditar] = useState<Materia | null>(null);
  const [modalEdicionAbierto, setModalEdicionAbierto] = useState(false);

  const [materiaConfirmarToggle, setMateriaConfirmarToggle] = useState<Materia | null>(null);
  const [toggleando, setToggleando] = useState(false);

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [materiasData, docentesData, cursosData] = await Promise.all([
        getMaterias(),
        getDocentes().catch(() => [] as DocenteApi[]),
        getCursosDivisionTurno().catch(() => [] as CursoDivisionTurno[]),
      ]);

      setMaterias(
        materiasData.map((m) => ({
          ...m,
          activo: m.activo !== undefined ? m.activo : true,
        })),
      );
      setDocentes(docentesData);
      setCursos(cursosData);
    } catch {
      setError('No se pudo cargar el listado de materias. Por favor, intentá nuevamente.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  // Mapas auxiliares para resolución O(1)
  const mapaDocentes = useMemo(() => {
    const map = new Map<string, DocenteApi>();
    for (const d of docentes) {
      map.set(String(d.id), d);
    }
    return map;
  }, [docentes]);

  const mapaCursos = useMemo(() => {
    const map = new Map<number, CursoDivisionTurno>();
    for (const c of cursos) {
      map.set(c.id, c);
    }
    return map;
  }, [cursos]);

  const getDocente = useCallback(
    (docenteId: string) => mapaDocentes.get(docenteId),
    [mapaDocentes],
  );

  const getCurso = useCallback(
    (cursoId: number) => mapaCursos.get(cursoId),
    [mapaCursos],
  );

  // Métricas calculadas
  const totalActivas = useMemo(
    () => materias.filter((m) => m.activo !== false).length,
    [materias],
  );
  const totalInhabilitadas = useMemo(
    () => materias.filter((m) => m.activo === false).length,
    [materias],
  );
  const docentesConMateria = useMemo(() => {
    const activosDocentesIds = new Set(
      materias.filter((m) => m.activo !== false && m.docente_id).map((m) => m.docente_id),
    );
    return activosDocentesIds.size;
  }, [materias]);

  // Filtrado reactivo
  const filtradas = useMemo(() => {
    const term = busqueda.trim().toLowerCase();

    return materias.filter((m) => {
      // Filtro de estado
      if (filtroEstado === 'activos' && m.activo === false) return false;
      if (filtroEstado === 'inactivos' && m.activo !== false) return false;

      // Filtro de turno
      const cdt = getCurso(m.curso_division_turno_id);
      const turnoMateria = (m.turno || cdt?.turno || '').toLowerCase();
      if (filtroTurno !== 'todos' && !turnoMateria.includes(filtroTurno.toLowerCase())) {
        return false;
      }

      if (!term) return true;

      const doc = getDocente(m.docente_id);
      const nombreDocente = doc ? `${doc.first_name} ${doc.last_name}`.toLowerCase() : '';
      const cursoStr = cdt
        ? `${cdt.curso} ${cdt.division} ${cdt.turno}`.toLowerCase()
        : (m.curso_division || '').toLowerCase();

      return (
        m.nombre.toLowerCase().includes(term) ||
        (m.descripcion && m.descripcion.toLowerCase().includes(term)) ||
        nombreDocente.includes(term) ||
        cursoStr.includes(term) ||
        String(m.id).includes(term)
      );
    });
  }, [materias, busqueda, filtroEstado, filtroTurno, getDocente, getCurso]);

  // Inhabilitar / habilitar (T38)
  const handleToggleEstado = async () => {
    if (!materiaConfirmarToggle) return;
    const mat = materiaConfirmarToggle;
    const esActiva = mat.activo !== false;
    setToggleando(true);
    setError('');
    setExito('');

    try {
      if (esActiva) {
        await inhabilitarMateria(mat.id);
        setMaterias((prev) =>
          prev.map((item) => (item.id === mat.id ? { ...item, activo: false } : item)),
        );
        setExito(`La materia "${mat.nombre}" ha sido inhabilitada exitosamente.`);
      } else {
        await habilitarMateria(mat.id);
        setMaterias((prev) =>
          prev.map((item) => (item.id === mat.id ? { ...item, activo: true } : item)),
        );
        setExito(`La materia "${mat.nombre}" ha sido reactivada exitosamente.`);
      }
      setMateriaConfirmarToggle(null);
    } catch {
      setError(
        `No se pudo ${esActiva ? 'inhabilitar' : 'habilitar'} la materia "${mat.nombre}". Intentá nuevamente.`,
      );
    } finally {
      setToggleando(false);
    }
  };

  const handleMateriaUpdated = (updated: Materia) => {
    setMaterias((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    setExito(`Materia "${updated.nombre}" actualizada con éxito.`);
  };

  const abrirDetalle = (materia: Materia) => {
    setMateriaDetalleId(materia.id);
    setMateriaDetalleFallback(materia);
    setModalDetalleAbierto(true);
  };

  const abrirEdicion = (materia: Materia) => {
    setMateriaAEditar(materia);
    setModalEdicionAbierto(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestión de Materias"
        subtitle="Administrá el catálogo curricular, asignación docente y estado de materias"
        actions={
          <div className="flex items-center gap-2">
            <Button
              title="Recargar"
              variant="outline"
              onClick={cargarDatos}
              icon={<RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />}
            />
            <Link to="/admin/materias/nuevo">
              <Button
                title="Cargar materia"
                icon={<BookPlus className="size-4" aria-hidden />}
              />
            </Link>
          </div>
        }
      />

      {/* Alertas de Éxito y Error */}
      {exito ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800 flex items-center justify-between gap-2 animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-5 shrink-0 text-emerald-600" />
            <span>{exito}</span>
          </div>
          <button
            type="button"
            onClick={() => setExito('')}
            className="p-1 rounded-md text-emerald-600 hover:bg-emerald-100 cursor-pointer"
            aria-label="Cerrar notificación"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : null}

      {error ? <Alert message={error} /> : null}

      {/* 4 Tarjetas de Métricas Institucionales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4 flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <BookOpen className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-secondary truncate">Total Materias</p>
            <p className="text-xl font-bold text-neutral mt-0.5">{materias.length}</p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
            <BookCheck className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-secondary truncate">Materias Activas</p>
            <p className="text-xl font-bold text-neutral mt-0.5">{totalActivas}</p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 border border-rose-100">
            <BookX className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-secondary truncate">Inhabilitadas</p>
            <p className="text-xl font-bold text-neutral mt-0.5">{totalInhabilitadas}</p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 border border-sky-100">
            <School className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-secondary truncate">Docentes Asignados</p>
            <p className="text-xl font-bold text-neutral mt-0.5">{docentesConMateria}</p>
          </div>
        </div>
      </div>

      {/* Pestañas de Estado */}
      <div className="flex border-b border-border/50 gap-2">
        <button
          type="button"
          onClick={() => setFiltroEstado('activos')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
            filtroEstado === 'activos'
              ? 'border-primary text-primary'
              : 'border-transparent text-secondary hover:text-neutral'
          }`}
        >
          <BookCheck className="size-4" />
          <span>Materias Activas</span>
          <span className="badge bg-primary/10 text-primary text-xs">{totalActivas}</span>
        </button>

        <button
          type="button"
          onClick={() => setFiltroEstado('inactivos')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
            filtroEstado === 'inactivos'
              ? 'border-rose-600 text-rose-600'
              : 'border-transparent text-secondary hover:text-neutral'
          }`}
        >
          <BookX className="size-4" />
          <span>Inhabilitadas</span>
          <span className="badge bg-rose-50 text-rose-600 border border-rose-200 text-xs">
            {totalInhabilitadas}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFiltroEstado('todos')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
            filtroEstado === 'todos'
              ? 'border-neutral text-neutral'
              : 'border-transparent text-secondary hover:text-neutral'
          }`}
        >
          <Users className="size-4" />
          <span>Todas</span>
          <span className="badge bg-surface text-secondary text-xs">{materias.length}</span>
        </button>
      </div>

      {/* Barra de Búsqueda, Filtro de Turno y Switch de Vistas */}
      <div className="card p-4 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-outline"
              aria-hidden
            />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por materia, docente, curso, descripción..."
              aria-label="Buscar materia"
              className="field-input pl-11"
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

          <div className="flex items-center gap-2">
            <select
              value={filtroTurno}
              onChange={(e) => setFiltroTurno(e.target.value)}
              className="field-input py-2 pr-8 text-sm"
              aria-label="Filtrar por turno"
            >
              <option value="todos">Todos los turnos</option>
              <option value="mañana">Turno Mañana</option>
              <option value="tarde">Turno Tarde</option>
              <option value="noche">Turno Noche</option>
            </select>

            <div className="flex rounded-xl border border-border/50 bg-surface p-1">
              <button
                type="button"
                onClick={() => setVista('tabla')}
                title="Vista en tabla"
                className={`rounded-lg p-2 transition-colors cursor-pointer ${
                  vista === 'tabla'
                    ? 'bg-white text-primary shadow-xs'
                    : 'text-secondary hover:text-neutral'
                }`}
              >
                <List className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setVista('tarjetas')}
                title="Vista en tarjetas"
                className={`rounded-lg p-2 transition-colors cursor-pointer ${
                  vista === 'tarjetas'
                    ? 'bg-white text-primary shadow-xs'
                    : 'text-secondary hover:text-neutral'
                }`}
              >
                <LayoutGrid className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Contenido Principal */}
      {loading ? (
        <div className="card p-12 text-center text-secondary space-y-3">
          <Loader2 className="size-8 animate-spin mx-auto text-primary" />
          <p className="text-sm">Cargando materias escolares...</p>
        </div>
      ) : filtradas.length === 0 ? (
        <div className="card p-10">
          <EmptyState
            title="No se encontraron materias"
            subtitle={
              busqueda || filtroTurno !== 'todos'
                ? 'No hay materias que coincidan con los criterios de búsqueda aplicados.'
                : filtroEstado === 'inactivos'
                  ? 'No hay materias inhabilitadas registradas en el sistema.'
                  : 'Aún no se han registrado materias en el sistema escolar.'
            }
          />
        </div>
      ) : vista === 'tabla' ? (
        /* Vista de Tabla */
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm min-w-[760px]">
              <thead>
                <tr className="border-b border-border/50 bg-surface/50 text-xs font-semibold text-secondary uppercase tracking-wider">
                  <th className="py-3 px-3.5">Materia</th>
                  <th className="py-3 px-3.5">Curso / División</th>
                  <th className="py-3 px-3">Turno</th>
                  <th className="py-3 px-3.5">Docente Titular</th>
                  <th className="py-3 px-3 text-center">Estado</th>
                  <th className="py-3 px-3.5 text-right w-32 min-w-[110px]">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filtradas.map((m) => {
                  const esActiva = m.activo !== false;
                  const doc = getDocente(m.docente_id);
                  const cdt = getCurso(m.curso_division_turno_id);
                  const cursoLabel = m.curso_division
                    ? m.curso_division
                    : cdt
                      ? `${cdt.curso}° "${cdt.division}"`
                      : `Curso #${m.curso_division_turno_id}`;
                  const turnoLabel = m.turno || cdt?.turno || 'No especificado';

                  return (
                    <tr
                      key={m.id}
                      className="hover:bg-surface/30 transition-colors group"
                    >
                      <td className="py-2.5 px-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary font-bold">
                            <BookOpen className="size-4.5" />
                          </div>
                          <div className="min-w-0 max-w-[180px] lg:max-w-[220px] xl:max-w-xs">
                            <p className="font-bold text-neutral truncate">{m.nombre}</p>
                            <p className="text-xs text-secondary truncate">
                              {m.descripcion || 'Sin descripción'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-2.5 px-3.5 font-medium text-neutral whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <GraduationCap className="size-3.5 text-primary shrink-0" />
                          <span>{cursoLabel}</span>
                        </div>
                      </td>

                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface text-secondary border border-border/50">
                          <Clock className="size-3 text-outline" />
                          <span>{turnoLabel}</span>
                        </span>
                      </td>

                      <td className="py-2.5 px-3.5">
                        {doc ? (
                          <div className="flex items-center gap-2">
                            <div
                              className="flex size-7 shrink-0 items-center justify-center rounded-full font-bold text-[11px] text-white shadow-xs"
                              style={{
                                backgroundColor:
                                  PALETA_AVATARES[
                                    Math.abs(doc.first_name.charCodeAt(0) || 0) % PALETA_AVATARES.length
                                  ],
                              }}
                            >
                              {iniciales(doc)}
                            </div>
                            <span className="font-medium text-neutral text-xs truncate max-w-[140px] xl:max-w-[180px]">
                              Prof. {doc.first_name} {doc.last_name}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                            Sin asignar
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                            esActiva
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {esActiva ? 'Activa' : 'Inhabilitada'}
                        </span>
                      </td>

                      <td className="py-2.5 px-3.5 text-right w-32 min-w-[110px] whitespace-nowrap">
                        <div className="flex items-center justify-end gap-0.5">
                          <button
                            type="button"
                            onClick={() => abrirDetalle(m)}
                            title="Ver detalle de materia"
                            className="p-1.5 rounded-lg text-secondary hover:bg-surface hover:text-primary transition-colors cursor-pointer"
                          >
                            <Eye className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => abrirEdicion(m)}
                            title="Editar materia"
                            className="p-1.5 rounded-lg text-secondary hover:bg-surface hover:text-primary transition-colors cursor-pointer"
                          >
                            <Edit2 className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setMateriaConfirmarToggle(m)}
                            title={esActiva ? 'Inhabilitar materia' : 'Habilitar materia'}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              esActiva
                                ? 'text-secondary hover:bg-rose-50 hover:text-rose-600'
                                : 'text-secondary hover:bg-emerald-50 hover:text-emerald-600'
                            }`}
                          >
                            <Trash2 className="size-4" />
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
        /* Vista en Tarjetas */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtradas.map((m) => {
            const esActiva = m.activo !== false;
            const doc = getDocente(m.docente_id);
            const cdt = getCurso(m.curso_division_turno_id);
            const cursoLabel = m.curso_division
              ? m.curso_division
              : cdt
                ? `${cdt.curso}° "${cdt.division}"`
                : `Curso #${m.curso_division_turno_id}`;
            const turnoLabel = m.turno || cdt?.turno || 'No especificado';

            return (
              <div
                key={m.id}
                className="card p-5 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow border border-border/50"
              >
                <div className="space-y-3">
                  {/* Cabecera Tarjeta: Icono + Título + Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary font-bold">
                        <BookOpen className="size-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-bold text-neutral text-base truncate">{m.nombre}</h4>
                        <div className="flex items-center gap-1.5 text-xs text-secondary mt-0.5">
                          <GraduationCap className="size-3.5 text-primary shrink-0" />
                          <span className="truncate">{cursoLabel}</span>
                        </div>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                        esActiva
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {esActiva ? 'Activa' : 'Inhabilitada'}
                    </span>
                  </div>

                  {/* Descripción */}
                  <p className="text-xs text-secondary line-clamp-2 bg-surface/40 p-2.5 rounded-lg border border-border/40">
                    {m.descripcion || 'Sin descripción adicional registrada.'}
                  </p>

                  {/* Metadatos: Turno y Docente */}
                  <div className="space-y-2 pt-1 border-t border-border/40 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-secondary flex items-center gap-1">
                        <Clock className="size-3 text-outline" />
                        Turno:
                      </span>
                      <span className="font-semibold text-neutral">{turnoLabel}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-secondary flex items-center gap-1">
                        <School className="size-3 text-outline" />
                        Docente:
                      </span>
                      {doc ? (
                        <span className="font-medium text-neutral truncate max-w-[150px]">
                          Prof. {doc.first_name} {doc.last_name}
                        </span>
                      ) : (
                        <span className="text-amber-700 font-medium">Sin asignar</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Acciones de la Tarjeta */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/50">
                  <button
                    type="button"
                    onClick={() => setMateriaConfirmarToggle(m)}
                    className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                      esActiva
                        ? 'text-rose-600 hover:bg-rose-50'
                        : 'text-emerald-600 hover:bg-emerald-50'
                    }`}
                  >
                    {esActiva ? 'Inhabilitar' : 'Habilitar'}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <Button
                      title="Editar"
                      variant="outline"
                      className="px-2.5 py-1 text-xs"
                      icon={<Edit2 className="size-3.5" />}
                      onClick={() => abrirEdicion(m)}
                    />
                    <Button
                      title="Ficha"
                      className="px-2.5 py-1 text-xs"
                      icon={<Eye className="size-3.5" />}
                      onClick={() => abrirDetalle(m)}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Detalle (T36) */}
      <MateriaDetailModal
        materiaId={materiaDetalleId}
        materiaFallback={materiaDetalleFallback}
        docentes={docentes}
        cursos={cursos}
        isOpen={modalDetalleAbierto}
        onClose={() => {
          setModalDetalleAbierto(false);
          setMateriaDetalleId(null);
          setMateriaDetalleFallback(null);
        }}
        onEdit={(mat) => {
          setModalDetalleAbierto(false);
          abrirEdicion(mat);
        }}
        onToggleInhabilitar={(mat) => {
          setModalDetalleAbierto(false);
          setMateriaConfirmarToggle(mat);
        }}
      />

      {/* Modal de Edición (T37) */}
      <MateriaEditModal
        materia={materiaAEditar}
        cursos={cursos}
        docentes={docentes}
        isOpen={modalEdicionAbierto}
        onClose={() => {
          setModalEdicionAbierto(false);
          setMateriaAEditar(null);
        }}
        onMateriaUpdated={handleMateriaUpdated}
      />

      {/* Modal de Confirmación para Inhabilitar / Habilitar (T38) */}
      {materiaConfirmarToggle ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl border border-border/50 p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3.5">
              <div
                className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
                  materiaConfirmarToggle.activo !== false
                    ? 'bg-rose-100 text-rose-600'
                    : 'bg-emerald-100 text-emerald-600'
                }`}
              >
                <AlertTriangle className="size-6" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-neutral">
                  {materiaConfirmarToggle.activo !== false
                    ? '¿Inhabilitar materia?'
                    : '¿Reactivar materia?'}
                </h3>
                <p className="text-xs text-secondary mt-1 leading-relaxed">
                  {materiaConfirmarToggle.activo !== false
                    ? `La materia "${materiaConfirmarToggle.nombre}" quedará inactiva y no se permitirán nuevas inscripciones hasta que se vuelva a habilitar.`
                    : `La materia "${materiaConfirmarToggle.nombre}" volverá a estar activa en el plan curricular institucional.`}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-border/50">
              <Button
                title="Cancelar"
                variant="outline"
                disabled={toggleando}
                onClick={() => setMateriaConfirmarToggle(null)}
              />
              <Button
                title={
                  toggleando
                    ? 'Procesando...'
                    : materiaConfirmarToggle.activo !== false
                      ? 'Sí, inhabilitar'
                      : 'Sí, reactivar'
                }
                disabled={toggleando}
                onClick={handleToggleEstado}
                className={
                  materiaConfirmarToggle.activo !== false
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }
                icon={
                  toggleando ? (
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
