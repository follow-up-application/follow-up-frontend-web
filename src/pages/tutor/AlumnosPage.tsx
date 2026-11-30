import { AlertCircle, GraduationCap, Loader2, RefreshCw, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, EmptyState, PageHeader, StatCard } from '@/components/ui';
import { getAlumnosByTutor } from '@/services/tutorService';
import { getMe } from '@/services/userService';
import type { AlumnoApi } from '@/types/alumno';
import { iniciales } from '@/utils/session';

function formatearDni(dni: number | string): string {
  return String(dni).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export default function TutorAlumnosPage() {
  const [alumnos, setAlumnos] = useState<AlumnoApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const me = await getMe();
      if (!me?.id) {
        throw new Error('No se pudo identificar al tutor autenticado.');
      }

      const alumnosData = await getAlumnosByTutor(me.id);
      setAlumnos(alumnosData);
    } catch {
      setError('No se pudieron cargar los alumnos vinculados a tu cuenta.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader title="Mis Alumnos" subtitle="Estudiantes vinculados a tu seguimiento escolar" />
        <button
          type="button"
          onClick={cargarDatos}
          disabled={loading}
          className="btn-outline inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-2 text-xs font-semibold cursor-pointer"
          title="Recargar listado"
        >
          <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {error && <Alert variant="error" message={error} />}

      {loading ? (
        <div className="card py-16 text-center">
          <Loader2 className="size-8 animate-spin mx-auto text-primary" />
          <p className="mt-3 text-sm font-semibold text-neutral">Cargando tus alumnos...</p>
          <p className="text-xs text-secondary">Consultando vinculaciones activas</p>
        </div>
      ) : alumnos.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={AlertCircle}
            title="Sin alumnos vinculados"
            subtitle="Actualmente no tenés estudiantes asociados a tu cuenta. Si necesitás vincular a un hijo, podés solicitar el código de vinculación en la secretaría del colegio."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {alumnos.map((alumno) => {
            const ini = iniciales({ first_name: alumno.first_name, last_name: alumno.last_name });
            const cursoNombre = alumno.curso_division || (alumno.curso_division_turno_id ? `Curso #${alumno.curso_division_turno_id}` : 'Sin curso asignado');

            return (
              <article
                key={alumno.id}
                className="card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5 hover:border-primary/40 transition"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/10 font-black text-primary text-base">
                    {ini}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-bold text-neutral text-base truncate">
                      {alumno.first_name} {alumno.last_name}
                    </h2>
                    <p className="text-xs text-secondary flex items-center gap-2 mt-0.5">
                      <span>DNI: {formatearDni(alumno.dni)}</span>
                      <span>·</span>
                      <span>{alumno.username}</span>
                    </p>
                    <p className="text-xs text-primary font-semibold flex items-center gap-1 mt-1">
                      <GraduationCap className="size-3.5" />
                      {cursoNombre}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Link to="/tutor/notas" className="btn-outline px-4 py-2 text-xs">
                    Ver notas
                  </Link>
                  <Link to="/tutor/contacto" className="btn-primary px-4 py-2 text-xs">
                    Contactar
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Resumen de estadísticas del tutor */}
      <div className="grid gap-3 sm:grid-cols-2">
        <StatCard
          label="Estudiantes a Cargo"
          value={String(alumnos.length)}
          icon={Users}
          tone="primary"
        />
        <StatCard
          label="Cursos Inscriptos"
          value={String(
            new Set(alumnos.map((a) => a.curso_division_turno_id).filter(Boolean)).size,
          )}
          icon={GraduationCap}
          tone="success"
        />
      </div>
    </div>
  );
}
