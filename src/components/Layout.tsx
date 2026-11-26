import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  LogOut,
  Menu,
  Moon,
  ShoppingCart,
  SlidersHorizontal,
  Sun,
  Timer,
  Type,
  X,
  ZapOff,
} from 'lucide-react';
import { canAccessRoute, useStocky } from '../context/StockyContext';
import { AppRoute, UserRole } from '../types';
import { BrandLogo } from './BrandLogo';
import {
  IllusAlerts,
  IllusArduino,
  IllusClients,
  IllusDashboard,
  IllusInventory,
  IllusOrders,
  IllusPos,
  IllusReports,
  IllusSecurity,
} from './IllustratedIcons';

interface NavItem {
  id: AppRoute;
  label: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Panel Principal', icon: IllusDashboard },
  { id: 'pos', label: 'Terminal POS', icon: IllusPos },
  { id: 'inventory', label: 'Inventario y Kárdex', icon: IllusInventory },
  { id: 'alerts', label: 'Alertas Stock', icon: IllusAlerts },
  { id: 'arduino', label: 'Picking Arduino', icon: IllusArduino },
  { id: 'orders', label: 'Pedidos y Proveedores', icon: IllusOrders },
  { id: 'clients', label: 'Clientes', icon: IllusClients },
  { id: 'reports', label: 'Reportes PDF/Excel', icon: IllusReports },
  { id: 'security', label: 'Usuarios y Seguridad', icon: IllusSecurity },
];

const ROLE_TEXT: Record<UserRole, string> = {
  owner: 'Propietario',
  seller: 'Vendedor POS',
  warehouse: 'Bodeguero',
  supplier: 'Proveedor',
};

const SidebarTooltip: React.FC<{ label: string; count?: number }> = ({ label, count }) => (
  <span
    role="tooltip"
    className="pointer-events-none invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100 absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 w-max whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 dark:bg-violet-950 text-white border border-violet-400/35 dark:border-violet-400/45 px-3 py-1.5 text-xs font-semibold shadow-lg shadow-neutral-950/20 dark:shadow-black/50 transition-opacity duration-150"
  >
    <span
      aria-hidden="true"
      className="absolute -left-1 top-1/2 -translate-y-1/2 h-2 w-2 rotate-45 bg-neutral-900 dark:bg-violet-950 border-l border-b border-violet-400/35 dark:border-violet-400/45"
    />
    <span className="relative z-10">{label}</span>
    {typeof count === 'number' && count > 0 && (
      <span className="relative z-10 rounded bg-red-500/90 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-white tabular-nums">
        {count}
      </span>
    )}
  </span>
);

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    store,
    currentUser,
    currentRoute,
    setCurrentRoute,
    logout,
    updateAccessibility,
    inactivityWarningSeconds,
    dismissInactivityWarning,
  } = useStocky();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [showAccessibilityMenu, setShowAccessibilityMenu] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowAccessibilityMenu(false);
        setMobileDrawerOpen(false);
      }
      if (e.key === 'F4' && currentUser && canAccessRoute(currentUser.role, store.businessMode, 'pos')) {
        if (currentRoute !== 'pos') {
          e.preventDefault();
          setCurrentRoute('pos');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentUser, store.businessMode, currentRoute, setCurrentRoute]);

  if (!currentUser) return null;

  const accessibleItems = NAV_ITEMS.filter((item) =>
    canAccessRoute(currentUser.role, store.businessMode, item.id)
  );

  const alertCount = store.products.filter((p) => p.active && p.stock <= p.minStock).length;
  const activeRouteMeta = NAV_ITEMS.find((n) => n.id === currentRoute) ?? NAV_ITEMS[0];

  const userInitials = currentUser.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const renderNavLinks = (isMobile = false) => {
    const isCollapsedDesktop = sidebarCollapsed && !isMobile;
    return (
      <nav
        className={`flex-1 min-h-0 px-2 ${
          isCollapsedDesktop
            ? 'py-1.5 flex flex-col items-center gap-1 overflow-visible'
            : isMobile
            ? 'py-1.5 space-y-0.5 overflow-y-auto'
            : 'py-1 space-y-0.5 overflow-visible'
        }`}
        aria-label="Menú principal"
      >
        {accessibleItems.map((item) => {
          const Icon = item.icon;
          const active = currentRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setCurrentRoute(item.id);
                if (isMobile) setMobileDrawerOpen(false);
              }}
              aria-label={item.label}
              className={`group relative flex items-center rounded-xl text-xs font-semibold cursor-pointer transition-colors duration-200 whitespace-nowrap shrink-0 ${
                isCollapsedDesktop
                  ? 'w-full h-10 justify-center p-0'
                  : 'w-full justify-between gap-2.5 px-2.5 py-[4px]'
              } ${
                active
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'text-neutral-700 dark:text-neutral-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 hover:text-violet-700 dark:hover:text-violet-300 active:bg-violet-100 dark:active:bg-violet-900/50'
              }`}
            >
              <div
                className={`flex items-center min-w-0 ${
                  isCollapsedDesktop ? 'justify-center' : 'gap-2.5'
                }`}
              >
                <div
                  className={`relative rounded-lg flex items-center justify-center shrink-0 transition-colors duration-200 ${
                    isCollapsedDesktop ? 'h-8 w-8' : 'h-7 w-7'
                  } ${
                    active
                      ? 'bg-white/95'
                      : 'bg-neutral-100 dark:bg-neutral-800'
                  }`}
                >
                  <Icon className={isCollapsedDesktop ? 'h-[22px] w-[22px]' : 'h-[19px] w-[19px]'} />
                  {isCollapsedDesktop && item.id === 'alerts' && alertCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white dark:ring-neutral-900" />
                  )}
                </div>
                {!isCollapsedDesktop && <span className="truncate">{item.label}</span>}
              </div>

              {!isCollapsedDesktop && item.id === 'alerts' && alertCount > 0 && (
                <span
                  className={`text-[11px] font-mono tabular-nums font-bold px-1.5 py-0.5 rounded ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300'
                  }`}
                >
                  {alertCount}
                </span>
              )}

              {isCollapsedDesktop && (
                <SidebarTooltip
                  label={item.label}
                  count={item.id === 'alerts' ? alertCount : undefined}
                />
              )}
            </button>
          );
        })}
      </nav>
    );
  };

  return (
    <div className="min-h-screen flex bg-neutral-50 dark:bg-neutral-950 text-neutral-950 dark:text-neutral-50 transition-colors duration-300 ease-in-out">
      {/* Desktop Persistent Sticky Full-Height Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 sticky top-0 z-40 h-screen overflow-visible border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 transition-[width,background-color,border-color] duration-300 ease-in-out ${
          sidebarCollapsed ? 'w-[80px]' : 'w-64'
        }`}
      >
        <div
          className={`shrink-0 border-b border-neutral-200 dark:border-neutral-800 flex overflow-visible transition-colors duration-300 ease-in-out ${
            sidebarCollapsed
              ? 'flex-col items-center justify-center gap-1.5 py-2.5 px-2'
              : 'h-16 flex-row items-center justify-between px-3 gap-2'
          }`}
        >
          <BrandLogo compact={sidebarCollapsed} />
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className={`group relative inline-flex items-center justify-center shrink-0 rounded-lg border cursor-pointer transition-colors duration-150 ${
              sidebarCollapsed
                ? 'h-7 w-full border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-300 hover:bg-violet-50 dark:hover:bg-violet-950/50 hover:border-violet-400 hover:text-violet-600 dark:hover:text-violet-300 active:bg-violet-100'
                : 'h-7 w-7 border-transparent text-neutral-500 hover:bg-violet-50 dark:hover:bg-violet-950/40 hover:border-violet-200 dark:hover:border-violet-800 hover:text-violet-600 active:bg-violet-100 dark:active:bg-violet-900/50'
            }`}
            aria-label={sidebarCollapsed ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
            {sidebarCollapsed && <SidebarTooltip label="Expandir menú" />}
          </button>
        </div>

        {renderNavLinks(false)}

        <div
          className={`shrink-0 mt-auto border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-visible transition-colors duration-300 ease-in-out ${
            sidebarCollapsed ? 'px-2 py-2.5 flex flex-col items-center gap-2' : 'p-2.5 space-y-2'
          }`}
        >
          <div
            tabIndex={sidebarCollapsed ? 0 : undefined}
            aria-label={
              sidebarCollapsed
                ? `${currentUser.name} · ${ROLE_TEXT[currentUser.role]}`
                : undefined
            }
            className={`group relative flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
              sidebarCollapsed ? 'w-full justify-center py-0.5' : 'px-1'
            }`}
          >
            <div className="h-8 w-8 rounded-lg bg-violet-100 dark:bg-violet-950/80 border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 font-display text-xs font-bold flex items-center justify-center shrink-0 transition-colors duration-300 ease-in-out">
              {userInitials || 'ST'}
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                  {currentUser.name}
                </p>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                  {ROLE_TEXT[currentUser.role]} · {store.businessMode === 'small' ? 'Unificado' : 'Multirol'}
                </p>
              </div>
            )}
            {sidebarCollapsed && (
              <SidebarTooltip label={`${currentUser.name} · ${ROLE_TEXT[currentUser.role]}`} />
            )}
          </div>
          <button
            type="button"
            onClick={() => logout()}
            aria-label="Cerrar Sesión"
            className={`group relative flex items-center justify-center rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950/60 text-xs font-semibold text-neutral-700 dark:text-neutral-200 cursor-pointer transition-all duration-200 hover:bg-violet-600 hover:border-violet-600 hover:text-white dark:hover:bg-violet-600 dark:hover:border-violet-500 dark:hover:text-white active:bg-violet-800 active:border-violet-800 active:scale-[0.98] whitespace-nowrap ${
              sidebarCollapsed ? 'w-full h-9 p-0' : 'w-full gap-2 px-3 py-1.5'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400 group-hover:text-white transition-colors duration-200" />
            {!sidebarCollapsed && <span>Cerrar Sesión</span>}
            {sidebarCollapsed && <SidebarTooltip label="Cerrar Sesión" />}
          </button>
        </div>
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileDrawerOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800 flex flex-col h-full overflow-hidden transition-colors duration-300 ease-in-out">
            <div className="h-14 shrink-0 px-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="rounded-lg p-1.5 text-neutral-500 cursor-pointer transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
                aria-label="Cerrar menú"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(true)}
            <div className="shrink-0 mt-auto p-4 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-2.5 transition-colors duration-300 ease-in-out">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-violet-100 dark:bg-violet-950/80 border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 font-display text-xs font-bold flex items-center justify-center shrink-0">
                  {userInitials || 'ST'}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{currentUser.name}</p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    {ROLE_TEXT[currentUser.role]} · {store.businessName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => logout()}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-violet-600 bg-violet-600 hover:bg-violet-700 hover:border-violet-700 active:bg-violet-800 active:scale-[0.98] text-white px-3 py-2 text-xs font-semibold cursor-pointer transition-all duration-200"
              >
                <LogOut className="h-4 w-4" />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-30 h-14 border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 transition-colors duration-300 ease-in-out">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="md:hidden rounded-lg border border-neutral-200 dark:border-neutral-800 p-1.5 text-neutral-700 dark:text-neutral-200 shrink-0"
              aria-label="Abrir navegación"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline font-medium text-neutral-500 dark:text-neutral-400 truncate">
                {store.businessName}
              </span>
              <span className="hidden sm:inline text-neutral-400">/</span>
              <h1 className="font-display font-bold text-neutral-950 dark:text-white truncate">
                {activeRouteMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowAccessibilityMenu((v) => !v)}
                aria-label="Opciones de accesibilidad"
                className={`inline-flex items-center gap-1.5 rounded-lg border p-1.5 sm:px-3 sm:py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  store.accessibility.highContrast || store.accessibility.reduceMotion
                    ? 'border-violet-600 bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300'
                    : 'border-neutral-200 dark:border-neutral-800 hover:border-violet-500'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                <span className="hidden sm:inline">Accesibilidad</span>
              </button>

              {showAccessibilityMenu && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-xl z-50 space-y-2.5">
                  <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
                    <span className="text-xs font-bold">Confort Visual y Rendimiento</span>
                    <button
                      type="button"
                      onClick={() => setShowAccessibilityMenu(false)}
                      className="rounded p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                      aria-label="Cerrar menú de accesibilidad"
                    >
                      <X className="h-4 w-4 text-neutral-400" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updateAccessibility({
                        theme: store.accessibility.theme === 'dark' ? 'light' : 'dark',
                      })
                    }
                    className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                      store.accessibility.theme === 'dark'
                        ? 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/40'
                        : 'border-neutral-200 dark:border-neutral-800 hover:border-violet-400'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {store.accessibility.theme === 'dark' ? (
                        <Sun className="h-4 w-4 text-violet-400" />
                      ) : (
                        <Moon className="h-4 w-4 text-violet-600" />
                      )}
                      <span>Tema</span>
                    </span>
                    <span className="font-bold">
                      {store.accessibility.theme === 'dark' ? 'Oscuro' : 'Claro'}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={store.accessibility.highContrast}
                    onClick={() =>
                      updateAccessibility({
                        highContrast: !store.accessibility.highContrast,
                      })
                    }
                    className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                      store.accessibility.highContrast
                        ? 'border-violet-600 bg-violet-100/80 dark:bg-violet-950/60 text-violet-900 dark:text-violet-100'
                        : 'border-neutral-200 dark:border-neutral-800 hover:border-violet-400'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Eye className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                      <span>Alto contraste</span>
                    </span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                        store.accessibility.highContrast
                          ? 'bg-violet-600 text-white'
                          : 'text-neutral-600 dark:text-neutral-300'
                      }`}
                    >
                      {store.accessibility.highContrast ? 'Activo' : 'Normal'}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={store.accessibility.fontSize === 'large'}
                    onClick={() =>
                      updateAccessibility({
                        fontSize:
                          store.accessibility.fontSize === 'large' ? 'standard' : 'large',
                      })
                    }
                    className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                      store.accessibility.fontSize === 'large'
                        ? 'border-violet-600 bg-violet-100/80 dark:bg-violet-950/60 text-violet-900 dark:text-violet-100'
                        : 'border-neutral-200 dark:border-neutral-800 hover:border-violet-400'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Type className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                      <span>Tipografía</span>
                    </span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                        store.accessibility.fontSize === 'large'
                          ? 'bg-violet-600 text-white'
                          : 'text-neutral-600 dark:text-neutral-300'
                      }`}
                    >
                      {store.accessibility.fontSize === 'large' ? 'Ampliada' : 'Estándar'}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={store.accessibility.reduceMotion}
                    onClick={() =>
                      updateAccessibility({
                        reduceMotion: !store.accessibility.reduceMotion,
                      })
                    }
                    className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                      store.accessibility.reduceMotion
                        ? 'border-violet-600 bg-violet-100/80 dark:bg-violet-950/60 text-violet-900 dark:text-violet-100'
                        : 'border-neutral-200 dark:border-neutral-800 hover:border-violet-400'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <ZapOff className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                      <span>Reducir animaciones</span>
                    </span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                        store.accessibility.reduceMotion
                          ? 'bg-violet-600 text-white'
                          : 'text-neutral-600 dark:text-neutral-300'
                      }`}
                    >
                      {store.accessibility.reduceMotion ? 'Activo' : 'Normal'}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {canAccessRoute(currentUser.role, store.businessMode, 'pos') &&
              currentRoute !== 'pos' && (
                <button
                  type="button"
                  onClick={() => setCurrentRoute('pos')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  <span>Ir a Caja (F4)</span>
                </button>
              )}
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-4 lg:py-3.5 lg:px-5 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      {/* Inactivity Warning Modal */}
      {inactivityWarningSeconds !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-100 dark:bg-amber-950 flex items-center justify-center shrink-0">
                <Timer className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base">
                  Cierre automático por inactividad
                </h3>
                <p className="text-xs text-neutral-600 dark:text-neutral-400">
                  Tu sesión se cerrará en{' '}
                  <span className="font-mono font-bold text-violet-600 dark:text-violet-400 tabular-nums">
                    {inactivityWarningSeconds}s
                  </span>
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => logout('Sesión cerrada desde aviso de inactividad.')}
                className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3.5 py-2 text-xs font-semibold"
              >
                Cerrar ahora
              </button>
              <button
                type="button"
                onClick={dismissInactivityWarning}
                className="rounded-lg bg-violet-600 hover:bg-violet-700 px-4 py-2 text-xs font-semibold text-white"
              >
                Mantener sesión activa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
