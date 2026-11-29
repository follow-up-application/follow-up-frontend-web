import { BookOpen, BookPlus, ChevronLeft, Save, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Button, FormField, Input, PageHeader, SelectInput } from '@/components/ui';
import { ApiError } from '@/services/apiClient';
import { getCursosDivisionTurno } from '@/services/cursoDivisionTurnoService';
import { getDocentes, type DocenteApi } from '@/services/docenteService';
import { crearMateria } from '@/services/materiaService';
import type { CursoDivisionTurno } from '@/types/cursoDivisionTurno';

export default function NuevaMateriaPage() {
  const navigate = useNavigate();

  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [cursoId, setCursoId] = useState('');
  const [docenteId, setDocenteId] = useState('');

  const [cursos, setCursos] = useState<CursoDivisionTurno[]>([]);
  const [docentes, setDocentes] = useState<DocenteApi[]>([]);
  const [loadingDatos, setLoadingDatos] = useState(true);

  const [errores, setErrores] = useState({
    nombre: '',
    cursoId: '',
    docenteId: '',
    descripcion: '',
  });
  const [errorGeneral, setErrorGeneral] = useState('');
  const [saving, setSaving] = useState(false);
  const [guardado, setGuardado] = useState(false);

  useEffect(() => {
    Promise.all([
      getCursosDivisionTurno().catch(() => [] as CursoDivisionTurno[]),
      getDocentes().catch(() => [] as DocenteApi[]),
    ])
      .then(([cursosData, docentesData]) => {
        setCursos(cursosData.filter((c) => c.activo !== false));
        setDocentes(docentesData.filter((d) => d.activo !== false));
      })
      .catch(() => {
        setErrorGeneral('No se pudieron cargar los datos necesarios para registrar la materia.');
      })
      .finally(() => setLoadingDatos(false));
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorGeneral('');

    const nuevos = {
      nombre: '',
      cursoId: '',
      docenteId: '',
      descripcion: '',
    };

    if (!nombre.trim()) {
      nuevos.nombre = 'El nombre de la materia es requerido';
    } else if (nombre.trim().length < 3) {
      nuevos.nombre = 'El nombre debe tener al menos 3 caracteres';
    } else if (nombre.trim().length > 150) {
      nuevos.nombre = 'El nombre no puede exceder 150 caracteres';
    }

    if (!cursoId) {
      nuevos.cursoId = 'Seleccioná un curso para la materia';
    }

    if (!docenteId) {
      nuevos.docenteId = 'Seleccioná el docente a cargo';
    }

    if (!descripcion.trim()) {
      nuevos.descripcion = 'La descripción o programa de la materia es requerida';
    } else if (descripcion.trim().length > 1000) {
      nuevos.descripcion = 'La descripción no puede exceder 1000 caracteres';
    }

    setErrores(nuevos);
    if (Object.values(nuevos).some(Boolean)) return;

    setSaving(true);

    try {
      await crearMateria({
        nombre: nombre.trim(),
        descripcion: descripcion.trim(),
        curso_division_turno_id: Number(cursoId),
        docente_id: docenteId,
      });
      setGuardado(true);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrorGeneral('Ya existe una materia con ese nombre para el curso/división/turno seleccionado.');
      } else if (error instanceof ApiError) {
        setErrorGeneral(error.message);
      } else {
        setErrorGeneral('Ocurrió un error al registrar la materia en la base de datos.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (guardado) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <PageHeader
          title="Alta de Materia"
          subtitle="Registro institucional completado"
        />
        <div className="card p-8 text-center space-y-5">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 mx-auto">
            <BookOpen className="size-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-neutral">¡Materia registrada exitosamente!</h3>
            <p className="text-sm text-secondary">
              La materia <strong>{nombre}</strong> ha sido dada de alta y vinculada al curso seleccionado.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3 pt-2">
            <Button
              title="Cargar otra materia"
              variant="outline"
              onClick={() => {
                setGuardado(false);
                setNombre('');
                setDescripcion('');
                setCursoId('');
                setDocenteId('');
                setErrorGeneral('');
              }}
              icon={<BookPlus className="size-4" aria-hidden />}
            />
            <Button
              title="Volver al listado de materias"
              onClick={() => navigate('/admin/materias')}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-2">
        <Link
          to="/admin/materias"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:text-primary transition-colors cursor-pointer"
        >
          <ChevronLeft className="size-4" />
          <span>Volver al listado de materias</span>
        </Link>
      </div>

      <PageHeader
        title="Alta de Materia"
        subtitle="Asigná una nueva materia al plan curricular institucional"
      />

      <form onSubmit={handleSubmit} className="card p-6 sm:p-8 space-y-5" noValidate>
        {errorGeneral ? <Alert variant="error" message={errorGeneral} /> : null}

        <FormField label="Nombre de la materia" errorMessage={errores.nombre} required>
          <Input
            icon={BookOpen}
            placeholder="Ej: Matemática I, Historia Argentina, Biología"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            error={Boolean(errores.nombre)}
            disabled={saving}
          />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Curso / División / Turno" errorMessage={errores.cursoId} required>
            <SelectInput
              placeholder={loadingDatos ? 'Cargando cursos...' : 'Seleccionar curso...'}
              value={cursoId}
              onChange={(e) => setCursoId(e.target.value)}
              options={cursos.map((c) => ({
                value: String(c.id),
                label: `${c.curso}° "${c.division}" — Turno ${c.turno}`,
              }))}
              error={Boolean(errores.cursoId)}
              disabled={loadingDatos || saving}
            />
          </FormField>

          <FormField label="Docente a cargo" errorMessage={errores.docenteId} required>
            <SelectInput
              placeholder={loadingDatos ? 'Cargando docentes...' : 'Seleccionar docente...'}
              value={docenteId}
              onChange={(e) => setDocenteId(e.target.value)}
              options={docentes.map((d) => ({
                value: String(d.id),
                label: `Prof. ${d.first_name} ${d.last_name}`,
              }))}
              error={Boolean(errores.docenteId)}
              disabled={loadingDatos || saving}
            />
          </FormField>
        </div>

        <FormField label="Descripción o Programa Curricular" errorMessage={errores.descripcion} required>
          <textarea
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            rows={4}
            placeholder="Detallá los contenidos principales, objetivos pedagógicos o alcance de la materia..."
            disabled={saving}
            className={`field-input resize-y ${errores.descripcion ? 'border-error focus:ring-error' : ''}`}
          />
        </FormField>

        <div className="mt-6 flex flex-wrap justify-end gap-3 pt-4 border-t border-border">
          <Button
            title="Cancelar"
            variant="outline"
            type="button"
            onClick={() => navigate('/admin/materias')}
            disabled={saving}
            icon={<X className="size-4" aria-hidden />}
          />
          <Button
            type="submit"
            title={saving ? 'Guardando...' : 'Guardar materia'}
            loading={saving}
            icon={<Save className="size-4" aria-hidden />}
          />
        </div>
      </form>
    </div>
  );
}
