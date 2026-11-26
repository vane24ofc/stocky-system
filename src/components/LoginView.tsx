import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Moon,
  Store,
  Sun,
  UserPlus,
  Users,
  X,
  ZapOff,
} from 'lucide-react';
import { useStocky } from '../context/StockyContext';
import { BusinessMode, UserRole } from '../types';
import { BrandLogo } from './BrandLogo';
import {
  IllusAlerts,
  IllusArduino,
  IllusClients,
  IllusInventory,
  IllusOrders,
  IllusPos,
  IllusReports,
  IllusSecurity,
} from './IllustratedIcons';
import { evaluatePasswordPolicy, PasswordPolicyField } from './PasswordPolicyField';

const ROLE_LABELS: Record<UserRole, string> = {
  owner: 'Propietario / Admin',
  seller: 'Trabajador / Vendedor',
  warehouse: 'Bodeguero',
  supplier: 'Proveedor',
};

const RequiredMark = () => (
  <span className="text-red-600 dark:text-red-400 font-bold ml-0.5" title="Campo obligatorio">
    *
  </span>
);

export const LoginView: React.FC = () => {
  const {
    store,
    loginWithCredentials,
    quickLogin,
    registerWorker,
    updateAccessibility,
  } = useStocky();

  const [mode, setMode] = useState<BusinessMode>(store.businessMode);
  const [identifier, setIdentifier] = useState('carlos.admin');
  const [password, setPassword] = useState('stocky');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Worker Registration Modal state
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [regName, setRegName] = useState('');
  const [regDoc, setRegDoc] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('seller');
  const [regPassword, setRegPassword] = useState('');
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});
  const [showAboutModal, setShowAboutModal] = useState(false);

  useEffect(() => {
    if (!showAboutModal && !showRegisterModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowAboutModal(false);
        setShowRegisterModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAboutModal, showRegisterModal]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!identifier.trim()) {
      setFormError('Ingresa tu usuario o correo electrónico obligatorio (*).');
      return;
    }
    if (!password.trim()) {
      setFormError('Ingresa tu contraseña obligatoria (*).');
      return;
    }
    setSubmitting(true);
    const ok = await loginWithCredentials(identifier, password, mode);
    setSubmitting(false);
    if (!ok) {
      setFormError('No se pudo validar el acceso. Revisa tus datos o usa un perfil de prueba.');
    }
  };

  const validateAndRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (regName.trim().length < 3) errs.name = 'Nombre completo requerido (mín. 3 letras).';
    if (regDoc.trim().length < 5) errs.documentId = 'Documento de identidad obligatorio.';
    if (!regEmail.includes('@')) errs.email = 'Correo electrónico válido obligatorio.';
    if (regUsername.trim().length < 4) errs.username = 'Usuario obligatorio (mín. 4 caracteres).';

    const passCheck = evaluatePasswordPolicy(regPassword);
    if (!passCheck.isValid) {
      errs.password =
        'La contraseña debe cumplir las 5 reglas de seguridad (8+ caracteres, mayúscula, minúscula, número y símbolo).';
    }

    setRegErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const created = await registerWorker({
      name: regName,
      documentId: regDoc,
      phone: regPhone || '300 000 0000',
      email: regEmail,
      username: regUsername,
      role: regRole,
      password: regPassword,
    });

    if (created) {
      setIdentifier(created.username);
      setPassword(regPassword);
      setShowRegisterModal(false);
      setRegName('');
      setRegDoc('');
      setRegPhone('');
      setRegEmail('');
      setRegUsername('');
      setRegPassword('');
      setRegErrors({});
    }
  };

  const visibleProfiles = store.users.filter((u) => {
    if (!u.active) return false;
    if (mode === 'small' && u.role === 'warehouse') return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-neutral-100 dark:bg-neutral-950 text-neutral-950 dark:text-neutral-50 flex flex-col transition-colors duration-300 ease-in-out">
      {/* Compact Sticky Responsive Top Bar */}
      <header className="sticky top-0 z-30 w-full border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur transition-colors duration-300 ease-in-out">
        <div className="w-full max-w-none px-3 sm:px-5 lg:px-7 py-2.5 flex items-center justify-between gap-2 sm:gap-4">
          <BrandLogo size="topbar" />
          <div className="flex items-center gap-1 sm:gap-2 min-w-0 shrink-0">
          <button
            type="button"
            onClick={() =>
              updateAccessibility({
                theme: store.accessibility.theme === 'dark' ? 'light' : 'dark',
              })
            }
            aria-label={store.accessibility.theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            title={store.accessibility.theme === 'dark' ? 'Tema Claro' : 'Tema Oscuro'}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-medium hover:border-violet-500 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            {store.accessibility.theme === 'dark' ? (
              <Sun className="h-4 w-4 text-violet-400 shrink-0" />
            ) : (
              <Moon className="h-4 w-4 text-violet-600 shrink-0" />
            )}
            <span className="hidden sm:inline">
              {store.accessibility.theme === 'dark' ? 'Claro' : 'Oscuro'}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={store.accessibility.highContrast}
            aria-label="Alternar alto contraste"
            title="Alto Contraste"
            onClick={() =>
              updateAccessibility({
                highContrast: !store.accessibility.highContrast,
              })
            }
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              store.accessibility.highContrast
                ? 'border-violet-600 bg-violet-600 text-white'
                : 'border-neutral-200 dark:border-neutral-800 hover:border-violet-500'
            }`}
          >
            <Eye className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Alto Contraste</span>
          </button>

          <button
            type="button"
            aria-pressed={store.accessibility.reduceMotion}
            aria-label="Alternar reducir animaciones"
            title="Reducir Animaciones"
            onClick={() =>
              updateAccessibility({
                reduceMotion: !store.accessibility.reduceMotion,
              })
            }
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              store.accessibility.reduceMotion
                ? 'border-violet-600 bg-violet-600 text-white'
                : 'border-neutral-200 dark:border-neutral-800 hover:border-violet-500'
            }`}
          >
            <ZapOff className="h-4 w-4 shrink-0" />
            <span className="hidden lg:inline">Reducir Animaciones</span>
          </button>

          <button
            type="button"
            onClick={() => setShowRegisterModal(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 active:bg-violet-800 text-white px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span className="md:hidden">Registrar</span>
            <span className="hidden md:inline">Registrar Trabajador</span>
          </button>
          </div>
        </div>
      </header>

      {/* Balanced Full-Width Split Workspace */}
      <main className="flex-1 w-full max-w-none px-3 sm:px-5 lg:px-7 py-2.5 sm:py-3 lg:py-4 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-9 xl:gap-12 items-center">
        {/* Left: Operational Context, Business Mode & Quick Role Access */}
        <section className="lg:col-span-7 space-y-3.5 lg:space-y-4 min-w-0">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs sm:text-[13px] font-bold tracking-wide text-violet-700 dark:text-violet-400">
                Sistema POS · Control Kárdex · Picking LED Arduino
              </p>
              <button
                type="button"
                onClick={() => setShowAboutModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 dark:border-violet-800 bg-violet-50/80 dark:bg-violet-950/40 px-3 py-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/50 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Info className="h-3.5 w-3.5 shrink-0" />
                <span>Sobre Stocky</span>
              </button>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-[2.4rem] xl:text-[2.6rem] font-bold tracking-tight text-neutral-950 dark:text-white leading-[1.12] [text-wrap:balance]">
              Control ágil de caja, inventario y estantería inteligente.
            </h1>
            <p className="text-xs sm:text-sm lg:text-base text-neutral-600 dark:text-neutral-400 max-w-4xl leading-relaxed">
              Para minimercados, tiendas de barrio, droguerías, papelerías y ferreterías. Opera con códigos de barras, semáforo de stock y guías LED físicas.
            </p>
          </div>

          {/* Business Mode Selector */}
          <div className="space-y-2.5">
            <label className="block text-xs sm:text-[13px] font-bold text-neutral-800 dark:text-neutral-200">
              1. Modo operativo del comercio
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 lg:gap-4">
              <button
                type="button"
                onClick={() => setMode('small')}
                className={`text-left rounded-xl border p-3.5 lg:p-4 xl:p-5 transition-colors cursor-pointer ${
                  mode === 'small'
                    ? 'border-violet-600 bg-violet-50/80 dark:bg-violet-950/35 shadow-xs'
                    : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-violet-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div
                    className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                      mode === 'small'
                        ? 'bg-violet-600 text-white'
                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    <Store className="h-4.5 w-4.5" />
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md ${
                      mode === 'small'
                        ? 'bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300'
                        : 'text-violet-700 dark:text-violet-300'
                    }`}
                  >
                    {mode === 'small' ? 'Seleccionado' : 'Elegir'}
                  </span>
                </div>
                <p className="font-display font-bold text-sm lg:text-base">
                  Negocio Pequeño (Unificado)
                </p>
                <p className="mt-1 text-xs lg:text-[13px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  Caja, Kárdex y Arduino integrados en una misma vista.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('medium')}
                className={`text-left rounded-xl border p-3.5 lg:p-4 xl:p-5 transition-colors cursor-pointer ${
                  mode === 'medium'
                    ? 'border-violet-600 bg-violet-50/80 dark:bg-violet-950/35 shadow-xs'
                    : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-violet-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div
                    className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                      mode === 'medium'
                        ? 'bg-violet-600 text-white'
                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    <Building2 className="h-4.5 w-4.5" />
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md ${
                      mode === 'medium'
                        ? 'bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300'
                        : 'text-violet-700 dark:text-violet-300'
                    }`}
                  >
                    {mode === 'medium' ? 'Seleccionado' : 'Elegir'}
                  </span>
                </div>
                <p className="font-display font-bold text-sm lg:text-base">
                  Negocio Mediano (Multirol)
                </p>
                <p className="mt-1 text-xs lg:text-[13px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  Propietario, Vendedor, Bodeguero y Portal Proveedor separados.
                </p>
              </button>
            </div>
          </div>

          {/* Quick Role Access */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-[13px] font-bold text-neutral-800 dark:text-neutral-200">
                2. Acceso rápido por perfil (1 clic)
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:gap-4">
              {visibleProfiles.map((user) => {
                const Illus =
                  user.role === 'owner'
                    ? IllusSecurity
                    : user.role === 'warehouse'
                    ? IllusInventory
                    : user.role === 'supplier'
                    ? IllusOrders
                    : IllusClients;
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => quickLogin(user.id, mode)}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3.5 py-2.5 lg:px-4 lg:py-3 text-left hover:border-violet-600 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-xl bg-violet-50/80 dark:bg-violet-950/40 flex items-center justify-center shrink-0">
                        <Illus className="h-7 w-7 lg:h-8 lg:w-8" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-neutral-950 dark:text-white truncate">
                          {user.name}
                        </p>
                        <p className="text-[11px] lg:text-xs text-neutral-500 dark:text-neutral-400 truncate">
                          {ROLE_LABELS[user.role]}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-neutral-400 group-hover:text-violet-600 shrink-0 transition-colors" />
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Credentials Card */}
        <section className="lg:col-span-5 min-w-0">
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 sm:p-6 lg:p-7 shadow-sm shadow-neutral-900/5 dark:shadow-black/30">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
              <div>
                <h2 className="font-display text-lg lg:text-xl font-bold">Iniciar Sesión</h2>
                <p className="text-xs lg:text-[13px] text-neutral-500 dark:text-neutral-400">
                  {store.businessName} · <span className="text-red-600 font-bold">*</span> Obligatorio
                </p>
              </div>
              <KeyRound className="h-5 w-5 lg:h-6 lg:w-6 text-violet-600 dark:text-violet-400 shrink-0" />
            </div>

            <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4 lg:space-y-5" noValidate>
              <div>
                <label
                  htmlFor="login-identifier"
                  className="block text-xs lg:text-[13px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
                >
                  Usuario o correo electrónico
                  <RequiredMark />
                </label>
                <input
                  id="login-identifier"
                  required
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="ej. carlos.admin"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3.5 py-2.5 lg:py-3 text-sm lg:text-[15px] focus:border-violet-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs lg:text-[13px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
                >
                  Contraseña
                  <RequiredMark />
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    required
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Contraseña (demo: stocky)"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3.5 py-2.5 lg:py-3 pr-10 text-sm lg:text-[15px] focus:border-violet-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-neutral-500 cursor-pointer"
                    aria-label="Mostrar contraseña"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] lg:text-xs text-neutral-500 dark:text-neutral-400">
                  Clave de demostración cuentas base: <span className="font-mono font-bold">stocky</span>
                </p>
              </div>

              {formError && (
                <div className="rounded-lg border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-700 active:bg-violet-800 disabled:opacity-50 px-5 py-3 lg:py-3.5 text-sm lg:text-[15px] font-semibold text-white cursor-pointer transition-colors"
              >
                <span>{submitting ? 'Verificando...' : 'Ingresar a Stocky'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2">
              <span className="text-xs lg:text-[13px] text-neutral-500 dark:text-neutral-400">
                ¿Nuevo trabajador?
              </span>
              <button
                type="button"
                onClick={() => setShowRegisterModal(true)}
                className="text-xs lg:text-[13px] font-bold text-violet-600 dark:text-violet-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Registrar Trabajador</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Slim Grounded Bottom Bar */}
      <footer className="w-full border-t border-neutral-200/80 dark:border-neutral-800/80 bg-white/80 dark:bg-neutral-900/70 transition-colors duration-300 ease-in-out">
        <div className="w-full max-w-none px-3 sm:px-5 lg:px-7 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] lg:text-xs text-neutral-500 dark:text-neutral-400">
          <span>Stocky Software · Terminal POS, Kárdex y Picking LED Arduino</span>
          <span className="hidden sm:inline">
            Atajos rápidos en caja: F2 Buscar · F4 Cobrar · Esc Limpiar
          </span>
        </div>
      </footer>

      {/* Worker Registration Modal with Live Password Policies */}
      {showRegisterModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <div>
                <h3 className="font-display text-lg font-bold">Registro de Trabajador</h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Los campos con <span className="text-red-600 font-bold">*</span> son obligatorios.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={validateAndRegister} className="mt-4 space-y-3.5" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nombre completo <RequiredMark />
                  </label>
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Ej. Camila Andrea Díaz"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  />
                  {regErrors.name && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{regErrors.name}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Documento / Cédula <RequiredMark />
                  </label>
                  <input
                    type="text"
                    value={regDoc}
                    onChange={(e) => setRegDoc(e.target.value)}
                    placeholder="Ej. 1037654210"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono focus:border-violet-600 focus:outline-none"
                  />
                  {regErrors.documentId && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {regErrors.documentId}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Correo electrónico <RequiredMark />
                  </label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="camila@elprogreso.co"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  />
                  {regErrors.email && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{regErrors.email}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Teléfono</label>
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="315 440 2219"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Usuario de acceso <RequiredMark />
                  </label>
                  <input
                    type="text"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="camila.pos"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono focus:border-violet-600 focus:outline-none"
                  />
                  {regErrors.username && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {regErrors.username}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Rol asignado <RequiredMark />
                  </label>
                  <select
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as UserRole)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  >
                    <option value="seller">Trabajador / Vendedor</option>
                    <option value="warehouse">Bodeguero</option>
                    <option value="owner">Propietario / Administrador</option>
                    <option value="supplier">Proveedor</option>
                  </select>
                </div>
              </div>

              <PasswordPolicyField
                id="reg-password-input"
                label="Contraseña segura"
                value={regPassword}
                onChange={setRegPassword}
                error={regErrors.password}
              />

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-violet-600 hover:bg-violet-700 px-4 py-2 text-xs font-semibold text-white"
                >
                  Registrar y habilitar acceso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* About Stocky Modal */}
      {showAboutModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowAboutModal(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-white dark:bg-neutral-900 p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <div className="flex items-center gap-3 min-w-0">
                <BrandLogo compact />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
                      Sobre Stocky Software
                    </h3>
                    <span className="inline-flex items-center rounded-full border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/60 px-2.5 py-0.5 font-mono text-[11px] font-bold text-violet-700 dark:text-violet-300">
                      Edición Estable
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Plataforma integral POS, Kárdex y localización física LED
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAboutModal(false)}
                aria-label="Cerrar información sobre Stocky"
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer transition-colors shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              Stocky optimiza la operación diaria de minimercados, tiendas de barrio, droguerías,
              papelerías y ferreterías unificando la venta en mostrador, la trazabilidad de
              inventarios y el alistamiento visual en estantería mediante hardware Arduino.
            </p>

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                Módulos Principales
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  {
                    title: 'Terminal POS',
                    desc: 'Escáner de códigos, descuentos, devoluciones e impresión térmica 58/80 mm.',
                    Icon: IllusPos,
                  },
                  {
                    title: 'Inventario y Kárdex',
                    desc: 'Catálogo, semáforo de existencias mínimas y control de entradas/salidas.',
                    Icon: IllusInventory,
                  },
                  {
                    title: 'Picking LED Arduino',
                    desc: 'Enlace UART o Red LAN para iluminar pasillo, estante y nivel exacto.',
                    Icon: IllusArduino,
                  },
                  {
                    title: 'Alertas y Proveedores',
                    desc: 'Reposición prioritaria, órdenes de compra y portal de respuesta.',
                    Icon: IllusAlerts,
                  },
                  {
                    title: 'Reportes PDF y Excel',
                    desc: 'Analítica comercial, comprobantes fiscales y exportación consolidada.',
                    Icon: IllusReports,
                  },
                  {
                    title: 'Seguridad RBAC y SQL',
                    desc: 'Roles por perfil, cifrado SHA-256, auditoría e historial de respaldos.',
                    Icon: IllusSecurity,
                  },
                ].map(({ title, desc, Icon }) => (
                  <div
                    key={title}
                    className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/60 p-2.5 flex items-start gap-2.5"
                  >
                    <div className="h-8 w-8 rounded-lg bg-white dark:bg-neutral-900 border border-violet-200/70 dark:border-violet-900/60 flex items-center justify-center shrink-0">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-neutral-950 dark:text-white">{title}</p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                        {desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-violet-200 dark:border-violet-800/70 bg-violet-50/70 dark:bg-violet-950/30 p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center gap-2 font-bold text-violet-800 dark:text-violet-200">
                <Users className="h-4 w-4 shrink-0" />
                <span>Versión y Equipo</span>
              </div>
              <p className="text-neutral-700 dark:text-neutral-300">
                <strong>Versión:</strong> Stocky Software · Edición Comercial (Compilación 2026)
              </p>
              <p className="text-neutral-700 dark:text-neutral-300">
                <strong>Equipo:</strong> Desarrollado por el equipo de Ingeniería y Diseño de Stocky
                Software para la transformación operativa del comercio minorista.
              </p>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowAboutModal(false)}
                className="rounded-lg bg-violet-600 hover:bg-violet-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
