import {
  AlertCircle,
  Check,
  Edit2,
  IdCard,
  Loader2,
  Mail,
  Phone,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '@/services/apiClient';
import { updateTutor } from '@/services/tutorService';
import type { Tutor, UpdateTutorRequest } from '@/types/tutor';

interface TutorEditModalProps {
  tutor: Tutor | null;
  isOpen: boolean;
  onClose: () => void;
  onTutorActualizado: (tutor: Tutor) => void;
}

function formatearDni(dni: number | string): string {
  return String(dni).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export default function TutorEditModal({
  tutor,
  isOpen,
  onClose,
  onTutorActualizado,
}: TutorEditModalProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [telephone, setTelephone] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !tutor) return;

    setFirstName(tutor.first_name || '');
    setLastName(tutor.last_name || '');
    setTelephone(tutor.telephone || '');
    setEmail(tutor.email || '');
    setError('');
  }, [isOpen, tutor]);

  if (!isOpen || !tutor) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    // Validaciones
    if (!firstName.trim() || !lastName.trim()) {
      setError('Por favor, ingresá el nombre y apellido del tutor.');
      return;
    }

    if (!telephone.trim()) {
      setError('Por favor, ingresá un teléfono de contacto.');
      return;
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Por favor, ingresá un correo electrónico válido.');
      return;
    }

    const payload: UpdateTutorRequest = {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      telephone: telephone.trim(),
      email: email.trim().toLowerCase(),
    };

    setLoading(true);

    try {
      const actualizado = await updateTutor(tutor.id, payload);
      onTutorActualizado(actualizado);
      onClose();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.status === 422) {
          setError('El correo electrónico ya se encuentra registrado por otro usuario.');
        } else {
          setError(err.message || 'Error al actualizar los datos del tutor.');
        }
      } else {
        setError('Ocurrió un error inesperado al actualizar el tutor.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral/60 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-tutor-modal-title"
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl flex flex-col">
        {/* Encabezado */}
        <div className="relative border-b border-border/50 bg-linear-to-r from-primary/10 via-primary/5 to-transparent px-6 py-5">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 rounded-full p-2 text-secondary hover:bg-black/5 hover:text-neutral transition cursor-pointer"
            aria-label="Cerrar modal"
          >
            <X className="size-5" />
          </button>

          <div className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-xl bg-primary text-white shadow-md shadow-primary/20">
              <Edit2 className="size-5" />
            </div>
            <div>
              <h2 id="edit-tutor-modal-title" className="text-lg font-black text-neutral">
                Editar Datos del Tutor
              </h2>
              <p className="text-xs text-secondary mt-0.5">
                DNI {formatearDni(tutor.dni)} · Actualización de información personal y contacto
              </p>
            </div>
          </div>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-error/30 bg-error/10 p-3.5 text-xs text-error font-medium">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* DNI (Solo lectura) */}
          <div>
            <label className="block text-xs font-bold text-neutral mb-1.5">
              Documento Nacional de Identidad (DNI)
            </label>
            <div className="relative">
              <IdCard className="absolute left-3 top-2.5 size-4 text-secondary/60 pointer-events-none" />
              <input
                type="text"
                disabled
                value={formatearDni(tutor.dni)}
                className="w-full rounded-xl border border-border/60 bg-surface/80 pl-9 pr-3 py-2 text-sm text-secondary font-bold cursor-not-allowed"
              />
            </div>
            <p className="text-[11px] text-secondary mt-1">El DNI no puede ser modificado por seguridad institucional.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Nombre */}
            <div>
              <label htmlFor="tutor-first-name" className="block text-xs font-bold text-neutral mb-1.5">
                Nombre <span className="text-error">*</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 size-4 text-secondary/60 pointer-events-none" />
                <input
                  id="tutor-first-name"
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Ej: Laura"
                  className="w-full rounded-xl border border-border bg-white pl-9 pr-3 py-2 text-sm text-neutral font-medium focus:border-primary focus:outline-hidden transition"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Apellido */}
            <div>
              <label htmlFor="tutor-last-name" className="block text-xs font-bold text-neutral mb-1.5">
                Apellido <span className="text-error">*</span>
              </label>
              <input
                id="tutor-last-name"
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Ej: Gómez"
                className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm text-neutral font-medium focus:border-primary focus:outline-hidden transition"
                disabled={loading}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Teléfono */}
            <div>
              <label htmlFor="tutor-phone" className="block text-xs font-bold text-neutral mb-1.5">
                Teléfono <span className="text-error">*</span>
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-2.5 size-4 text-secondary/60 pointer-events-none" />
                <input
                  id="tutor-phone"
                  type="tel"
                  required
                  value={telephone}
                  onChange={(e) => setTelephone(e.target.value)}
                  placeholder="Ej: 3514445566"
                  className="w-full rounded-xl border border-border bg-white pl-9 pr-3 py-2 text-sm text-neutral font-medium focus:border-primary focus:outline-hidden transition"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label htmlFor="tutor-email" className="block text-xs font-bold text-neutral mb-1.5">
                Email / Usuario <span className="text-error">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 size-4 text-secondary/60 pointer-events-none" />
                <input
                  id="tutor-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ejemplo@email.com"
                  className="w-full rounded-xl border border-border bg-white pl-9 pr-3 py-2 text-sm text-neutral font-medium focus:border-primary focus:outline-hidden transition"
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          {/* Pie de acciones */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border/50">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-border px-4 py-2 text-xs font-bold text-neutral hover:bg-surface transition cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-primary-dark transition cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Guardando...
                </>
              ) : (
                <>
                  <Check className="size-4" /> Guardar Cambios
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
