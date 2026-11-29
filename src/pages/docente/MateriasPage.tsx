import { BookOpen, Clock, GraduationCap, Loader2, RefreshCw, Search, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, EmptyState, PageHeader } from '@/components/ui';
import { getCursosDivisionTurno } from '@/services/cursoDivisionTurnoService';
import { getMateriasByDocente } from '@/services/docenteService';
import { getMe } from '@/services/userService';
import type { CursoDivisionTurno } from '@/types/cursoDivisionTurno';
import type { Materia } from '@/types/materia';

export default function DocenteMateriasPage() {
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [cursos, setCursos] = useState<CursoDivisionTurno[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busqueda, setBusqueda] = useState('');

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const me = await getMe();
      if (!me?.id) {
        throw new Error('No se pudo identificar al docente autenticado.');
      }

      const [materiasData, cursosData] = await Promise.all([
        getMateriasByDocente(me.id),
        getCursosDivisionTurno().catch(() => [] as CursoDivisionTurno[]),
      ]);

      setMaterias(materiasData);
      setCursos(cursosData);
    } catch {
      setError('No se pudieron cargar tus materias asignadas. Por favor, intentá nuevamente.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const mapaCursos = useMemo(() => {
    const map = new Map<number, string>();
    for (const c of cursos) {
      map.set(c.id, `${c.curso}° "${c.division}" - ${c.turno}`);
    }
    return map;
  }, [cursos]);

  const filtradas = useMemo(() => {
    const term = busqueda.trim().toLowerCase();
    if (!term) return materias;

    return materias.filter((m) => {
      const cursoStr = (m.curso_division || mapaCursos.get(m.curso_division_turno_id) || '').toLowerCase();
      return (
        m.nombre.toLowerCase().includes(term) ||
        (m.descripcion && m.descripcion.toLowerCase().includes(term)) ||
        (m.turno && m.turno.toLowerCase().includes(term)) ||
        cursoStr.includes(term)
      );
    });
  }, [materias, busqueda, mapaCursos]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mis Materias"
        subtitle={`Asignaturas a tu cargo durante el ciclo lectivo actual (${materias.length} materia${
          materias.length === 1 ? '' : 's'
        })`}
        actions={
          <button
            type="button"
            onClick={cargarDatos}
            disabled={loading}
            className="btn-outline px-3.5 py-2 text-xs flex items-center gap-1.5 cursor-pointer"
            title="Actualizar materias"
          >
            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden />
            <span>Actualizar</span>
          </button>
        }
      />

      {error ? <Alert variant="error" message={error} /> : null}

      {/* Buscador */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-outline"
          aria-hidden
        />
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre de materia, curso o turno..."
          aria-label="Buscar materia"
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

      {/* Contenido */}
      {loading ? (
        <div className="flex flex-col items-center justify-center p-16 text-center bg-white rounded-2xl border border-outline-variant/60 shadow-2xs">
          <Loader2 className="size-8 animate-spin text-primary mb-3" aria-hidden />
          <p className="text-base font-semibold text-on-surface">Cargando tus materias...</p>
          <p className="text-xs text-secondary mt-1">Conectando con el servidor institucional</p>
        </div>
      ) : filtradas.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={busqueda ? 'No se encontraron materias' : 'No tenés materias asignadas'}
          subtitle={
            busqueda
              ? 'Probá ajustando los términos de búsqueda.'
              : 'Aún no tenés asignaturas a tu cargo registradas para este ciclo lectivo.'
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtradas.map((materia) => {
            const cursoNombre =
              materia.curso_division ||
              mapaCursos.get(materia.curso_division_turno_id) ||
              `Curso ID #${materia.curso_division_turno_id}`;

            return (
              <Link
                key={materia.id}
                to={`/docente/materias/${materia.id}`}
                className="flex flex-col justify-between p-5 rounded-2xl bg-white border border-outline-variant/60 shadow-2xs hover:shadow-xs hover:border-primary/40 transition-all group"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2.5">
                    <div className="min-w-0 flex-1">
                      <h2 className="font-bold text-base text-on-surface group-hover:text-primary transition-colors truncate">
                        {materia.nombre}
                      </h2>
                      <p className="text-xs text-secondary line-clamp-2 mt-0.5">
                        {materia.descripcion || 'Sin descripción curricular informada.'}
                      </p>
                    </div>

                    <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-2xs font-semibold bg-primary/10 text-primary">
                      ID #{materia.id}
                    </span>
                  </div>

                  <div className="space-y-1.5 py-3 border-y border-outline-variant/40 text-xs text-secondary">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="size-3.5 text-primary shrink-0" />
                      <span className="font-medium text-on-surface truncate">{cursoNombre}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Clock className="size-3.5 text-secondary/70 shrink-0" />
                      <span>Turno {materia.turno || 'Sin turno asignado'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs font-semibold text-primary mt-4 pt-1">
                  <span>Gestionar Asignatura &rarr;</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
