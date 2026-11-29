import {
  BookOpen,
  Loader2,
  Save,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Button, FormField, Input, SelectInput } from '@/components/ui';
import { ApiError } from '@/services/apiClient';
import type { DocenteApi } from '@/services/docenteService';
import { updateMateria } from '@/services/materiaService';
import type { CursoDivisionTurno } from '@/types/cursoDivisionTurno';
import type { Materia, UpdateMateriaRequest } from '@/types/materia';

interface MateriaEditModalProps {
  materia: Materia | null;
  cursos: CursoDivisionTurno[];
  docentes: DocenteApi[];
  isOpen: boolean;
  onClose: () => void;
  onMateriaUpdated: (materia: Materia) => void;
}

export default function MateriaEditModal({
  materia,
  cursos,
  docentes,
  isOpen,
  onClose,
  onMateriaUpdated,
}: MateriaEditModalProps) {
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [cursoId, setCursoId] = useState('');
  const [docenteId, setDocenteId] = useState('');

  const [saving, setSaving] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');
  const [errores, setErrores] = useState({
    nombre: '',
    cursoId: '',
    docenteId: '',
    descripcion: '',
  });

  useEffect(() => {
    if (!isOpen || !materia) return;

    setNombre(materia.nombre || '');
    setDescripcion(materia.descripcion || '');
    setCursoId(String(materia.curso_division_turno_id || ''));
    setDocenteId(materia.docente_id || '');
    setErrorGeneral('');
    setErrores({ nombre: '', cursoId: '', docenteId: '', descripcion: '' });
  }, [isOpen, materia]);

  if (!isOpen || !materia) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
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
      nuevos.descripcion = 'La descripción o programa es requerido';
    } else if (descripcion.trim().length > 1000) {
      nuevos.descripcion = 'La descripción no puede exceder 1000 caracteres';
    }

    setErrores(nuevos);
    if (Object.values(nuevos).some(Boolean)) return;

    // Detectar cambios reales para no enviar datos innecesarios
    const payload: UpdateMateriaRequest = {};
    if (nombre.trim() !== materia.nombre) payload.nombre = nombre.trim();
    if (descripcion.trim() !== (materia.descripcion || '')) payload.descripcion = descripcion.trim();
    if (Number(cursoId) !== materia.curso_division_turno_id) payload.curso_division_turno_id = Number(cursoId);
    if (docenteId !== materia.docente_id) payload.docente_id = docenteId;

    if (Object.keys(payload).length === 0) {
      onClose();
      return;
    }

    setSaving(true);
    try {
      const updated = await updateMateria(materia.id, payload);
      const cursoElegido = cursos.find((c) => c.id === Number(cursoId));
      const merged: Materia = {
        ...materia,
        ...updated,
        nombre: updated.nombre || nombre.trim(),
        descripcion: updated.descripcion || descripcion.trim(),
        curso_division_turno_id: updated.curso_division_turno_id || Number(cursoId),
        curso_division: cursoElegido
          ? `${cursoElegido.curso}° "${cursoElegido.division}"`
          : updated.curso_division || materia.curso_division,
        docente_id: updated.docente_id || docenteId,
        turno: cursoElegido?.turno || updated.turno || materia.turno,
      };

      onMateriaUpdated(merged);
      onClose();
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 409) {
        setErrorGeneral('Ya existe una materia con ese nombre para el curso/división/turno seleccionado.');
      } else if (err instanceof Error) {
        setErrorGeneral(err.message);
      } else {
        setErrorGeneral('No se pudo actualizar la materia. Por favor, verificá los datos.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-materia-edit-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl border border-border/50 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/50 px-6 py-4 bg-surface/50">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BookOpen className="size-5" aria-hidden />
            </div>
            <div>
              <h3 id="modal-materia-edit-title" className="text-base font-bold text-neutral">
                Editar Materia
              </h3>
              <p className="text-xs text-secondary">Actualizá los datos curriculares o docente asignado</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-1.5 text-secondary hover:bg-surface hover:text-neutral transition-colors cursor-pointer"
            aria-label="Cerrar modal"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto" noValidate>
          {errorGeneral ? <Alert variant="error" message={errorGeneral} /> : null}

          <FormField label="Nombre de la materia" errorMessage={errores.nombre} required>
            <Input
              icon={BookOpen}
              placeholder="Ej: Matemática I"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              error={Boolean(errores.nombre)}
              disabled={saving}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Curso / División / Turno" errorMessage={errores.cursoId} required>
              <SelectInput
                placeholder="Seleccionar curso..."
                value={cursoId}
                onChange={(e) => setCursoId(e.target.value)}
                options={cursos.map((c) => ({
                  value: String(c.id),
                  label: `${c.curso}° "${c.division}" — ${c.turno}`,
                }))}
                error={Boolean(errores.cursoId)}
                disabled={saving}
              />
            </FormField>

            <FormField label="Docente a cargo" errorMessage={errores.docenteId} required>
              <SelectInput
                placeholder="Seleccionar docente..."
                value={docenteId}
                onChange={(e) => setDocenteId(e.target.value)}
                options={docentes.map((d) => ({
                  value: String(d.id),
                  label: `Prof. ${d.first_name} ${d.last_name}`,
                }))}
                error={Boolean(errores.docenteId)}
                disabled={saving}
              />
            </FormField>
          </div>

          <FormField label="Descripción o Programa Curricular" errorMessage={errores.descripcion} required>
            <textarea
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              rows={4}
              placeholder="Describí los contenidos o alcances del programa..."
              disabled={saving}
              className={`field-input resize-y ${errores.descripcion ? 'border-error focus:ring-error' : ''}`}
            />
          </FormField>

          {/* Footer */}
          <div className="flex justify-end gap-3 pt-3 border-t border-border/50">
            <Button
              title="Cancelar"
              variant="outline"
              type="button"
              disabled={saving}
              onClick={onClose}
            />
            <Button
              title={saving ? 'Guardando...' : 'Guardar Cambios'}
              type="submit"
              disabled={saving}
              icon={saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            />
          </div>
        </form>
      </div>
    </div>
  );
}
