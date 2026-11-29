import {
  Check,
  CheckCircle2,
  Copy,
  GraduationCap,
  HeartHandshake,
  Loader2,
  Save,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Button, FormField, SelectInput } from '@/components/ui';
import { ApiError } from '@/services/apiClient';
import { getAlumnos } from '@/services/alumnoService';
import { getTutores } from '@/services/tutorService';
import { crearVinculoTutorAlumno } from '@/services/tutorAlumnoService';
import type { AlumnoApi } from '@/types/alumno';
import type { Tutor } from '@/types/tutor';
import type { Parentesco, TutorAlumnoResponse } from '@/types/tutorAlumno';

interface NuevoVinculoModalProps {
  isOpen: boolean;
  onClose: () => void;
  alumnoPreseleccionado?: AlumnoApi | null;
  tutorPreseleccionado?: Tutor | null;
  onVinculoCreado: (vinculo: TutorAlumnoResponse) => void;
}

export default function NuevoVinculoModal({
  isOpen,
  onClose,
  alumnoPreseleccionado,
  tutorPreseleccionado,
  onVinculoCreado,
}: NuevoVinculoModalProps) {
  const [alumnos, setAlumnos] = useState<AlumnoApi[]>([]);
  const [tutores, setTutores] = useState<Tutor[]>([]);
  const [loadingDatos, setLoadingDatos] = useState(false);

  const [alumnoId, setAlumnoId] = useState('');
  const [tutorId, setTutorId] = useState('');
  const [relationship, setRelationship] = useState<Parentesco>('madre');
  const [otraRelacion, setOtraRelacion] = useState('');

  const [saving, setSaving] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');
  const [vinculoExitoso, setVinculoExitoso] = useState<TutorAlumnoResponse | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setAlumnoId('');
      setTutorId('');
      setRelationship('madre');
      setOtraRelacion('');
      setErrorGeneral('');
      setVinculoExitoso(null);
      setCopiado(false);
      return;
    }

    if (alumnoPreseleccionado) {
      setAlumnoId(alumnoPreseleccionado.id);
    }
    if (tutorPreseleccionado) {
      setTutorId(tutorPreseleccionado.id);
    }

    setLoadingDatos(true);
    Promise.all([
      getAlumnos().catch(() => [] as AlumnoApi[]),
      getTutores().catch(() => [] as Tutor[]),
    ])
      .then(([alumnosData, tutoresData]) => {
        setAlumnos(alumnosData.filter((a) => a.activo !== false));
        setTutores(tutoresData.filter((t) => t.activo !== false));
      })
      .finally(() => setLoadingDatos(false));
  }, [isOpen, alumnoPreseleccionado, tutorPreseleccionado]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorGeneral('');

    const targetAlumnoId = alumnoPreseleccionado ? alumnoPreseleccionado.id : alumnoId;
    const targetTutorId = tutorPreseleccionado ? tutorPreseleccionado.id : tutorId;

    if (!targetAlumnoId) {
      setErrorGeneral('Debes seleccionar un alumno para vincular.');
      return;
    }

    if (!targetTutorId) {
      setErrorGeneral('Debes seleccionar un tutor responsable.');
      return;
    }

    if (relationship === 'otra' && !otraRelacion.trim()) {
      setErrorGeneral('Por favor, especificá el parentesco o relación.');
      return;
    }

    setSaving(true);
    try {
      const res = await crearVinculoTutorAlumno({
        alumno_id: targetAlumnoId,
        tutor_id: targetTutorId,
        relationship,
        otra_relacion: relationship === 'otra' ? otraRelacion.trim() : undefined,
      });

      setVinculoExitoso(res);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 422) {
        setErrorGeneral('Los datos enviados no son válidos o el vínculo ya se encuentra registrado.');
      } else if (err instanceof ApiError) {
        setErrorGeneral(err.message);
      } else {
        setErrorGeneral('Ocurrió un error al registrar el vínculo tutor-alumno.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCerrar = () => {
    if (vinculoExitoso) {
      onVinculoCreado(vinculoExitoso);
    }
    onClose();
  };

  const copiarCodigo = async (codigo: string) => {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-vinculo-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl border border-border/50 animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/50 px-6 py-4 bg-surface/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <HeartHandshake className="size-5" aria-hidden />
            </div>
            <div>
              <h3 id="modal-vinculo-title" className="text-base font-bold text-neutral">
                {vinculoExitoso ? '¡Vínculo Establecido!' : 'Vincular Tutor y Alumno'}
              </h3>
              <p className="text-xs text-secondary">
                {vinculoExitoso
                  ? 'Código institucional generado para el tutor'
                  : 'Asignar responsabilidad legal y académica'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCerrar}
            className="rounded-lg p-1.5 text-secondary hover:bg-surface hover:text-neutral transition-colors cursor-pointer"
            aria-label="Cerrar modal"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Body */}
        {vinculoExitoso ? (
          <div className="p-6 space-y-5 overflow-y-auto">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 mx-auto">
              <CheckCircle2 className="size-8" />
            </div>

            <div className="text-center space-y-1">
              <h4 className="text-base font-bold text-neutral">
                Vínculo registrado exitosamente
              </h4>
              <p className="text-xs text-secondary max-w-md mx-auto">
                El tutor ha quedado vinculado al alumno en el sistema institucional. Compartí el siguiente código con el tutor para su registro o validación:
              </p>
            </div>

            <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-secondary uppercase tracking-wider block">
                  Código Institucional de Vinculación
                </span>
                <span className="font-mono text-lg font-bold text-primary tracking-wider">
                  {vinculoExitoso.codigo_institucional}
                </span>
              </div>
              <button
                type="button"
                onClick={() => copiarCodigo(vinculoExitoso.codigo_institucional)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-border shadow-2xs hover:bg-surface text-neutral transition-colors cursor-pointer"
              >
                {copiado ? (
                  <>
                    <Check className="size-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex justify-end pt-3 border-t border-border/50">
              <Button title="Entendido y Cerrar" onClick={handleCerrar} />
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto" noValidate>
            {errorGeneral ? <Alert variant="error" message={errorGeneral} /> : null}

            {/* Bloque Alumno */}
            {alumnoPreseleccionado ? (
              <div className="p-3.5 rounded-xl border border-border/50 bg-surface/50 space-y-1">
                <span className="text-[11px] font-semibold text-secondary uppercase tracking-wider flex items-center gap-1.5">
                  <GraduationCap className="size-3.5 text-primary" />
                  Alumno Seleccionado
                </span>
                <p className="text-sm font-bold text-neutral">
                  {alumnoPreseleccionado.first_name} {alumnoPreseleccionado.last_name}
                </p>
                <p className="text-xs text-secondary">
                  DNI: {alumnoPreseleccionado.dni} • Curso: {alumnoPreseleccionado.curso_division}
                </p>
              </div>
            ) : (
              <FormField label="Alumno a vincular" required>
                <SelectInput
                  placeholder={loadingDatos ? 'Cargando alumnos...' : 'Seleccionar alumno...'}
                  value={alumnoId}
                  onChange={(e) => setAlumnoId(e.target.value)}
                  options={alumnos.map((a) => ({
                    value: a.id,
                    label: `${a.last_name}, ${a.first_name} (DNI ${a.dni} — ${a.curso_division})`,
                  }))}
                  disabled={loadingDatos || saving}
                />
              </FormField>
            )}

            {/* Bloque Tutor */}
            {tutorPreseleccionado ? (
              <div className="p-3.5 rounded-xl border border-border/50 bg-surface/50 space-y-1">
                <span className="text-[11px] font-semibold text-secondary uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="size-3.5 text-primary" />
                  Tutor Seleccionado
                </span>
                <p className="text-sm font-bold text-neutral">
                  {tutorPreseleccionado.first_name} {tutorPreseleccionado.last_name}
                </p>
                <p className="text-xs text-secondary">
                  DNI: {tutorPreseleccionado.dni} • Email: {tutorPreseleccionado.email}
                </p>
              </div>
            ) : (
              <FormField label="Tutor responsable" required>
                <SelectInput
                  placeholder={loadingDatos ? 'Cargando tutores...' : 'Seleccionar tutor...'}
                  value={tutorId}
                  onChange={(e) => setTutorId(e.target.value)}
                  options={tutores.map((t) => ({
                    value: t.id,
                    label: `${t.last_name}, ${t.first_name} (DNI ${t.dni}${t.email ? ` — ${t.email}` : ''})`,
                  }))}
                  disabled={loadingDatos || saving}
                />
              </FormField>
            )}

            {/* Parentesco */}
            <div className="space-y-2">
              <label className="field-label">Parentesco / Rol Legal *</label>
              <div className="grid grid-cols-3 gap-2">
                {(['madre', 'padre', 'otra'] as Parentesco[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setRelationship(p)}
                    className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-colors cursor-pointer capitalize ${
                      relationship === p
                        ? 'bg-primary text-white border-primary shadow-xs'
                        : 'bg-white border-border/60 text-secondary hover:bg-surface'
                    }`}
                  >
                    {p === 'madre' ? 'Madre' : p === 'padre' ? 'Padre' : 'Otro parentesco'}
                  </button>
                ))}
              </div>
            </div>

            {relationship === 'otra' ? (
              <FormField label="Especificar parentesco o tutela" required>
                <input
                  type="text"
                  value={otraRelacion}
                  onChange={(e) => setOtraRelacion(e.target.value)}
                  placeholder="Ej: Abuelo/a, Tío/a, Tutor Legal, Hermano/a Mayor"
                  className="field-input text-xs sm:text-sm"
                  disabled={saving}
                />
              </FormField>
            ) : null}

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
                title={saving ? 'Vinculando...' : 'Establecer Vínculo'}
                type="submit"
                disabled={saving || loadingDatos}
                icon={
                  saving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Save className="size-4" />
                  )
                }
              />
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
