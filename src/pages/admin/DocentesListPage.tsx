import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Edit2,
  Eye,
  IdCard,
  LayoutGrid,
  List,
  Loader2,
  Phone,
  RefreshCw,
  Search,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import DocenteDetailModal from '@/components/admin/DocenteDetailModal';
import DocenteEditModal from '@/components/admin/DocenteEditModal';
import { Alert, Button, EmptyState, PageHeader } from '@/components/ui';
import { PALETA_AVATARES } from '@/data/admin';
import {
  getDocentes,
  habilitarDocente,
  inhabilitarDocente,
} from '@/services/docenteService';
import type { DocenteApi } from '@/types/docente';
import { iniciales } from '@/utils/session';

function formatearDni(dni: number | string): string {
  return String(dni).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export default function DocentesListPage() {
  const [docentes, setDocentes] = useState<DocenteApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'activos' | 'inactivos' | 'todos'>('activos');
  const [vista, setVista] = useState<'tabla' | 'tarjetas'>('tabla');

  // Modales
  const [docenteDetalle, setDocenteDetalle] = useState<DocenteApi | null>(null);
  const [modalDetalleAbierto, setModalDetalleAbierto] = useState(false);

  const [docenteAEditar, setDocenteAEditar] = useState<DocenteApi | null>(null);
  const [modalEdicionAbierto, setModalEdicionAbierto] = useState(false);

  const [docenteConfirmarToggle, setDocenteConfirmarToggle] = useState<DocenteApi | null>(null);
  const [toggleando, setToggleando] = useState(false);

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getDocentes();
      setDocentes(
        data.map((d) => ({
          ...d,
          activo: d.activo !== undefined ? d.activo : true,
        })),
      );
    } catch {
      setError('No se pudo cargar el listado de docentes. Por favor, intentá nuevamente.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  // Contadores de métricas
  const totalActivos = useMemo(() => docentes.filter((d) => d.activo !== false).length, [docentes]);
  const totalInactivos = useMemo(() => docentes.filter((d) => d.activo === false).length, [docentes]);

  // Filtrado reactivo tolerante
  const filtrados = useMemo(() => {
    const term = busqueda.trim().toLowerCase();
    const termClean = term.replace(/[.\s]/g, '');

    return docentes.filter((docente) => {
      const fullName = `${docente.first_name} ${docente.last_name}`.toLowerCase();
      const dniStr = String(docente.dni);
      const dniFormateado = formatearDni(docente.dni).toLowerCase();

      const matchTexto =
        !term ||
        fullName.includes(term) ||
        dniStr.includes(termClean) ||
        dniFormateado.includes(term) ||
        (docente.username && docente.username.toLowerCase().includes(term)) ||
        (docente.telephone && docente.telephone.includes(term));

      const esActivo = docente.activo !== false;
      const matchEstado =
        filtroEstado === 'todos' ||
        (filtroEstado === 'activos' && esActivo) ||
        (filtroEstado === 'inactivos' && !esActivo);

      return matchTexto && matchEstado;
    });
  }, [docentes, busqueda, filtroEstado]);

  // Acciones
  const abrirDetalle = (docente: DocenteApi) => {
    setDocenteDetalle(docente);
    setModalDetalleAbierto(true);
  };

  const abrirEdicion = (docente: DocenteApi) => {
    setDocenteAEditar(docente);
    setModalEdicionAbierto(true);
  };

  const handleDocenteActualizado = (actualizado: DocenteApi) => {
    setDocentes((prev) =>
      prev.map((d) => (d.id === actualizado.id ? { ...d, ...actualizado } : d)),
    );
    if (docenteDetalle && docenteDetalle.id === actualizado.id) {
      setDocenteDetalle((prev) => (prev ? { ...prev, ...actualizado } : null));
    }
    setExito(`El docente ${actualizado.first_name} ${actualizado.last_name} fue actualizado con éxito.`);
    setTimeout(() => setExito(''), 4000);
  };

  const handleToggleEstado = async (docente: DocenteApi) => {
    const esActivo = docente.activo !== false;
    setToggleando(true);
    setError('');
    try {
      if (esActivo) {
        await inhabilitarDocente(docente.id);
        const updated: DocenteApi = { ...docente, activo: false };
        setDocentes((prev) => prev.map((d) => (d.id === docente.id ? updated : d)));
        if (docenteDetalle && docenteDetalle.id === docente.id) {
          setDocenteDetalle(updated);
        }
        setExito(`El docente ${docente.first_name} ${docente.last_name} fue inhabilitado.`);
      } else {
        await habilitarDocente(docente.id);
        const updated: DocenteApi = { ...docente, activo: true };
        setDocentes((prev) => prev.map((d) => (d.id === docente.id ? updated : d)));
        if (docenteDetalle && docenteDetalle.id === docente.id) {
          setDocenteDetalle(updated);
        }
        setExito(`El docente ${docente.first_name} ${docente.last_name} fue reactivado con éxito.`);
      }
      setTimeout(() => setExito(''), 4000);
    } catch {
      setError(
        `No se pudo ${esActivo ? 'inhabilitar' : 'habilitar'} el docente. Por favor intentá nuevamente.`,
      );
    } finally {
      setToggleando(false);
      setDocenteConfirmarToggle(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestión de Docentes"
        subtitle={`${docentes.length} docente${docentes.length === 1 ? '' : 's'} registrado${docentes.length === 1 ? '' : 's'} en el padrón institucional`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              title="Actualizar datos"
              variant="outline"
              onClick={cargarDatos}
              disabled={loading}
              icon={<RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} aria-hidden />}
            />
            <Link to="/admin/docentes/nuevo">
              <Button title="Cargar Docente" icon={<UserPlus className="size-4" aria-hidden />} />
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="flex items-center gap-3.5 p-4 rounded-xl bg-white border border-outline-variant/60 shadow-2xs">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Users className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-2xs font-semibold uppercase text-secondary">
              Total Docentes
            </p>
            <p className="text-xl font-bold text-on-surface">{docentes.length}</p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 p-4 rounded-xl bg-white border border-outline-variant/60 shadow-2xs">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50">
            <UserCheck className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-2xs font-semibold uppercase text-secondary">
              Docentes Activos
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
                {docentes.length}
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

        {/* Buscador reactivo */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-outline"
            aria-hidden
          />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre, apellido, DNI, teléfono o usuario..."
            aria-label="Buscar docente"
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
      </div>

      {/* Contenido Principal: Cargando / Vacío / Tabla / Tarjetas */}
      {loading ? (
        <div className="flex flex-col items-center justify-center p-16 text-center bg-white rounded-2xl border border-outline-variant/60 shadow-2xs">
          <Loader2 className="size-8 animate-spin text-primary mb-3" aria-hidden />
          <p className="text-base font-semibold text-on-surface">Cargando listado de docentes...</p>
          <p className="text-xs text-secondary mt-1">Conectando con el servidor institucional</p>
        </div>
      ) : filtrados.length === 0 ? (
        <EmptyState
          icon={Users}
          title={
            busqueda || filtroEstado !== 'activos'
              ? 'No se encontraron docentes'
              : 'No hay docentes registrados'
          }
          subtitle={
            busqueda || filtroEstado !== 'activos'
              ? 'Probá ajustando los términos de búsqueda o cambiando el filtro de estado.'
              : 'Comenzá cargando los docentes de la institución.'
          }
        >
          {busqueda || filtroEstado !== 'activos' ? (
            <Button
              title="Restablecer filtros"
              variant="outline"
              onClick={() => {
                setBusqueda('');
                setFiltroEstado('activos');
              }}
            />
          ) : (
            <Link to="/admin/docentes/nuevo">
              <Button title="Cargar primer docente" icon={<UserPlus className="size-4" aria-hidden />} />
            </Link>
          )}
        </EmptyState>
      ) : vista === 'tabla' ? (
        /* VISTA TABLA DESKTOP */
        <div className="overflow-hidden rounded-2xl bg-white border border-outline-variant/60 shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-full">
              <thead>
                <tr className="border-b border-outline-variant/60 bg-surface-container/50 text-2xs font-bold uppercase tracking-wider text-secondary">
                  <th scope="col" className="px-4 py-3">
                    Docente
                  </th>
                  <th scope="col" className="px-3 py-3">
                    DNI
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Teléfono
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Fecha Ingreso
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
                {filtrados.map((docente, index) => {
                  const esActivo = docente.activo !== false;
                  return (
                    <tr
                      key={docente.id}
                      className="hover:bg-surface-container/30 transition-colors group"
                    >
                      {/* Columna Docente */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="grid size-8.5 shrink-0 place-items-center rounded-full text-xs font-bold text-white shadow-2xs"
                            style={{
                              backgroundColor: PALETA_AVATARES[index % PALETA_AVATARES.length],
                            }}
                          >
                            {iniciales({
                              first_name: docente.first_name,
                              last_name: docente.last_name,
                            })}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-on-surface truncate leading-tight">
                              {docente.first_name} {docente.last_name}
                            </p>
                            <p className="text-2xs text-secondary truncate">
                              @{docente.username || 'sin-usuario'}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Columna DNI */}
                      <td className="px-3 py-3 text-on-surface font-medium whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-xs text-secondary bg-surface-container px-2 py-0.5 rounded-md font-mono">
                          <IdCard className="size-3 text-secondary/70" />
                          {formatearDni(docente.dni)}
                        </span>
                      </td>

                      {/* Columna Teléfono */}
                      <td className="px-3 py-3 text-secondary text-xs whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="size-3 text-secondary/60" />
                          {docente.telephone || 'No informado'}
                        </span>
                      </td>

                      {/* Columna Fecha Ingreso */}
                      <td className="px-3 py-3 text-secondary text-xs whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="size-3 text-secondary/60" />
                          {docente.fecha_ingreso || 'No registrada'}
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
                            onClick={() => abrirDetalle(docente)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-secondary hover:text-primary hover:bg-primary/5 transition-colors cursor-pointer"
                            title="Ver ficha completa de docente"
                          >
                            <Eye className="size-3.5" />
                            <span className="hidden sm:inline">Detalle</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => abrirEdicion(docente)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-secondary hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                            title="Editar datos del docente"
                          >
                            <Edit2 className="size-3.5" />
                            <span className="hidden sm:inline">Editar</span>
                          </button>

                          {esActivo ? (
                            <button
                              type="button"
                              onClick={() => setDocenteConfirmarToggle(docente)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-secondary hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Inhabilitar docente"
                            >
                              <UserX className="size-3.5" />
                              <span className="hidden sm:inline">Inhabilitar</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDocenteConfirmarToggle(docente)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-secondary hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                              title="Reactivar docente"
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
          {filtrados.map((docente, index) => {
            const esActivo = docente.activo !== false;
            return (
              <div
                key={docente.id}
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
                          first_name: docente.first_name,
                          last_name: docente.last_name,
                        })}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-on-surface truncate text-sm leading-tight">
                          {docente.first_name} {docente.last_name}
                        </p>
                        <p className="text-2xs text-secondary truncate">
                          @{docente.username || 'sin-usuario'}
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
                        {formatearDni(docente.dni)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-secondary">
                      <span className="flex items-center gap-1.5">
                        <Phone className="size-3.5 text-secondary/70" />
                        Teléfono
                      </span>
                      <span className="text-on-surface font-medium">
                        {docente.telephone || 'No informado'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-secondary">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="size-3.5 text-secondary/70" />
                        Ingreso
                      </span>
                      <span className="text-on-surface font-medium">
                        {docente.fecha_ingreso || 'No registrada'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 mt-4 pt-2">
                  <button
                    type="button"
                    onClick={() => abrirDetalle(docente)}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium text-secondary hover:text-primary hover:bg-primary/5 border border-outline-variant/60 transition-colors cursor-pointer"
                  >
                    <Eye className="size-3.5" />
                    <span>Ficha</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => abrirEdicion(docente)}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium text-secondary hover:text-amber-600 hover:bg-amber-50 border border-outline-variant/60 transition-colors cursor-pointer"
                  >
                    <Edit2 className="size-3.5" />
                    <span>Editar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDocenteConfirmarToggle(docente)}
                    className={`py-1.5 px-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      esActivo
                        ? 'text-rose-600 border-rose-200/60 hover:bg-rose-50'
                        : 'text-emerald-600 border-emerald-200/60 hover:bg-emerald-50'
                    }`}
                    title={esActivo ? 'Inhabilitar docente' : 'Reactivar docente'}
                  >
                    {esActivo ? <UserX className="size-3.5" /> : <UserCheck className="size-3.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Detalle de Docente (T14) */}
      <DocenteDetailModal
        docente={docenteDetalle}
        isOpen={modalDetalleAbierto}
        onClose={() => setModalDetalleAbierto(false)}
        onEditar={(d) => {
          setModalDetalleAbierto(false);
          abrirEdicion(d);
        }}
        onToggleInhabilitar={(d) => {
          setModalDetalleAbierto(false);
          setDocenteConfirmarToggle(d);
        }}
      />

      {/* Modal de Edición de Docente (T15) */}
      <DocenteEditModal
        docente={docenteAEditar}
        isOpen={modalEdicionAbierto}
        onClose={() => setModalEdicionAbierto(false)}
        onDocenteActualizado={handleDocenteActualizado}
      />

      {/* Diálogo de Confirmación para Inhabilitar / Habilitar Docente (T16) */}
      {docenteConfirmarToggle ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-outline-variant/60 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start gap-4">
              <div
                className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
                  docenteConfirmarToggle.activo !== false
                    ? 'bg-rose-50 text-rose-600'
                    : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                {docenteConfirmarToggle.activo !== false ? (
                  <AlertTriangle className="size-6" />
                ) : (
                  <UserCheck className="size-6" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-on-surface">
                  {docenteConfirmarToggle.activo !== false
                    ? '¿Inhabilitar docente?'
                    : '¿Reactivar docente?'}
                </h3>
                <p className="mt-1.5 text-sm text-secondary leading-relaxed">
                  {docenteConfirmarToggle.activo !== false ? (
                    <>
                      ¿Estás seguro de que deseás inhabilitar a{' '}
                      <strong className="text-on-surface">
                        {docenteConfirmarToggle.first_name} {docenteConfirmarToggle.last_name}
                      </strong>{' '}
                      (DNI {formatearDni(docenteConfirmarToggle.dni)})? Su usuario perderá acceso al
                      sistema institucional. Podrás reactivarlo en cualquier momento desde la pestaña de
                      Inhabilitados.
                    </>
                  ) : (
                    <>
                      ¿Deseás reactivar a{' '}
                      <strong className="text-on-surface">
                        {docenteConfirmarToggle.first_name} {docenteConfirmarToggle.last_name}
                      </strong>{' '}
                      (DNI {formatearDni(docenteConfirmarToggle.dni)})? Su usuario volverá a estar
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
                onClick={() => setDocenteConfirmarToggle(null)}
              />
              <Button
                title={
                  toggleando
                    ? 'Procesando...'
                    : docenteConfirmarToggle.activo !== false
                    ? 'Sí, inhabilitar'
                    : 'Sí, reactivar'
                }
                variant={docenteConfirmarToggle.activo !== false ? 'danger' : 'primary'}
                disabled={toggleando}
                onClick={() => handleToggleEstado(docenteConfirmarToggle)}
                icon={
                  toggleando ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : docenteConfirmarToggle.activo !== false ? (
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
