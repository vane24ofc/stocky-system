import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { INITIAL_CATEGORIES, INITIAL_STORE_DATA } from '../data/seedData';
import {
  AccessibilityConfig,
  AppRoute,
  ArduinoLogEntry,
  ArduinoState,
  AuditLog,
  BusinessMode,
  Client,
  KardexEntry,
  KardexMovementType,
  PaymentMethod,
  Product,
  ProductLocation,
  PurchaseOrder,
  PurchaseOrderItem,
  Sale,
  SaleItem,
  StockyStoreData,
  ToastMessage,
  User,
  UserRole,
} from '../types';
import { formatCOP, generateMySQLBackupScript, sha256Hex } from '../utils/exportUtils';

const STORAGE_KEY = 'stocky_v1_persistent_state';

export function canAccessRoute(role: UserRole, mode: BusinessMode, route: AppRoute): boolean {
  if (role === 'owner') return true;
  if (role === 'supplier') {
    return route === 'orders' || route === 'dashboard';
  }
  if (role === 'warehouse') {
    return ['dashboard', 'inventory', 'alerts', 'arduino', 'orders'].includes(route);
  }
  // seller
  if (mode === 'small') {
    return ['dashboard', 'pos', 'inventory', 'alerts', 'arduino', 'orders', 'clients', 'reports'].includes(route);
  }
  return ['dashboard', 'pos', 'inventory', 'alerts', 'orders', 'clients'].includes(route);
}

export function getDefaultRouteForRole(role: UserRole): AppRoute {
  if (role === 'seller') return 'pos';
  if (role === 'warehouse') return 'inventory';
  if (role === 'supplier') return 'orders';
  return 'dashboard';
}

export interface NewSalePayload {
  clientId: string;
  items: SaleItem[];
  globalDiscountPercent: number;
  paymentMethod: PaymentMethod;
  amountReceived: number;
}

export interface WorkerRegistrationInput {
  name: string;
  username: string;
  email: string;
  documentId: string;
  phone: string;
  role: UserRole;
  password: string;
}

interface StockyContextValue {
  store: StockyStoreData;
  currentUser: User | null;
  currentRoute: AppRoute;
  setCurrentRoute: (route: AppRoute) => void;
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;
  inactivityWarningSeconds: number | null;
  dismissInactivityWarning: () => void;
  loginWithCredentials: (usernameOrEmail: string, password: string, mode: BusinessMode) => Promise<boolean>;
  quickLogin: (userId: string, mode: BusinessMode) => void;
  logout: (reason?: string) => void;
  registerWorker: (data: WorkerRegistrationInput) => Promise<User | null>;
  setBusinessMode: (mode: BusinessMode) => void;
  updateAccessibility: (patch: Partial<AccessibilityConfig>) => void;
  addCategory: (name: string) => void;
  createProduct: (product: Omit<Product, 'id' | 'updatedAt'>) => void;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  toggleProductActive: (id: string) => void;
  deleteProduct: (id: string) => void;
  registerKardexMovement: (
    productId: string,
    type: KardexMovementType,
    quantity: number,
    reference: string,
    note: string,
    unitCost?: number
  ) => void;
  updateProductLocation: (productId: string, location: ProductLocation) => void;
  completeSale: (payload: NewSalePayload) => Sale | null;
  processReturn: (saleId: string, productIds: string[], reason: string) => void;
  createClient: (client: Omit<Client, 'id' | 'totalPurchases' | 'totalSpent'>) => Client;
  updateClient: (id: string, patch: Partial<Client>) => void;
  createPurchaseOrder: (
    supplierId: string,
    items: PurchaseOrderItem[],
    notes: string
  ) => PurchaseOrder;
  respondPurchaseOrder: (
    orderId: string,
    decision: 'aceptada' | 'rechazada',
    note: string,
    estimatedDelivery?: string
  ) => void;
  receivePurchaseOrder: (orderId: string) => void;
  updateUserRole: (userId: string, role: UserRole) => void;
  toggleUserActive: (userId: string) => void;
  resetUserPassword: (userId: string, newPass: string) => Promise<void>;
  arduino: ArduinoState;
  arduinoConnect: () => void;
  arduinoDisconnect: () => void;
  arduinoSwitchMode: (mode: 'UART' | 'LAN', portOrIp: string) => void;
  arduinoLocateProduct: (product: Product) => void;
  arduinoClearLeds: () => void;
  arduinoRunSweep: () => void;
  triggerMySQLBackup: () => void;
  resetDemoData: () => void;
}

const StockyContext = createContext<StockyContextValue | null>(null);

function applyAccessibilityClasses(cfg: AccessibilityConfig) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', cfg.theme === 'dark');
  root.classList.toggle('high-contrast', cfg.highContrast);
  root.classList.toggle('text-scale-large', cfg.fontSize === 'large');
  root.classList.toggle('reduce-motion', cfg.reduceMotion);
}

function loadInitialStore(): StockyStoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StockyStoreData;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.users)) {
        const merged: StockyStoreData = {
          ...INITIAL_STORE_DATA,
          ...parsed,
          accessibility: {
            ...INITIAL_STORE_DATA.accessibility,
            ...(parsed.accessibility || {}),
          },
          categories: parsed.categories?.length ? parsed.categories : INITIAL_CATEGORIES,
        };
        applyAccessibilityClasses(merged.accessibility);
        return merged;
      }
    }
  } catch {
    // ignore storage corruption
  }
  applyAccessibilityClasses(INITIAL_STORE_DATA.accessibility);
  return INITIAL_STORE_DATA;
}

export const StockyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<StockyStoreData>(loadInitialStore);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentRoute, setCurrentRouteState] = useState<AppRoute>('dashboard');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [inactivityWarningSeconds, setInactivityWarningSeconds] = useState<number | null>(null);

  const [arduino, setArduino] = useState<ArduinoState>({
    connected: true,
    mode: 'UART',
    portOrIp: 'COM3 (USB-CH340)',
    baudRate: 9600,
    activeProductId: null,
    activeCoordCode: null,
    activeLedPin: null,
    activeLedColor: 'orange',
    sweepActive: false,
    logs: [
      {
        id: 'ard-init-1',
        timestamp: new Date().toISOString(),
        direction: 'SYS',
        payload: 'Controlador Arduino Mega 2560 inicializado en COM3 · 9600 bps (Listo)',
        latencyMs: 8,
      },
    ],
  });

  const currentUser = store.users.find((u) => u.id === currentUserId) ?? null;

  // Persist store changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // ignore quota error
    }
  }, [store]);

  // Apply accessibility CSS classes to <html>
  useEffect(() => {
    const root = document.documentElement;
    const { theme, highContrast, fontSize, reduceMotion } = store.accessibility;
    root.classList.toggle('dark', theme === 'dark');
    root.classList.toggle('high-contrast', highContrast);
    root.classList.toggle('text-scale-large', fontSize === 'large');
    root.classList.toggle('reduce-motion', reduceMotion);
  }, [store.accessibility]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => {
        removeToast(id);
      }, 4200);
    },
    [removeToast]
  );

  const appendAudit = useCallback(
    (
      module: string,
      action: string,
      detail: string,
      severity: 'info' | 'warning' | 'critical' = 'info',
      actor?: User | null
    ) => {
      const who = actor ?? currentUser;
      const entry: AuditLog = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        userId: who?.id ?? 'system',
        userName: who?.name ?? 'Sistema Stocky',
        userRole: who?.role ?? 'owner',
        module,
        action,
        detail,
        severity,
      };
      setStore((prev) => ({
        ...prev,
        auditLogs: [entry, ...prev.auditLogs].slice(0, 250),
      }));
    },
    [currentUser]
  );

  const setCurrentRoute = useCallback(
    (route: AppRoute) => {
      if (!currentUser) return;
      if (!canAccessRoute(currentUser.role, store.businessMode, route)) {
        addToast({
          type: 'warning',
          title: 'Acceso restringido por perfil',
          description: `Tu perfil actual no tiene permisos para acceder a este módulo.`,
        });
        return;
      }
      setCurrentRouteState(route);
    },
    [currentUser, store.businessMode, addToast]
  );

  const logout = useCallback(
    (reason?: string) => {
      if (currentUser) {
        appendAudit(
          'Seguridad',
          reason ? 'CIERRE_INACTIVIDAD' : 'CIERRE_SESION',
          reason ?? `Sesión finalizada manualmente por ${currentUser.name}`,
          reason ? 'warning' : 'info',
          currentUser
        );
      }
      setCurrentUserId(null);
      setInactivityWarningSeconds(null);
      if (reason) {
        addToast({
          type: 'warning',
          title: 'Sesión cerrada automáticamente',
          description: reason,
        });
      }
    },
    [currentUser, appendAudit, addToast]
  );

  // Inactivity timer
  const lastActivityRef = useRef<number>(Date.now());
  const dismissInactivityWarning = useCallback(() => {
    lastActivityRef.current = Date.now();
    setInactivityWarningSeconds(null);
  }, []);

  useEffect(() => {
    if (!currentUser || !store.accessibility.inactivityEnabled) {
      setInactivityWarningSeconds(null);
      return;
    }

    const markActivity = () => {
      if (inactivityWarningSeconds === null) {
        lastActivityRef.current = Date.now();
      }
    };

    const events = ['mousemove', 'keydown', 'click', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, markActivity, { passive: true }));

    const interval = window.setInterval(() => {
      const totalMs = Math.max(15000, store.accessibility.inactivityMinutes * 60 * 1000);
      const warnWindowMs = Math.min(15000, Math.floor(totalMs * 0.4));
      const elapsed = Date.now() - lastActivityRef.current;
      const remainingMs = totalMs - elapsed;

      if (remainingMs <= 0) {
        logout('Se superó el tiempo máximo de inactividad configurado.');
      } else if (remainingMs <= warnWindowMs) {
        setInactivityWarningSeconds(Math.ceil(remainingMs / 1000));
      } else {
        setInactivityWarningSeconds(null);
      }
    }, 1000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, markActivity));
      window.clearInterval(interval);
    };
  }, [
    currentUser,
    store.accessibility.inactivityEnabled,
    store.accessibility.inactivityMinutes,
    inactivityWarningSeconds,
    logout,
  ]);

  const loginWithCredentials = useCallback(
    async (usernameOrEmail: string, password: string, mode: BusinessMode): Promise<boolean> => {
      const clean = usernameOrEmail.trim().toLowerCase();
      const user = store.users.find(
        (u) => u.username.toLowerCase() === clean || u.email.toLowerCase() === clean
      );
      if (!user) {
        addToast({
          type: 'error',
          title: 'Credenciales inválidas',
          description: 'No existe un usuario registrado con ese identificador.',
        });
        return false;
      }
      if (!user.active) {
        addToast({
          type: 'error',
          title: 'Cuenta desactivada',
          description: 'Contacta al propietario para reactivar tu acceso.',
        });
        return false;
      }
      const hashed = await sha256Hex(password);
      // Allow demo default password 'stocky' or '123456' or matching hash
      const validDemoPasswords = ['stocky', '123456', 'admin', 'test'];
      const matchesStored = user.passwordHash === hashed;
      const isSeedUserWithDemoPass =
        user.id.startsWith('usr-') && validDemoPasswords.includes(password.trim());

      if (!matchesStored && !isSeedUserWithDemoPass) {
        appendAudit(
          'Seguridad',
          'INTENTO_LOGIN_FALLIDO',
          `Contraseña incorrecta para ${user.username}`,
          'warning',
          user
        );
        addToast({
          type: 'error',
          title: 'Contraseña incorrecta',
          description: 'Verifica tu clave o usa el acceso rápido de demostración.',
        });
        return false;
      }

      const now = new Date().toISOString();
      setStore((prev) => ({
        ...prev,
        businessMode: mode,
        users: prev.users.map((u) => (u.id === user.id ? { ...u, lastLogin: now } : u)),
      }));
      lastActivityRef.current = Date.now();
      setCurrentUserId(user.id);
      setCurrentRouteState(getDefaultRouteForRole(user.role));
      appendAudit(
        'Seguridad',
        'INICIO_SESION',
        `Acceso concedido en modo ${mode === 'small' ? 'Negocio Pequeño' : 'Negocio Mediano'}`,
        'info',
        user
      );
      addToast({
        type: 'success',
        title: `Bienvenido, ${user.name}`,
        description: `Sesión iniciada correctamente.`,
      });
      return true;
    },
    [store.users, addToast, appendAudit]
  );

  const quickLogin = useCallback(
    (userId: string, mode: BusinessMode) => {
      const user = store.users.find((u) => u.id === userId);
      if (!user || !user.active) {
        addToast({ type: 'error', title: 'Usuario no disponible o inactivo' });
        return;
      }
      const now = new Date().toISOString();
      setStore((prev) => ({
        ...prev,
        businessMode: mode,
        users: prev.users.map((u) => (u.id === user.id ? { ...u, lastLogin: now } : u)),
      }));
      lastActivityRef.current = Date.now();
      setCurrentUserId(user.id);
      setCurrentRouteState(getDefaultRouteForRole(user.role));
      appendAudit(
        'Seguridad',
        'INICIO_SESION',
        `Acceso directo (${mode === 'small' ? 'Unificado' : 'Multirol'})`,
        'info',
        user
      );
      addToast({
        type: 'success',
        title: `Sesión activa: ${user.name}`,
      });
    },
    [store.users, addToast, appendAudit]
  );

  const registerWorker = useCallback(
    async (data: WorkerRegistrationInput): Promise<User | null> => {
      const exists = store.users.some(
        (u) =>
          u.username.toLowerCase() === data.username.trim().toLowerCase() ||
          u.email.toLowerCase() === data.email.trim().toLowerCase()
      );
      if (exists) {
        addToast({
          type: 'error',
          title: 'Usuario ya registrado',
          description: 'El nombre de usuario o correo ya existe en el sistema.',
        });
        return null;
      }
      const passwordHash = await sha256Hex(data.password);
      const newUser: User = {
        id: `usr-${Date.now()}`,
        name: data.name.trim(),
        username: data.username.trim().toLowerCase(),
        email: data.email.trim().toLowerCase(),
        documentId: data.documentId.trim(),
        phone: data.phone.trim(),
        role: data.role,
        passwordHash,
        active: true,
        createdAt: new Date().toISOString(),
      };
      setStore((prev) => ({
        ...prev,
        users: [newUser, ...prev.users],
      }));
      appendAudit(
        'Usuarios',
        'TRABAJADOR_REGISTRADO',
        `Nuevo registro: ${newUser.name} (${newUser.role})`,
        'info',
        currentUser ?? newUser
      );
      addToast({
        type: 'success',
        title: 'Trabajador registrado',
        description: `${newUser.name} ya puede iniciar sesión con sus credenciales.`,
      });
      return newUser;
    },
    [store.users, addToast, appendAudit, currentUser]
  );

  const setBusinessMode = useCallback((mode: BusinessMode) => {
    setStore((prev) => ({ ...prev, businessMode: mode }));
  }, []);

  const updateAccessibility = useCallback((patch: Partial<AccessibilityConfig>) => {
    setStore((prev) => ({
      ...prev,
      accessibility: { ...prev.accessibility, ...patch },
    }));
  }, []);

  const addCategory = useCallback(
    (name: string) => {
      const clean = name.trim();
      if (!clean) return;
      if (store.categories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
        addToast({ type: 'warning', title: 'La categoría ya existe' });
        return;
      }
      setStore((prev) => ({ ...prev, categories: [...prev.categories, clean] }));
      addToast({ type: 'success', title: `Categoría "${clean}" agregada` });
    },
    [store.categories, addToast]
  );

  const createProduct = useCallback(
    (product: Omit<Product, 'id' | 'updatedAt'>) => {
      const newProd: Product = {
        ...product,
        id: `prod-${Date.now()}`,
        updatedAt: new Date().toISOString(),
      };
      const initKardex: KardexEntry = {
        id: `kdx-${Date.now()}`,
        productId: newProd.id,
        productName: newProd.name,
        sku: newProd.sku,
        type: 'entrada',
        quantity: newProd.stock,
        previousStock: 0,
        newStock: newProd.stock,
        unitCost: newProd.costPrice,
        reference: 'INV-INICIAL',
        note: 'Creación de artículo en catálogo',
        userId: currentUser?.id ?? 'system',
        userName: currentUser?.name ?? 'Sistema',
        timestamp: new Date().toISOString(),
      };
      setStore((prev) => ({
        ...prev,
        products: [newProd, ...prev.products],
        kardex: newProd.stock > 0 ? [initKardex, ...prev.kardex] : prev.kardex,
      }));
      appendAudit('Inventario', 'PRODUCTO_CREADO', `${newProd.sku} · ${newProd.name}`, 'info');
      addToast({ type: 'success', title: 'Producto creado', description: newProd.name });
    },
    [currentUser, appendAudit, addToast]
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<Product>) => {
      const target = store.products.find((p) => p.id === id);
      if (!target) return;
      setStore((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
        ),
      }));
      if (patch.salePrice !== undefined && patch.salePrice !== target.salePrice) {
        appendAudit(
          'Inventario',
          'PRECIO_ACTUALIZADO',
          `${target.sku}: ${formatCOP(target.salePrice)} → ${formatCOP(patch.salePrice)}`,
          'warning'
        );
      } else {
        appendAudit('Inventario', 'PRODUCTO_EDITADO', `${target.sku} · ${target.name}`, 'info');
      }
      addToast({ type: 'success', title: 'Producto actualizado' });
    },
    [store.products, appendAudit, addToast]
  );

  const toggleProductActive = useCallback(
    (id: string) => {
      const target = store.products.find((p) => p.id === id);
      if (!target) return;
      const nextActive = !target.active;
      setStore((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === id ? { ...p, active: nextActive, updatedAt: new Date().toISOString() } : p
        ),
      }));
      appendAudit(
        'Inventario',
        nextActive ? 'PRODUCTO_ACTIVADO' : 'PRODUCTO_DESACTIVADO',
        `${target.sku} · ${target.name}`,
        'warning'
      );
      addToast({
        type: 'info',
        title: nextActive ? 'Producto activado' : 'Producto desactivado',
      });
    },
    [store.products, appendAudit, addToast]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      const target = store.products.find((p) => p.id === id);
      if (!target) return;
      setStore((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== id),
      }));
      appendAudit('Inventario', 'PRODUCTO_ELIMINADO', `${target.sku} · ${target.name}`, 'critical');
      addToast({ type: 'warning', title: 'Producto eliminado del catálogo' });
    },
    [store.products, appendAudit, addToast]
  );

  const registerKardexMovement = useCallback(
    (
      productId: string,
      type: KardexMovementType,
      quantity: number,
      reference: string,
      note: string,
      unitCost?: number
    ) => {
      const prod = store.products.find((p) => p.id === productId);
      if (!prod) return;
      const absQty = Math.abs(Math.round(quantity));
      if (absQty <= 0) return;

      const isIncoming =
        type === 'entrada' || type === 'devolucion' || type === 'recepcion_pedido';
      const delta = isIncoming ? absQty : -absQty;
      const newStock = Math.max(0, prod.stock + delta);

      const entry: KardexEntry = {
        id: `kdx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        type,
        quantity: delta,
        previousStock: prod.stock,
        newStock,
        unitCost: unitCost ?? prod.costPrice,
        reference: reference.trim() || `MOV-${Date.now().toString().slice(-4)}`,
        note: note.trim() || 'Movimiento manual de inventario',
        userId: currentUser?.id ?? 'system',
        userName: currentUser?.name ?? 'Sistema',
        timestamp: new Date().toISOString(),
      };

      setStore((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId
            ? { ...p, stock: newStock, updatedAt: new Date().toISOString() }
            : p
        ),
        kardex: [entry, ...prev.kardex],
      }));

      appendAudit(
        'Kárdex',
        `MOVIMIENTO_${type.toUpperCase()}`,
        `${prod.sku}: ${delta > 0 ? '+' : ''}${delta} uds (Nuevo stock: ${newStock})`,
        newStock <= prod.minStock ? 'warning' : 'info'
      );
      addToast({
        type: 'success',
        title: `Movimiento Kárdex registrado`,
        description: `${prod.name}: ${prod.stock} → ${newStock} ${prod.unit}`,
      });
    },
    [store.products, currentUser, appendAudit, addToast]
  );

  const updateProductLocation = useCallback(
    (productId: string, location: ProductLocation) => {
      const prod = store.products.find((p) => p.id === productId);
      if (!prod) return;
      setStore((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, location, updatedAt: new Date().toISOString() } : p
        ),
      }));
      appendAudit(
        'Arduino Picking',
        'COORDENADA_ASIGNADA',
        `${prod.sku} ubicado en ${location.aisle}-${location.shelf}-${location.level} (Pin ${location.ledPin})`,
        'info'
      );
      addToast({
        type: 'success',
        title: 'Ubicación física actualizada',
        description: `${prod.sku} → ${location.aisle}-${location.shelf}-${location.level}`,
      });
    },
    [store.products, appendAudit, addToast]
  );

  const completeSale = useCallback(
    (payload: NewSalePayload): Sale | null => {
      if (payload.items.length === 0) return null;

      // Verify stock availability
      for (const item of payload.items) {
        const prod = store.products.find((p) => p.id === item.productId);
        if (!prod || prod.stock < item.quantity) {
          addToast({
            type: 'error',
            title: 'Stock insuficiente',
            description: `${item.name} solo tiene ${prod?.stock ?? 0} unidades disponibles.`,
          });
          return null;
        }
      }

      const client = store.clients.find((c) => c.id === payload.clientId) ?? store.clients[0];
      const nextNum = 1043 + store.sales.length;
      const invoiceNumber = `POS-${String(nextNum).padStart(6, '0')}`;
      const now = new Date().toISOString();

      let grossTotal = 0;
      let totalTax = 0;
      let lineDiscounts = 0;

      payload.items.forEach((item) => {
        const lineGross = item.unitPrice * item.quantity;
        const lineDisc = lineGross * (item.discountPercent / 100);
        const netLine = lineGross - lineDisc;
        lineDiscounts += lineDisc;
        grossTotal += netLine;
      });

      const globalDiscount = grossTotal * (payload.globalDiscountPercent / 100);
      const finalTotal = Math.round(grossTotal - globalDiscount);

      payload.items.forEach((item) => {
        const proportion = grossTotal > 0 ? item.subtotal / grossTotal : 0;
        const itemFinal = finalTotal * proportion;
        const base = itemFinal / (1 + item.taxRate / 100);
        totalTax += Math.round(itemFinal - base);
      });

      const subtotal = finalTotal - totalTax;
      const discountAmount = Math.round(lineDiscounts + globalDiscount);
      const amountReceived =
        payload.paymentMethod === 'efectivo' ? Math.max(finalTotal, payload.amountReceived) : finalTotal;
      const changeAmount = Math.max(0, amountReceived - finalTotal);

      const newSale: Sale = {
        id: `sale-${Date.now()}`,
        invoiceNumber,
        date: now,
        clientId: client.id,
        clientName: client.name,
        sellerId: currentUser?.id ?? 'usr-seller',
        sellerName: currentUser?.name ?? 'Vendedor POS',
        items: payload.items,
        subtotal,
        discountAmount,
        taxAmount: totalTax,
        total: finalTotal,
        paymentMethod: payload.paymentMethod,
        amountReceived,
        changeAmount,
        status: 'completada',
      };

      const newKardexEntries: KardexEntry[] = [];
      const updatedProducts = store.products.map((prod) => {
        const sold = payload.items.find((i) => i.productId === prod.id);
        if (!sold) return prod;
        const newStock = Math.max(0, prod.stock - sold.quantity);
        newKardexEntries.push({
          id: `kdx-${Date.now()}-${prod.id}`,
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          type: 'venta',
          quantity: -sold.quantity,
          previousStock: prod.stock,
          newStock,
          unitCost: prod.costPrice,
          reference: invoiceNumber,
          note: `Venta POS · ${client.name}`,
          userId: currentUser?.id ?? 'usr-seller',
          userName: currentUser?.name ?? 'Vendedor POS',
          timestamp: now,
        });
        return { ...prod, stock: newStock, updatedAt: now };
      });

      const updatedClients = store.clients.map((c) =>
        c.id === client.id
          ? {
              ...c,
              totalPurchases: c.totalPurchases + 1,
              totalSpent: c.totalSpent + finalTotal,
              lastPurchaseAt: now,
            }
          : c
      );

      setStore((prev) => ({
        ...prev,
        products: updatedProducts,
        kardex: [...newKardexEntries, ...prev.kardex],
        sales: [newSale, ...prev.sales],
        clients: updatedClients,
      }));

      appendAudit(
        'POS',
        'VENTA_CONFIRMADA',
        `Factura ${invoiceNumber} por ${formatCOP(finalTotal)} (${payload.paymentMethod})`,
        'info'
      );
      addToast({
        type: 'success',
        title: `Venta ${invoiceNumber} registrada`,
        description: `Total: ${formatCOP(finalTotal)} · Cambio: ${formatCOP(changeAmount)}`,
      });
      return newSale;
    },
    [store.products, store.clients, store.sales.length, currentUser, appendAudit, addToast]
  );

  const processReturn = useCallback(
    (saleId: string, productIds: string[], reason: string) => {
      const sale = store.sales.find((s) => s.id === saleId);
      if (!sale || productIds.length === 0) return;

      const now = new Date().toISOString();
      const returnedEntries: KardexEntry[] = [];
      const alreadyReturned = sale.returnedItemIds ?? [];
      const toReturn = productIds.filter((pid) => !alreadyReturned.includes(pid));
      if (toReturn.length === 0) {
        addToast({ type: 'warning', title: 'Los artículos seleccionados ya fueron devueltos' });
        return;
      }

      const updatedProducts = store.products.map((prod) => {
        const soldItem = sale.items.find((i) => i.productId === prod.id && toReturn.includes(prod.id));
        if (!soldItem) return prod;
        const newStock = prod.stock + soldItem.quantity;
        returnedEntries.push({
          id: `kdx-ret-${Date.now()}-${prod.id}`,
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          type: 'devolucion',
          quantity: soldItem.quantity,
          previousStock: prod.stock,
          newStock,
          unitCost: prod.costPrice,
          reference: `DEV-${sale.invoiceNumber}`,
          note: reason || 'Devolución en mostrador POS',
          userId: currentUser?.id ?? 'system',
          userName: currentUser?.name ?? 'Vendedor POS',
          timestamp: now,
        });
        return { ...prod, stock: newStock, updatedAt: now };
      });

      const mergedReturned = [...alreadyReturned, ...toReturn];
      const allReturned = mergedReturned.length >= sale.items.length;

      setStore((prev) => ({
        ...prev,
        products: updatedProducts,
        kardex: [...returnedEntries, ...prev.kardex],
        sales: prev.sales.map((s) =>
          s.id === saleId
            ? {
                ...s,
                returnedItemIds: mergedReturned,
                status: allReturned ? 'anulada' : 'devuelta_parcial',
              }
            : s
        ),
      }));

      appendAudit(
        'POS',
        'DEVOLUCION_PROCESADA',
        `Devolución en ${sale.invoiceNumber} (${toReturn.length} ref.) · Motivo: ${reason}`,
        'warning'
      );
      addToast({
        type: 'success',
        title: 'Devolución completada',
        description: `Inventario reingresado al Kárdex automáticamente.`,
      });
    },
    [store.sales, store.products, currentUser, appendAudit, addToast]
  );

  const createClient = useCallback(
    (client: Omit<Client, 'id' | 'totalPurchases' | 'totalSpent'>): Client => {
      const newClient: Client = {
        ...client,
        id: `cli-${Date.now()}`,
        totalPurchases: 0,
        totalSpent: 0,
      };
      setStore((prev) => ({ ...prev, clients: [newClient, ...prev.clients] }));
      appendAudit('Clientes', 'CLIENTE_CREADO', `${newClient.name} (${newClient.documentId})`, 'info');
      addToast({ type: 'success', title: 'Cliente registrado', description: newClient.name });
      return newClient;
    },
    [appendAudit, addToast]
  );

  const updateClient = useCallback(
    (id: string, patch: Partial<Client>) => {
      setStore((prev) => ({
        ...prev,
        clients: prev.clients.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
      addToast({ type: 'success', title: 'Datos del cliente actualizados' });
    },
    [addToast]
  );

  const createPurchaseOrder = useCallback(
    (supplierId: string, items: PurchaseOrderItem[], notes: string): PurchaseOrder => {
      const sup = store.suppliers.find((s) => s.id === supplierId) ?? store.suppliers[0];
      const totalCost = items.reduce((acc, i) => acc + i.quantity * i.unitCost, 0);
      const orderNum = `OC-2026-${String(42 + store.orders.length).padStart(3, '0')}`;
      const order: PurchaseOrder = {
        id: `ord-${Date.now()}`,
        orderNumber: orderNum,
        supplierId: sup.id,
        supplierName: sup.name,
        createdBy: currentUser?.name ?? 'Administrador',
        createdAt: new Date().toISOString(),
        status: 'pendiente',
        items,
        totalCost,
        notes,
      };
      setStore((prev) => ({ ...prev, orders: [order, ...prev.orders] }));
      appendAudit('Pedidos', 'ORDEN_CREADA', `${orderNum} → ${sup.name} (${formatCOP(totalCost)})`, 'info');
      addToast({
        type: 'success',
        title: `Orden ${orderNum} enviada`,
        description: `Proveedor: ${sup.name}`,
      });
      return order;
    },
    [store.suppliers, store.orders.length, currentUser, appendAudit, addToast]
  );

  const respondPurchaseOrder = useCallback(
    (orderId: string, decision: 'aceptada' | 'rechazada', note: string, estimatedDelivery?: string) => {
      const ord = store.orders.find((o) => o.id === orderId);
      if (!ord) return;
      setStore((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: decision,
                supplierResponseNote: note,
                estimatedDelivery: decision === 'aceptada' ? estimatedDelivery : undefined,
              }
            : o
        ),
      }));
      appendAudit(
        'Pedidos',
        decision === 'aceptada' ? 'ORDEN_ACEPTADA' : 'ORDEN_RECHAZADA',
        `${ord.orderNumber}: ${note || decision}`,
        decision === 'aceptada' ? 'info' : 'warning'
      );
      addToast({
        type: decision === 'aceptada' ? 'success' : 'warning',
        title: `Orden ${ord.orderNumber} ${decision}`,
      });
    },
    [store.orders, appendAudit, addToast]
  );

  const receivePurchaseOrder = useCallback(
    (orderId: string) => {
      const ord = store.orders.find((o) => o.id === orderId);
      if (!ord || ord.status === 'recibida') return;
      const now = new Date().toISOString();
      const kardexAdditions: KardexEntry[] = [];

      const updatedProducts = store.products.map((prod) => {
        const item = ord.items.find((i) => i.productId === prod.id);
        if (!item) return prod;
        const newStock = prod.stock + item.quantity;
        kardexAdditions.push({
          id: `kdx-ord-${Date.now()}-${prod.id}`,
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          type: 'recepcion_pedido',
          quantity: item.quantity,
          previousStock: prod.stock,
          newStock,
          unitCost: item.unitCost,
          reference: ord.orderNumber,
          note: `Ingreso mercancía de ${ord.supplierName}`,
          userId: currentUser?.id ?? 'system',
          userName: currentUser?.name ?? 'Bodega',
          timestamp: now,
        });
        return { ...prod, stock: newStock, costPrice: item.unitCost, updatedAt: now };
      });

      setStore((prev) => ({
        ...prev,
        products: updatedProducts,
        kardex: [...kardexAdditions, ...prev.kardex],
        orders: prev.orders.map((o) =>
          o.id === orderId ? { ...o, status: 'recibida', receivedAt: now } : o
        ),
      }));

      appendAudit(
        'Pedidos',
        'ORDEN_RECIBIDA_BODEGA',
        `${ord.orderNumber} ingresada a inventario (${ord.items.length} referencias)`,
        'info'
      );
      addToast({
        type: 'success',
        title: `Mercancía de ${ord.orderNumber} ingresada`,
        description: 'Stock y Kárdex actualizados.',
      });
    },
    [store.orders, store.products, currentUser, appendAudit, addToast]
  );

  const updateUserRole = useCallback(
    (userId: string, role: UserRole) => {
      const u = store.users.find((x) => x.id === userId);
      if (!u) return;
      setStore((prev) => ({
        ...prev,
        users: prev.users.map((x) => (x.id === userId ? { ...x, role } : x)),
      }));
      appendAudit('Seguridad', 'ROL_ACTUALIZADO', `${u.name} → ${role}`, 'warning');
      addToast({ type: 'success', title: 'Rol actualizado' });
    },
    [store.users, appendAudit, addToast]
  );

  const toggleUserActive = useCallback(
    (userId: string) => {
      if (userId === currentUser?.id) {
        addToast({ type: 'error', title: 'No puedes desactivar tu propia sesión' });
        return;
      }
      const u = store.users.find((x) => x.id === userId);
      if (!u) return;
      const next = !u.active;
      setStore((prev) => ({
        ...prev,
        users: prev.users.map((x) => (x.id === userId ? { ...x, active: next } : x)),
      }));
      appendAudit(
        'Seguridad',
        next ? 'USUARIO_ACTIVADO' : 'USUARIO_DESACTIVADO',
        `${u.name} (${u.username})`,
        'warning'
      );
      addToast({ type: 'info', title: next ? 'Usuario activado' : 'Usuario desactivado' });
    },
    [currentUser?.id, store.users, appendAudit, addToast]
  );

  const resetUserPassword = useCallback(
    async (userId: string, newPass: string) => {
      const u = store.users.find((x) => x.id === userId);
      if (!u) return;
      const hash = await sha256Hex(newPass);
      setStore((prev) => ({
        ...prev,
        users: prev.users.map((x) => (x.id === userId ? { ...x, passwordHash: hash } : x)),
      }));
      appendAudit('Seguridad', 'CLAVE_ACTUALIZADA', `Clave cifrada SHA-256 renovada para ${u.username}`, 'warning');
      addToast({ type: 'success', title: 'Contraseña actualizada con cifrado SHA-256' });
    },
    [store.users, appendAudit, addToast]
  );

  // Arduino hardware console actions
  const pushArduinoLog = useCallback((entry: Omit<ArduinoLogEntry, 'id' | 'timestamp'>) => {
    setArduino((prev) => ({
      ...prev,
      logs: [
        {
          ...entry,
          id: `ard-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          timestamp: new Date().toISOString(),
        },
        ...prev.logs,
      ].slice(0, 40),
    }));
  }, []);

  const arduinoConnect = useCallback(() => {
    setArduino((prev) => ({ ...prev, connected: true }));
    pushArduinoLog({
      direction: 'SYS',
      payload: `Conexión establecida por ${arduino.mode} (${arduino.portOrIp})`,
      latencyMs: 11,
    });
    addToast({ type: 'success', title: 'Controlador Arduino conectado' });
  }, [arduino.mode, arduino.portOrIp, pushArduinoLog, addToast]);

  const arduinoDisconnect = useCallback(() => {
    setArduino((prev) => ({
      ...prev,
      connected: false,
      activeProductId: null,
      activeCoordCode: null,
      activeLedPin: null,
    }));
    pushArduinoLog({
      direction: 'SYS',
      payload: 'Puerto desconectado manualmente. LEDs apagados.',
    });
    addToast({ type: 'warning', title: 'Arduino desconectado' });
  }, [pushArduinoLog, addToast]);

  const arduinoSwitchMode = useCallback(
    (mode: 'UART' | 'LAN', portOrIp: string) => {
      setArduino((prev) => ({
        ...prev,
        mode,
        portOrIp,
        baudRate: mode === 'UART' ? 9600 : 0,
      }));
      pushArduinoLog({
        direction: 'SYS',
        payload: `Interfaz conmutada a ${mode}: ${portOrIp}`,
        latencyMs: 9,
      });
    },
    [pushArduinoLog]
  );

  const arduinoLocateProduct = useCallback(
    (product: Product) => {
      if (!arduino.connected) {
        pushArduinoLog({
          direction: 'SYS',
          payload: `ERR_NO_LINK: Imposible enviar comando a ${product.sku}. Hardware desconectado.`,
        });
        addToast({
          type: 'error',
          title: 'Fallo de conexión Arduino',
          description: 'Conecta el puerto UART o LAN antes de encender guías LED.',
        });
        return;
      }
      const coord = `${product.location.aisle}-${product.location.shelf}-${product.location.level}`;
      const latency = arduino.mode === 'UART' ? 11 : 6;
      setArduino((prev) => ({
        ...prev,
        activeProductId: product.id,
        activeCoordCode: coord,
        activeLedPin: product.location.ledPin,
        activeLedColor: product.location.ledColor,
        sweepActive: false,
      }));
      pushArduinoLog({
        direction: 'TX',
        payload: `LED_ON:${coord}:PIN_${product.location.ledPin}:${product.location.ledColor.toUpperCase()}`,
      });
      pushArduinoLog({
        direction: 'RX',
        payload: `ACK:PIN_${product.location.ledPin}_HIGH [${product.sku}]`,
        latencyMs: latency,
      });
      addToast({
        type: 'success',
        title: `Guía LED encendida en ${coord}`,
        description: `${product.name} · Pin GPIO ${product.location.ledPin}`,
      });
    },
    [arduino.connected, arduino.mode, pushArduinoLog, addToast]
  );

  const arduinoClearLeds = useCallback(() => {
    setArduino((prev) => ({
      ...prev,
      activeProductId: null,
      activeCoordCode: null,
      activeLedPin: null,
      sweepActive: false,
    }));
    pushArduinoLog({ direction: 'TX', payload: 'LED_ALL_OFF' });
    pushArduinoLog({ direction: 'RX', payload: 'ACK:ALL_PINS_LOW', latencyMs: 5 });
  }, [pushArduinoLog]);

  const arduinoRunSweep = useCallback(() => {
    if (!arduino.connected) {
      addToast({
        type: 'error',
        title: 'Arduino desconectado',
        description: 'Conecta la placa para ejecutar el test de estantería.',
      });
      return;
    }
    setArduino((prev) => ({ ...prev, sweepActive: true }));
    pushArduinoLog({ direction: 'TX', payload: 'DIAG_SWEEP_ALL_RACKS' });
    pushArduinoLog({ direction: 'RX', payload: 'ACK:12_NODES_OK', latencyMs: 14 });
    setTimeout(() => {
      setArduino((prev) => ({ ...prev, sweepActive: false }));
    }, 1800);
  }, [arduino.connected, pushArduinoLog, addToast]);

  const triggerMySQLBackup = useCallback(() => {
    const sqlContent = generateMySQLBackupScript(store);
    const blob = new Blob([sqlContent], { type: 'application/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stocky_backup_${new Date().toISOString().slice(0, 10)}.sql`;
    a.click();
    URL.revokeObjectURL(url);

    appendAudit(
      'Seguridad',
      'RESPALDO_MYSQL',
      `Respaldo SQL generado (${store.products.length} productos, ${store.sales.length} ventas)`,
      'info'
    );
    addToast({
      type: 'success',
      title: 'Respaldo MySQL descargado',
      description: 'Archivo .sql con esquema y registros actuales listo.',
    });
  }, [store, appendAudit, addToast]);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setStore(INITIAL_STORE_DATA);
    addToast({ type: 'info', title: 'Datos iniciales restaurados' });
  }, [addToast]);

  return (
    <StockyContext.Provider
      value={{
        store,
        currentUser,
        currentRoute,
        setCurrentRoute,
        toasts,
        addToast,
        removeToast,
        inactivityWarningSeconds,
        dismissInactivityWarning,
        loginWithCredentials,
        quickLogin,
        logout,
        registerWorker,
        setBusinessMode,
        updateAccessibility,
        addCategory,
        createProduct,
        updateProduct,
        toggleProductActive,
        deleteProduct,
        registerKardexMovement,
        updateProductLocation,
        completeSale,
        processReturn,
        createClient,
        updateClient,
        createPurchaseOrder,
        respondPurchaseOrder,
        receivePurchaseOrder,
        updateUserRole,
        toggleUserActive,
        resetUserPassword,
        arduino,
        arduinoConnect,
        arduinoDisconnect,
        arduinoSwitchMode,
        arduinoLocateProduct,
        arduinoClearLeds,
        arduinoRunSweep,
        triggerMySQLBackup,
        resetDemoData,
      }}
    >
      {children}
    </StockyContext.Provider>
  );
};

export function useStocky() {
  const ctx = useContext(StockyContext);
  if (!ctx) throw new Error('useStocky must be used within StockyProvider');
  return ctx;
}
