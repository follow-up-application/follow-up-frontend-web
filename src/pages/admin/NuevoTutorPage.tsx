import { Save, UserCheck, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, FormField, Input, PageHeader } from '@/components/ui';
import { ApiError } from '@/services/apiClient';
import { crearTutor } from '@/services/tutorService';
import {
  esDniValido,
  esEmailValido,
  esNombreValido,
  esTelefonoValido,
} from '@/utils/validations';

type Errores = Partial<Record<string, string>>;

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="mt-2 mb-4 flex items-center gap-2 text-sm font-extrabold tracking-wider text-secondary uppercase">
      <UserCheck className="size-4" aria-hidden />
      {children}
    </h2>
  );
}

export default function NuevoTutorPage() {
  const navigate = useNavigate();

  const [apellido, setApellido] = useState('');
  const [nombre, setNombre] = useState('');
  const [dni, setDni] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [saving, setSaving] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');
  const [errores, setErrores] = useState<Errores>({});

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorGeneral('');

    const nuevosErrores: Errores = {};

    if (!nombre.trim()) {
      nuevosErrores.nombre = 'El nombre es obligatorio.';
    } else if (!esNombreValido(nombre)) {
      nuevosErrores.nombre = 'Solo puede contener letras.';
    }

    if (!apellido.trim()) {
      nuevosErrores.apellido = 'El apellido es obligatorio.';
    } else if (!esNombreValido(apellido)) {
      nuevosErrores.apellido = 'Solo puede contener letras.';
    }

    if (!dni.trim()) {
      nuevosErrores.dni = 'El DNI es obligatorio.';
    } else if (!esDniValido(dni)) {
      nuevosErrores.dni = 'Debe tener 7 u 8 dígitos numéricos.';
    }

    if (!telefono.trim()) {
      nuevosErrores.telefono = 'El teléfono es obligatorio.';
    } else if (!esTelefonoValido(telefono)) {
      nuevosErrores.telefono = 'Formato de teléfono inválido.';
    }

    if (!email.trim()) {
      nuevosErrores.email = 'El correo electrónico es obligatorio.';
    } else if (!esEmailValido(email)) {
      nuevosErrores.email = 'Formato de correo electrónico inválido.';
    }

    if (password && password.length < 8) {
      nuevosErrores.password = 'La contraseña debe tener al menos 8 caracteres.';
    }

    setErrores(nuevosErrores);

    if (Object.keys(nuevosErrores).length > 0) {
      return;
    }

    setSaving(true);

    try {
      await crearTutor({
        first_name: nombre.trim(),
        last_name: apellido.trim(),
        dni: Number(dni.trim()),
        telephone: telefono.trim(),
        email: email.trim().toLowerCase(),
        ...(password.trim() ? { password: password.trim() } : {}),
      });

      navigate('/admin/tutores', { replace: true });
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.status === 422) {
          const mensaje = err.message.toLowerCase();
          if (mensaje.includes('dni')) {
            setErrorGeneral('Ya existe un usuario o tutor registrado con ese DNI.');
          } else if (mensaje.includes('email') || mensaje.includes('correo')) {
            setErrorGeneral('El correo electrónico ya se encuentra registrado.');
          } else {
            setErrorGeneral(err.message || 'Datos inválidos. Por favor, revisá los campos.');
          }
        } else {
          setErrorGeneral(err.message || 'Error al dar de alta al tutor.');
        }
      } else {
        setErrorGeneral('Ocurrió un error inesperado al registrar el tutor.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Cargar Tutor"
        subtitle="Registro directo de padre, madre o tutor responsable en el sistema"
      />

      <form onSubmit={handleSubmit} className="card p-6 sm:p-8 space-y-6" noValidate>
        {errorGeneral && <Alert variant="error" message={errorGeneral} />}

        <SectionTitle>Datos Personales e Identidad</SectionTitle>

        <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
          <FormField label="Nombre" errorMessage={errores.nombre} required>
            <Input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Laura"
              error={Boolean(errores.nombre)}
              disabled={saving}
            />
          </FormField>

          <FormField label="Apellido" errorMessage={errores.apellido} required>
            <Input
              value={apellido}
              onChange={(e) => setApellido(e.target.value)}
              placeholder="Ej: Gómez"
              error={Boolean(errores.apellido)}
              disabled={saving}
            />
          </FormField>
        </div>

        <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
          <FormField label="DNI" errorMessage={errores.dni} required>
            <Input
              type="text"
              inputMode="numeric"
              maxLength={8}
              value={dni}
              onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))}
              placeholder="Ej: 30123456"
              error={Boolean(errores.dni)}
              disabled={saving}
            />
          </FormField>

          <FormField label="Teléfono de contacto" errorMessage={errores.telefono} required>
            <Input
              type="tel"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="Ej: 3514445566"
              error={Boolean(errores.telefono)}
              disabled={saving}
            />
          </FormField>
        </div>

        <SectionTitle>Cuenta y Acceso Institucional</SectionTitle>

        <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
          <FormField label="Correo electrónico" errorMessage={errores.email} required>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="laura.gomez@ejemplo.com"
              error={Boolean(errores.email)}
              disabled={saving}
            />
          </FormField>

          <FormField
            label="Contraseña inicial (opcional)"
            errorMessage={errores.password}
          >
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Por defecto se usará el DNI"
              error={Boolean(errores.password)}
              disabled={saving}
            />
          </FormField>
        </div>

        <p className="text-xs text-secondary italic">
          * Si no se especifica una contraseña inicial, el tutor podrá iniciar sesión utilizando su DNI como contraseña predeterminada y luego cambiarla desde su perfil.
        </p>

        {/* Acciones */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-border/50">
          <Button
            type="button"
            title="Cancelar"
            variant="outline"
            icon={<X className="size-4" aria-hidden />}
            onClick={() => navigate('/admin/tutores')}
            disabled={saving}
          />
          <Button
            type="submit"
            title={saving ? 'Guardando tutor...' : 'Guardar tutor'}
            icon={<Save className="size-4" aria-hidden />}
            disabled={saving}
          />
        </div>
      </form>
    </div>
  );
}
