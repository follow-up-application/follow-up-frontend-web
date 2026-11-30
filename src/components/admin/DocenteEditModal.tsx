import {
  AlertCircle,
  Calendar,
  Check,
  Edit2,
  IdCard,
  Loader2,
  Phone,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { updateDocente } from '@/services/docenteService';
import { ApiError } from '@/services/apiClient';
import type { DocenteApi, UpdateDocentePayload } from '@/types/docente';

interface DocenteEditModalProps {
  docente: DocenteApi | null;
  isOpen: boolean;
  onClose: () => void;
  onDocenteActualizado: (docente: DocenteApi) => void;
}

export default function DocenteEditModal({
  docente,
  isOpen,
  onClose,
  onDocenteActualizado,
}: DocenteEditModalProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dni, setDni] = useState('');
  const [telephone, setTelephone] = useState('');
  const [fechaIngreso, setFechaIngreso] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !docente) return;

    setFirstName(docente.first_name || '');
    setLastName(docente.last_name || '');
    setDni(docente.dni ? String(docente.dni) : '');
    setTelephone(docente.telephone || '');

    // Formatear fecha para el input type="date" (YYYY-MM-DD)
    if (docente.fecha_ingreso) {
      if (/^\d{2}\/\d{2}\/\d{4}$/.test(docente.fecha_ingreso)) {
        const [d, m, y] = docente.fecha_ingreso.split('/');
        setFechaIngreso(`${y}-${m}-${d}`);
      } else if (/^\d{4}-\d{2}-\d{2}/.test(docente.fecha_ingreso)) {
        setFechaIngreso(docente.fecha_ingreso.substring(0, 10));
      } else {
        setFechaIngreso('');
      }
    } else {
      setFechaIngreso('');
    }

    setError('');
  }, [isOpen, docente]);

  if (!isOpen || !docente) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    // Validaciones
    if (!firstName.trim() || !lastName.trim()) {
      setError('El nombre y apellido son obligatorios.');
      return;
    }

    const dniNum = Number(dni.trim());
    if (!dni.trim() || isNaN(dniNum) || dni.trim().length < 7 || dni.trim().length > 8) {
      setError('El DNI debe ser un número válido de 7 u 8 dígitos.');
      return;
    }

    if (!telephone.trim()) {
      setError('El teléfono es obligatorio.');
      return;
    }

    // Convertir YYYY-MM-DD a DD/MM/YYYY para el backend
    let fechaIngresoPayload: string | undefined;
    if (fechaIngreso) {
      const partes = fechaIngreso.split('-');
      if (partes.length === 3) {
        fechaIngresoPayload = `${partes[2]}/${partes[1]}/${partes[0]}`;
      }
    }

    const payload: UpdateDocentePayload = {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      dni: dniNum,
      telephone: telephone.trim(),
      ...(fechaIngresoPayload ? { fecha_ingreso: fechaIngresoPayload } : {}),
    };

    setLoading(true);
    try {
      const actualizado = await updateDocente(docente.id, payload);
      onDocenteActualizado({
        ...docente,
        ...actualizado,
        activo: docente.activo !== undefined ? docente.activo : true,
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message || 'Error al actualizar los datos del docente.');
      } else {
        setError('Ocurrió un error inesperado al intentar guardar los cambios.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-2xs">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl border border-outline-variant/60 flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-6 border-b border-outline-variant/60 bg-surface-container/30 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Edit2 className="size-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-on-surface">Editar Datos del Docente</h2>
              <p className="text-xs text-secondary">
                Legajo: <span className="font-mono">{docente.id}</span> &middot; @{docente.username}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
            aria-label="Cerrar modal"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-6 space-y-4 overflow-y-auto flex-1">
            {error ? (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                <AlertCircle className="size-4 shrink-0 text-rose-600 mt-0.5" />
                <span className="leading-relaxed">{error}</span>
              </div>
            ) : null}

            {/* Nombre y Apellido */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                  Nombre
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-outline" />
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Ej. Juan"
                    className="field-input pl-9 text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                  Apellido
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-outline" />
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Ej. Pérez"
                    className="field-input pl-9 text-sm"
                    required
                  />
                </div>
              </div>
            </div>

            {/* DNI y Teléfono */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                  DNI (Sin puntos)
                </label>
                <div className="relative">
                  <IdCard className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-outline" />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={dni}
                    onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))}
                    placeholder="Ej. 30123456"
                    maxLength={8}
                    className="field-input pl-9 text-sm font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                  Teléfono
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-outline" />
                  <input
                    type="tel"
                    value={telephone}
                    onChange={(e) => setTelephone(e.target.value)}
                    placeholder="Ej. 3512345678"
                    className="field-input pl-9 text-sm"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Fecha de Ingreso */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                Fecha de Ingreso Institucional
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-outline" />
                <input
                  type="date"
                  value={fechaIngreso}
                  onChange={(e) => setFechaIngreso(e.target.value)}
                  className="field-input pl-9 text-sm cursor-pointer"
                />
              </div>
              <p className="text-2xs text-secondary mt-1">
                Formato institucional: Día / Mes / Año.
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-outline-variant/60 bg-surface-container/30 flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-secondary hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-primary hover:bg-primary/90 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <Check className="size-3.5" />
                  <span>Guardar Cambios</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
