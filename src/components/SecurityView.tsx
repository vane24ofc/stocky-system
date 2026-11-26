import React, { useMemo, useState } from 'react';
import {
  Database,
  Download,
  KeyRound,
  Lock,
  Power,
  Search,
  Timer,
  UserPlus,
  X,
} from 'lucide-react';
import { useStocky } from '../context/StockyContext';
import { AuditLog, User, UserRole } from '../types';
import { formatDateTime, generateMySQLBackupScript } from '../utils/exportUtils';
import { DetailDrawer } from './DetailDrawer';
import { IllusSecurity } from './IllustratedIcons';
import { Pagination } from './Pagination';
import { evaluatePasswordPolicy, PasswordPolicyField } from './PasswordPolicyField';
import {
  StatusPill,
  TABLE_BODY_ROW_CLASS,
  TABLE_CONTAINER_CLASS,
  TABLE_HEAD_ROW_CLASS,
} from './TableBadges';

const PAGE_SIZE = 7;

const ROLE_LABELS: Record<UserRole, string> = {
  owner: 'Propietario / Admin',
  seller: 'Vendedor POS',
  warehouse: 'Bodeguero',
  supplier: 'Proveedor',
};

const Req = () => <span className="text-red-600 dark:text-red-400 font-bold ml-0.5">*</span>;

export const SecurityView: React.FC = () => {
  const {
    store,
    registerWorker,
    updateUserRole,
    toggleUserActive,
    resetUserPassword,
    updateAccessibility,
    triggerMySQLBackup,
  } = useStocky();

  const [tab, setTab] = useState<'users' | 'audit' | 'policies'>('users');
  const [userSearch, setUserSearch] = useState('');
  const [userPage, setUserPage] = useState(1);

  const [auditSearch, setAuditSearch] = useState('');
  const [auditPage, setAuditPage] = useState(1);

  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [newPass, setNewPass] = useState('');
  const [resetError, setResetError] = useState('');
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [detailLog, setDetailLog] = useState<AuditLog | null>(null);

  // New Worker form
  const [wName, setWName] = useState('');
  const [wDoc, setWDoc] = useState('');
  const [wEmail, setWEmail] = useState('');
  const [wPhone, setWPhone] = useState('');
  const [wUser, setWUser] = useState('');
  const [wRole, setWRole] = useState<UserRole>('seller');
  const [wPass, setWPass] = useState('');
  const [wErrors, setWErrors] = useState<Record<string, string>>({});

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return store.users.filter(
      (u) =>
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
    );
  }, [store.users, userSearch]);

  const pagedUsers = filteredUsers.slice((userPage - 1) * PAGE_SIZE, userPage * PAGE_SIZE);

  const filteredLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return store.auditLogs.filter(
      (l) =>
        !q ||
        l.userName.toLowerCase().includes(q) ||
        l.module.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.detail.toLowerCase().includes(q)
    );
  }, [store.auditLogs, auditSearch]);

  const pagedLogs = filteredLogs.slice((auditPage - 1) * PAGE_SIZE, auditPage * PAGE_SIZE);

  const sqlPreview = useMemo(() => {
    if (tab !== 'policies') return '';
    return generateMySQLBackupScript(store).split('\n').slice(0, 22).join('\n');
  }, [tab, store]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (wName.trim().length < 3) errs.name = 'Nombre obligatorio.';
    if (wDoc.trim().length < 5) errs.doc = 'Documento obligatorio.';
    if (!wEmail.includes('@')) errs.email = 'Correo obligatorio.';
    if (wUser.trim().length < 4) errs.user = 'Usuario obligatorio.';
    if (!evaluatePasswordPolicy(wPass).isValid) {
      errs.pass = 'La contraseña debe cumplir las 5 políticas de seguridad.';
    }
    setWErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const res = await registerWorker({
      name: wName,
      documentId: wDoc,
      email: wEmail,
      phone: wPhone,
      username: wUser,
      role: wRole,
      password: wPass,
    });
    if (res) {
      setShowAddUserModal(false);
      setWName('');
      setWDoc('');
      setWEmail('');
      setWPhone('');
      setWUser('');
      setWPass('');
      setWErrors({});
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-violet-50 dark:bg-violet-950/40 flex items-center justify-center shrink-0">
            <IllusSecurity className="h-7 w-7" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">
              Usuarios, Seguridad, Auditoría y Respaldo
            </h2>
            <p className="text-xs text-neutral-500">
              RBAC, cifrado SHA-256, bloqueo por inactividad y respaldo MySQL.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setWErrors({});
            setShowAddUserModal(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 px-3.5 py-2 text-xs font-semibold text-white w-fit"
        >
          <UserPlus className="h-4 w-4" />
          <span>Registrar Trabajador</span>
        </button>
      </div>

      {/* Compact Navigation Tabs */}
      <div className="inline-flex rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-1 flex-wrap">
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
            tab === 'users' ? 'bg-violet-600 text-white' : 'text-neutral-600 dark:text-neutral-300'
          }`}
        >
          Cuentas y Roles ({store.users.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('audit')}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
            tab === 'audit' ? 'bg-violet-600 text-white' : 'text-neutral-600 dark:text-neutral-300'
          }`}
        >
          Logs de Auditoría ({store.auditLogs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('policies')}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
            tab === 'policies'
              ? 'bg-violet-600 text-white'
              : 'text-neutral-600 dark:text-neutral-300'
          }`}
        >
          Inactividad y Respaldo MySQL
        </button>
      </div>

      {/* TAB 1: USERS (10 rows/page) */}
      {tab === 'users' && (
        <div className="space-y-3.5">
          <div className="relative max-w-md">
            <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => {
                setUserSearch(e.target.value);
                setUserPage(1);
              }}
              placeholder="Buscar trabajador por nombre, usuario o correo..."
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 pl-9 pr-3 py-2 text-sm"
            />
          </div>

          <div className={`hidden lg:block ${TABLE_CONTAINER_CLASS}`}>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className={TABLE_HEAD_ROW_CLASS}>
                  <th className="py-2.5 px-3">Nombre / Documento</th>
                  <th className="py-2.5 px-3">Usuario / Correo</th>
                  <th className="py-2.5 px-3">Rol RBAC</th>
                  <th className="py-2.5 px-3">Hash SHA-256</th>
                  <th className="py-2.5 px-3">Estado</th>
                  <th className="py-2.5 px-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/80 dark:divide-neutral-800">
                {pagedUsers.map((u) => (
                  <tr
                    key={u.id}
                    onClick={() => setDetailUser(u)}
                    className={`${TABLE_BODY_ROW_CLASS} cursor-pointer ${!u.active ? 'opacity-60' : ''}`}
                  >
                    <td className="py-2.5 px-3">
                      <p className="font-semibold text-neutral-950 dark:text-white">{u.name}</p>
                      <p className="font-mono text-[10px] text-neutral-500">ID {u.documentId}</p>
                    </td>
                    <td className="py-2.5 px-3">
                      <p className="font-mono font-bold text-violet-700 dark:text-violet-300">
                        {u.username}
                      </p>
                      <p className="text-[10px] text-neutral-500">{u.email}</p>
                    </td>
                    <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={u.role}
                        onChange={(e) => updateUserRole(u.id, e.target.value as UserRole)}
                        className="rounded-lg border border-violet-200 dark:border-violet-800 bg-violet-50/60 dark:bg-violet-950/40 px-2 py-1 text-xs font-semibold text-violet-900 dark:text-violet-200"
                      >
                        {Object.entries(ROLE_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[10px] text-neutral-500">
                      {u.passwordHash.slice(0, 18)}...
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <StatusPill active={u.active} />
                    </td>
                    <td
                      className="py-2.5 px-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(u);
                            setNewPass('');
                            setResetError('');
                          }}
                          className="rounded-lg border border-neutral-200 dark:border-neutral-700 px-2.5 py-1 font-semibold hover:border-violet-500 inline-flex items-center gap-1"
                        >
                          <KeyRound className="h-3.5 w-3.5 text-violet-600" />
                          <span>Clave</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleUserActive(u.id)}
                          className="rounded-lg border border-neutral-200 dark:border-neutral-700 p-1.5 hover:border-amber-500"
                          title={u.active ? 'Desactivar' : 'Activar'}
                        >
                          <Power className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tablet & Mobile User Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:hidden">
            {pagedUsers.map((u) => (
              <div
                key={u.id}
                onClick={() => setDetailUser(u)}
                className={`rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-violet-400 p-3.5 space-y-2.5 cursor-pointer transition-colors ${
                  !u.active ? 'opacity-65' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-violet-700 dark:text-violet-300 truncate">
                    @{u.username}
                  </span>
                  <StatusPill active={u.active} />
                </div>
                <p className="font-semibold text-sm text-neutral-950 dark:text-white truncate">
                  {u.name}
                </p>
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-neutral-100 dark:border-neutral-800">
                  <span className="inline-flex items-center rounded-full border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/60 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:text-violet-300">
                    {ROLE_LABELS[u.role]}
                  </span>
                  <span className="text-[11px] font-semibold text-violet-600 dark:text-violet-400">
                    Gestionar →
                  </span>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={userPage}
            pageSize={PAGE_SIZE}
            totalItems={filteredUsers.length}
            onPageChange={setUserPage}
          />
        </div>
      )}

      {/* TAB 2: AUDIT LOGS (10 rows/page) */}
      {tab === 'audit' && (
        <div className="space-y-3.5">
          <div className="relative max-w-md">
            <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={auditSearch}
              onChange={(e) => {
                setAuditSearch(e.target.value);
                setAuditPage(1);
              }}
              placeholder="Filtrar logs por usuario, módulo o acción..."
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 pl-9 pr-3 py-2 text-sm"
            />
          </div>

          <div className={`hidden lg:block ${TABLE_CONTAINER_CLASS}`}>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className={TABLE_HEAD_ROW_CLASS}>
                  <th className="py-2.5 px-3">Fecha / Hora</th>
                  <th className="py-2.5 px-3">Acción</th>
                  <th className="py-2.5 px-3">Módulo</th>
                  <th className="py-2.5 px-3">Responsable</th>
                  <th className="py-2.5 px-3">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/80 dark:divide-neutral-800">
                {pagedLogs.map((log) => (
                  <tr
                    key={log.id}
                    onClick={() => setDetailLog(log)}
                    className={`${TABLE_BODY_ROW_CLASS} cursor-pointer`}
                  >
                    <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                      {formatDateTime(log.timestamp)}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                          log.severity === 'critical'
                            ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300'
                            : log.severity === 'warning'
                            ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-violet-700 dark:text-violet-300">
                      {log.module}
                    </td>
                    <td className="py-2.5 px-3">{log.userName}</td>
                    <td className="py-2.5 px-3 text-neutral-600 dark:text-neutral-400 truncate max-w-xs">
                      {log.detail}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tablet & Mobile Audit Log Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:hidden">
            {pagedLogs.map((log) => (
              <div
                key={log.id}
                onClick={() => setDetailLog(log)}
                className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-violet-400 p-3.5 space-y-2.5 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${
                      log.severity === 'critical'
                        ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300'
                        : log.severity === 'warning'
                        ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    }`}
                  >
                    {log.action}
                  </span>
                  <span className="text-xs font-semibold text-violet-700 dark:text-violet-300 truncate">
                    {log.module}
                  </span>
                </div>
                <p className="text-xs font-medium text-neutral-800 dark:text-neutral-200 line-clamp-2">
                  {log.detail}
                </p>
                <div className="flex items-center justify-between text-[11px] text-neutral-500 pt-1 border-t border-neutral-100 dark:border-neutral-800">
                  <span className="truncate pr-2">{log.userName}</span>
                  <span className="font-mono tabular-nums shrink-0">
                    {formatDateTime(log.timestamp)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={auditPage}
            pageSize={PAGE_SIZE}
            totalItems={filteredLogs.length}
            onPageChange={setAuditPage}
          />
        </div>
      )}

      {/* TAB 3: INACTIVITY & MYSQL BACKUP */}
      {tab === 'policies' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 lg:p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Timer className="h-4 w-4 text-violet-600" />
                  <h3 className="font-display font-bold text-sm">Cierre por Inactividad</h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateAccessibility({
                      inactivityEnabled: !store.accessibility.inactivityEnabled,
                    })
                  }
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                    store.accessibility.inactivityEnabled
                      ? 'bg-emerald-600 text-white'
                      : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-600'
                  }`}
                >
                  {store.accessibility.inactivityEnabled ? 'Activo' : 'Inactivo'}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: '15 min (Estándar)', val: 15 },
                  { label: '5 min', val: 5 },
                  { label: '25 seg (Prueba)', val: 0.42 },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => updateAccessibility({ inactivityMinutes: opt.val })}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                      Math.abs(store.accessibility.inactivityMinutes - opt.val) < 0.05
                        ? 'border-violet-600 bg-violet-50 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300'
                        : 'border-neutral-200 dark:border-neutral-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 lg:p-5 space-y-2.5">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-violet-600" />
                <h3 className="font-display font-bold text-sm">Política de Contraseñas</h3>
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Toda cuenta nueva o actualización de clave exige mínimo 8 caracteres, mayúscula, minúscula, número y carácter especial, almacenados con hash SHA-256.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 lg:p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-violet-600" />
                <h3 className="font-display font-bold text-sm">Respaldo MySQL (.sql)</h3>
              </div>
              <button
                type="button"
                onClick={triggerMySQLBackup}
                className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Descargar .SQL</span>
              </button>
            </div>
            <pre className="rounded-xl bg-neutral-950 text-neutral-200 p-4 text-[11px] font-mono overflow-x-auto max-h-64">
              {sqlPreview}
            </pre>
          </div>
        </div>
      )}

      {/* Modal: Reset Password with Live Policy Validation */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="font-display font-bold text-base">
                Cambiar Clave · {resetTarget.username}
              </h3>
              <button type="button" onClick={() => setResetTarget(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!evaluatePasswordPolicy(newPass).isValid) {
                  setResetError('La contraseña debe cumplir las 5 reglas de seguridad.');
                  return;
                }
                await resetUserPassword(resetTarget.id, newPass);
                setResetTarget(null);
              }}
              className="space-y-3.5"
              noValidate
            >
              <PasswordPolicyField
                label="Nueva contraseña segura"
                value={newPass}
                onChange={setNewPass}
                error={resetError}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-violet-600 hover:bg-violet-700 px-4 py-2 text-xs font-semibold text-white"
                >
                  Cifrar y Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Register Worker with Live Policy Validation */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <div>
                <h3 className="font-display font-bold text-lg">Registrar Nuevo Trabajador</h3>
                <p className="text-xs text-neutral-500">
                  Los campos con <span className="text-red-600 font-bold">*</span> son obligatorios.
                </p>
              </div>
              <button type="button" onClick={() => setShowAddUserModal(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="space-y-3" noValidate>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Nombre completo <Req />
                </label>
                <input
                  type="text"
                  value={wName}
                  onChange={(e) => setWName(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                />
                {wErrors.name && <p className="text-xs text-red-600 mt-1">{wErrors.name}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Cédula / ID <Req />
                  </label>
                  <input
                    type="text"
                    value={wDoc}
                    onChange={(e) => setWDoc(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  />
                  {wErrors.doc && <p className="text-xs text-red-600 mt-1">{wErrors.doc}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Teléfono</label>
                  <input
                    type="tel"
                    value={wPhone}
                    onChange={(e) => setWPhone(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Correo electrónico <Req />
                </label>
                <input
                  type="email"
                  value={wEmail}
                  onChange={(e) => setWEmail(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                />
                {wErrors.email && <p className="text-xs text-red-600 mt-1">{wErrors.email}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Usuario <Req />
                  </label>
                  <input
                    type="text"
                    value={wUser}
                    onChange={(e) => setWUser(e.target.value)}
                    placeholder="ej. juan.pos"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  />
                  {wErrors.user && <p className="text-xs text-red-600 mt-1">{wErrors.user}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Rol <Req />
                  </label>
                  <select
                    value={wRole}
                    onChange={(e) => setWRole(e.target.value as UserRole)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                  >
                    <option value="seller">Vendedor POS</option>
                    <option value="warehouse">Bodeguero</option>
                    <option value="owner">Propietario</option>
                    <option value="supplier">Proveedor</option>
                  </select>
                </div>
              </div>
              <PasswordPolicyField
                label="Contraseña inicial"
                value={wPass}
                onChange={setWPass}
                error={wErrors.pass}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-violet-600 hover:bg-violet-700 px-4 py-2 text-xs font-semibold text-white"
                >
                  Guardar Trabajador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* User Detail Drawer */}
      <DetailDrawer
        open={!!detailUser}
        onClose={() => setDetailUser(null)}
        title={detailUser?.name ?? ''}
        subtitle={detailUser ? `@${detailUser.username} · ID ${detailUser.documentId}` : ''}
        icon={<IllusSecurity className="h-6 w-6" />}
        footer={
          detailUser && (
            <>
              <button
                type="button"
                onClick={() => {
                  toggleUserActive(detailUser.id);
                  setDetailUser((prev) => (prev ? { ...prev, active: !prev.active } : null));
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-1.5 text-xs font-semibold hover:border-amber-500"
              >
                <Power className="h-3.5 w-3.5" />
                <span>{detailUser.active ? 'Desactivar' : 'Activar'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailUser;
                  setDetailUser(null);
                  setResetTarget(target);
                  setNewPass('');
                  setResetError('');
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-violet-600 text-white px-3.5 py-1.5 text-xs font-semibold"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Cambiar Clave</span>
              </button>
            </>
          )
        }
      >
        {detailUser && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
              <span className="text-xs font-semibold">Estado Cuenta</span>
              <StatusPill active={detailUser.active} />
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3.5 space-y-2 text-xs">
              <label className="block font-semibold text-neutral-600 dark:text-neutral-400">
                Rol RBAC asignado
              </label>
              <select
                value={detailUser.role}
                onChange={(e) => {
                  const nextRole = e.target.value as UserRole;
                  updateUserRole(detailUser.id, nextRole);
                  setDetailUser((prev) => (prev ? { ...prev, role: nextRole } : null));
                }}
                className="w-full rounded-lg border border-violet-200 dark:border-violet-800 bg-violet-50/60 dark:bg-violet-950/40 px-3 py-2 text-xs font-semibold text-violet-900 dark:text-violet-200"
              >
                {Object.entries(ROLE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3.5 text-xs space-y-1.5">
              <p>
                <strong>Correo:</strong> {detailUser.email}
              </p>
              <p>
                <strong>Teléfono:</strong> {detailUser.phone || 'No registrado'}
              </p>
              <p className="break-all">
                <strong>Hash SHA-256:</strong>{' '}
                <span className="font-mono text-[11px] text-neutral-500">
                  {detailUser.passwordHash}
                </span>
              </p>
            </div>
          </div>
        )}
      </DetailDrawer>

      {/* Audit Log Detail Drawer */}
      <DetailDrawer
        open={!!detailLog}
        onClose={() => setDetailLog(null)}
        title={detailLog?.action ?? ''}
        subtitle={
          detailLog ? `${detailLog.module} · ${formatDateTime(detailLog.timestamp)}` : ''
        }
        icon={<IllusSecurity className="h-6 w-6" />}
        footer={
          <button
            type="button"
            onClick={() => setDetailLog(null)}
            className="rounded-lg bg-violet-600 text-white px-4 py-1.5 text-xs font-semibold"
          >
            Cerrar
          </button>
        }
      >
        {detailLog && (
          <div className="space-y-4">
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3.5 text-xs space-y-1.5">
              <p>
                <strong>Responsable:</strong> {detailLog.userName} ({ROLE_LABELS[detailLog.userRole]})
              </p>
              <p>
                <strong>Módulo:</strong> {detailLog.module}
              </p>
              <p>
                <strong>Severidad:</strong>{' '}
                <span className="uppercase font-mono font-bold">{detailLog.severity}</span>
              </p>
            </div>
            <div className="rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-950/30 p-3.5 text-xs space-y-1">
              <p className="font-bold text-violet-700 dark:text-violet-300">Detalle del evento</p>
              <p className="text-neutral-700 dark:text-neutral-200 leading-relaxed">
                {detailLog.detail}
              </p>
            </div>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
};
