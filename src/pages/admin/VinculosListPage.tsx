import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  GraduationCap,
  HeartHandshake,
  LayoutGrid,
  List,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import NuevoVinculoModal from '@/components/admin/NuevoVinculoModal';
import { Alert, Button, EmptyState, PageHeader } from '@/components/ui';
import { PALETA_AVATARES } from '@/data/admin';
import { getAlumnos } from '@/services/alumnoService';
import {
  getTutoresByAlumno,
  inhabilitarVinculo,
} from '@/services/tutorAlumnoService';
import type { AlumnoApi } from '@/types/alumno';
import type { VinculoCompleto } from '@/types/tutorAlumno';

function formatearDni(dni: number | string): string {
  return String(dni).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export default function VinculosListPage() {
  const [vinculos, setVinculos] = useState<VinculoCompleto[]>([]);
  const [alumnos, setAlumnos] = useState<AlumnoApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  // Filtros y vistas
  const [busqueda, setBusqueda] = useState('');
  const [filtroParentesco, setFiltroParentesco] = useState<string>('todos');
  const [vista, setVista] = useState<'tabla' | 'tarjetas'>('tabla');

  // Modales
  const [modalNuevoVinculo, setModalNuevoVinculo] = useState(false);
  const [vinculoAInhabilitar, setVinculoAInhabilitar] = useState<VinculoCompleto | null>(null);
  const [inhabilitando, setInhabilitando] = useState(false);
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const alumnosData = await getAlumnos();
      const alumnosActivos = alumnosData.filter((a) => a.activo !== false);
      setAlumnos(alumnosActivos);

      // Mapear vínculos consultando los tutores por cada alumno activo (T48)
      const listaVinculos: VinculoCompleto[] = [];

      await Promise.all(
        alumnosActivos.map(async (alumno) => {
          try {
            const tutoresVinculados = await getTutoresByAlumno(alumno.id);
            for (const t of tutoresVinculados) {
              listaVinculos.push({
                id: t.vinculo_id || `${alumno.id}-${t.id}`,
                alumno_id: alumno.id,
                alumno_nombre: `${alumno.last_name}, ${alumno.first_name}`,
                alumno_dni: alumno.dni,
                alumno_curso: alumno.curso_division || 'Sin curso asignado',
                tutor_id: t.id,
                tutor_nombre: `${t.last_name}, ${t.first_name}`,
                tutor_dni: t.dni,
                tutor_telefono: t.telephone,
                tutor_email: t.email,
                relationship: t.relationship || 'madre',
                otra_relacion: t.otra_relacion,
                codigo_institucional: t.codigo_institucional || '',
                activo: true,
              });
            }
          } catch {
            // Ignorar errores individuales para no bloquear el listado general
          }
        }),
      );

      setVinculos(listaVinculos);
    } catch {
      setError('No se pudo cargar el listado de vínculos tutor-alumno.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  // Métricas institucionales
  const totalVinculos = vinculos.length;
  const alumnosConTutorCount = useMemo(() => {
    const ids = new Set(vinculos.map((v) => v.alumno_id));
    return ids.size;
  }, [vinculos]);

  const tutoresAsignadosCount = useMemo(() => {
    const ids = new Set(vinculos.map((v) => v.tutor_id));
    return ids.size;
  }, [vinculos]);

  const alumnosSinTutorCount = useMemo(() => {
    const idsConTutor = new Set(vinculos.map((v) => v.alumno_id));
    return alumnos.filter((a) => !idsConTutor.has(a.id)).length;
  }, [vinculos, alumnos]);

  // Filtrado reactivo
  const filtrados = useMemo(() => {
    const term = busqueda.trim().toLowerCase();
    const termSinPuntos = term.replace(/\./g, '');

    return vinculos.filter((v) => {
      // Filtro de parentesco
      if (filtroParentesco !== 'todos') {
        if (filtroParentesco === 'otra' && v.relationship !== 'otra') return false;
        if (filtroParentesco !== 'otra' && v.relationship !== filtroParentesco) return false;
      }

      if (!term) return true;

      const alumnoDniStr = String(v.alumno_dni);
      const tutorDniStr = String(v.tutor_dni);

      return (
        v.alumno_nombre.toLowerCase().includes(term) ||
        alumnoDniStr.includes(termSinPuntos) ||
        v.alumno_curso.toLowerCase().includes(term) ||
        v.tutor_nombre.toLowerCase().includes(term) ||
        tutorDniStr.includes(termSinPuntos) ||
        (v.tutor_email && v.tutor_email.toLowerCase().includes(term)) ||
        (v.codigo_institucional && v.codigo_institucional.toLowerCase().includes(term)) ||
        (v.otra_relacion && v.otra_relacion.toLowerCase().includes(term))
      );
    });
  }, [vinculos, busqueda, filtroParentesco]);

  // Inhabilitar vínculo (T47)
  const handleInhabilitar = async () => {
    if (!vinculoAInhabilitar) return;
    setInhabilitando(true);
    setError('');
    setExito('');

    try {
      await inhabilitarVinculo(vinculoAInhabilitar.id);
      setVinculos((prev) => prev.filter((v) => v.id !== vinculoAInhabilitar.id));
      setExito(
        `Se ha inhabilitado el vínculo entre el alumno "${vinculoAInhabilitar.alumno_nombre}" y el tutor "${vinculoAInhabilitar.tutor_nombre}".`,
      );
      setVinculoAInhabilitar(null);
    } catch {
      setError(
        'No se pudo inhabilitar el vínculo tutor-alumno. Por favor, intentá nuevamente.',
      );
    } finally {
      setInhabilitando(false);
    }
  };

  const copiarCodigo = (codigo: string, id: string) => {
    navigator.clipboard.writeText(codigo);
    setCopiadoId(id);
    setTimeout(() => setCopiadoId(null), 2000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vínculos Tutor - Alumno"
        subtitle="Supervisión de relaciones parentales, tutela legal y códigos institucionales"
        actions={
          <div className="flex items-center gap-2">
            <Link to="/admin/tutores">
              <Button
                title="Volver a Tutores"
                variant="outline"
                icon={<ArrowLeft className="size-4" />}
              />
            </Link>
            <Button
              title="Recargar"
              variant="outline"
              onClick={cargarDatos}
              icon={<RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />}
            />
            <Button
              title="Nuevo Vínculo"
              onClick={() => setModalNuevoVinculo(true)}
              icon={<HeartHandshake className="size-4" />}
            />
          </div>
        }
      />

      {/* Alertas */}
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

      {/* 4 Métricas Institucionales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4 flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <HeartHandshake className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-secondary truncate">Vínculos Activos</p>
            <p className="text-xl font-bold text-neutral mt-0.5">{totalVinculos}</p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
            <GraduationCap className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-secondary truncate">Alumnos con Tutor</p>
            <p className="text-xl font-bold text-neutral mt-0.5">{alumnosConTutorCount}</p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 border border-sky-100">
            <Users className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-secondary truncate">Tutores Vinculados</p>
            <p className="text-xl font-bold text-neutral mt-0.5">{tutoresAsignadosCount}</p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3.5">
          <div className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
            alumnosSinTutorCount > 0
              ? 'bg-amber-50 text-amber-600 border border-amber-100'
              : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
          }`}>
            <ShieldAlert className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-secondary truncate">Alumnos sin Tutor</p>
            <p className="text-xl font-bold text-neutral mt-0.5">{alumnosSinTutorCount}</p>
          </div>
        </div>
      </div>

      {/* Barra de Filtros, Búsqueda y Switch de Vistas */}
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
              placeholder="Buscar por alumno, tutor, DNI o código..."
              aria-label="Buscar vínculo"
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
              value={filtroParentesco}
              onChange={(e) => setFiltroParentesco(e.target.value)}
              className="field-input py-2 pr-8 text-sm cursor-pointer"
              aria-label="Filtrar por parentesco"
            >
              <option value="todos">Todos los parentescos</option>
              <option value="madre">Madre</option>
              <option value="padre">Padre</option>
              <option value="otra">Otro parentesco</option>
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
          <p className="text-sm">Cargando vínculos tutor-alumno...</p>
        </div>
      ) : filtrados.length === 0 ? (
        <div className="card p-10">
          <EmptyState
            title="No se encontraron vínculos"
            subtitle={
              busqueda || filtroParentesco !== 'todos'
                ? 'No hay vínculos que coincidan con los criterios de búsqueda aplicados.'
                : 'Aún no se han registrado vínculos entre tutores y alumnos.'
            }
          >
            <div className="mt-4">
              <Button
                title="Crear Primer Vínculo"
                onClick={() => setModalNuevoVinculo(true)}
                icon={<HeartHandshake className="size-4" />}
              />
            </div>
          </EmptyState>
        </div>
      ) : vista === 'tabla' ? (
        /* Vista de Tabla */
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm min-w-[780px]">
              <thead>
                <tr className="border-b border-border/50 bg-surface/50 text-xs font-semibold text-secondary uppercase tracking-wider">
                  <th className="py-3 px-3.5">Alumno</th>
                  <th className="py-3 px-3.5">Curso / División</th>
                  <th className="py-3 px-3.5">Tutor Responsable</th>
                  <th className="py-3 px-3 text-center">Parentesco</th>
                  <th className="py-3 px-3.5">Código Institucional</th>
                  <th className="py-3 px-3.5 text-right w-20">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filtrados.map((v) => {
                  const parentescoLabel =
                    v.relationship === 'madre'
                      ? 'Madre'
                      : v.relationship === 'padre'
                        ? 'Padre'
                        : v.otra_relacion || 'Tutor Legal';

                  return (
                    <tr
                      key={v.id}
                      className="hover:bg-surface/30 transition-colors group"
                    >
                      {/* Alumno */}
                      <td className="py-2.5 px-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-xs">
                            <GraduationCap className="size-4" />
                          </div>
                          <div className="min-w-0 max-w-[180px]">
                            <p className="font-bold text-neutral truncate">{v.alumno_nombre}</p>
                            <p className="text-[11px] text-secondary truncate">
                              DNI {formatearDni(v.alumno_dni)}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Curso */}
                      <td className="py-2.5 px-3.5 font-medium text-neutral whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-xs">
                          <GraduationCap className="size-3.5 text-primary shrink-0" />
                          <span>{v.alumno_curso}</span>
                        </span>
                      </td>

                      {/* Tutor */}
                      <td className="py-2.5 px-3.5">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="flex size-7 shrink-0 items-center justify-center rounded-full font-bold text-[11px] text-white shadow-xs"
                            style={{
                              backgroundColor:
                                PALETA_AVATARES[
                                  Math.abs(v.tutor_nombre.charCodeAt(0) || 0) % PALETA_AVATARES.length
                                ],
                            }}
                          >
                            {v.tutor_nombre[0]?.toUpperCase() || 'T'}
                          </div>
                          <div className="min-w-0 max-w-[180px]">
                            <p className="font-bold text-neutral text-xs truncate">
                              {v.tutor_nombre}
                            </p>
                            <p className="text-[11px] text-secondary truncate">
                              DNI {formatearDni(v.tutor_dni)}
                              {v.tutor_telefono ? ` · ${v.tutor_telefono}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Parentesco */}
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary capitalize">
                          {parentescoLabel}
                        </span>
                      </td>

                      {/* Código Institucional */}
                      <td className="py-2.5 px-3.5 whitespace-nowrap">
                        {v.codigo_institucional ? (
                          <div className="flex items-center gap-1.5">
                            <code className="font-mono text-xs font-bold text-neutral bg-surface px-2 py-0.5 rounded border border-border">
                              {v.codigo_institucional}
                            </code>
                            <button
                              type="button"
                              onClick={() => copiarCodigo(v.codigo_institucional, v.id)}
                              className="p-1 text-secondary hover:text-primary cursor-pointer rounded"
                              title="Copiar código"
                            >
                              {copiadoId === v.id ? (
                                <Check className="size-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="size-3.5" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-outline text-xs">No asignado</span>
                        )}
                      </td>

                      {/* Acciones */}
                      <td className="py-2.5 px-3.5 text-right w-20 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setVinculoAInhabilitar(v)}
                          title="Inhabilitar vínculo tutor-alumno"
                          className="p-1.5 rounded-lg text-secondary hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Vista de Tarjetas */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtrados.map((v) => {
            const parentescoLabel =
              v.relationship === 'madre'
                ? 'Madre'
                : v.relationship === 'padre'
                  ? 'Padre'
                  : v.otra_relacion || 'Tutor Legal';

            return (
              <div
                key={v.id}
                className="card p-5 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow border border-border/50"
              >
                <div className="space-y-3">
                  {/* Cabecera Tarjeta: Alumno */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary font-bold text-xs">
                        <GraduationCap className="size-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-bold text-neutral text-sm truncate">{v.alumno_nombre}</h4>
                        <p className="text-xs text-secondary truncate mt-0.5">
                          DNI {formatearDni(v.alumno_dni)} · {v.alumno_curso}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary shrink-0 capitalize">
                      {parentescoLabel}
                    </span>
                  </div>

                  {/* Ficha Tutor */}
                  <div className="rounded-xl border border-border/40 bg-surface/40 p-3 space-y-1.5 text-xs">
                    <span className="text-[11px] font-semibold text-secondary uppercase tracking-wider block">
                      Tutor Responsable
                    </span>
                    <div className="flex items-center gap-2.5">
                      <div
                        className="flex size-7 shrink-0 items-center justify-center rounded-full font-bold text-[11px] text-white shadow-xs"
                        style={{
                          backgroundColor:
                            PALETA_AVATARES[
                              Math.abs(v.tutor_nombre.charCodeAt(0) || 0) % PALETA_AVATARES.length
                            ],
                        }}
                      >
                        {v.tutor_nombre[0]?.toUpperCase() || 'T'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-neutral truncate">{v.tutor_nombre}</p>
                        <p className="text-[11px] text-secondary truncate">
                          DNI {formatearDni(v.tutor_dni)}
                        </p>
                      </div>
                    </div>

                    <div className="pt-1 text-[11px] text-secondary flex items-center gap-3 flex-wrap">
                      {v.tutor_telefono ? (
                        <span className="flex items-center gap-1">
                          <Phone className="size-3 text-primary shrink-0" />
                          <span>{v.tutor_telefono}</span>
                        </span>
                      ) : null}
                      {v.tutor_email ? (
                        <span className="flex items-center gap-1 truncate">
                          <Mail className="size-3 text-primary shrink-0" />
                          <span className="truncate">{v.tutor_email}</span>
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {/* Código Institucional */}
                  {v.codigo_institucional ? (
                    <div className="p-2.5 rounded-lg border border-border/50 bg-white flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[10px] text-secondary block">Código de Vinculación</span>
                        <code className="font-mono text-xs font-bold text-primary">
                          {v.codigo_institucional}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() => copiarCodigo(v.codigo_institucional, v.id)}
                        className="p-1 text-secondary hover:text-primary cursor-pointer rounded"
                        title="Copiar código institucional"
                      >
                        {copiadoId === v.id ? (
                          <Check className="size-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                      </button>
                    </div>
                  ) : null}
                </div>

                {/* Acciones de la Tarjeta */}
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/50">
                  <button
                    type="button"
                    onClick={() => setVinculoAInhabilitar(v)}
                    className="text-xs font-semibold px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <Trash2 className="size-3.5" />
                    <span>Inhabilitar</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal para Crear Nuevo Vínculo (T46) */}
      <NuevoVinculoModal
        isOpen={modalNuevoVinculo}
        onClose={() => setModalNuevoVinculo(false)}
        onVinculoCreado={() => {
          setModalNuevoVinculo(false);
          cargarDatos();
        }}
      />

      {/* Modal de Confirmación para Inhabilitar Vínculo (T47) */}
      {vinculoAInhabilitar ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150"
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
                  Se dará de baja el vínculo entre <strong>{vinculoAInhabilitar.alumno_nombre}</strong> y <strong>{vinculoAInhabilitar.tutor_nombre}</strong>. El tutor dejará de tener acceso a las calificaciones y seguimiento del alumno.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-border/50">
              <Button
                title="Cancelar"
                variant="outline"
                disabled={inhabilitando}
                onClick={() => setVinculoAInhabilitar(null)}
              />
              <Button
                title={inhabilitando ? 'Inhabilitando...' : 'Sí, inhabilitar'}
                disabled={inhabilitando}
                onClick={handleInhabilitar}
                className="bg-rose-600 hover:bg-rose-700 text-white"
                icon={
                  inhabilitando ? (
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
