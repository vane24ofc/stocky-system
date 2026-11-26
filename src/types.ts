export type BusinessMode = 'small' | 'medium';

export type UserRole = 'owner' | 'seller' | 'warehouse' | 'supplier';

export type AppRoute =
  | 'dashboard'
  | 'pos'
  | 'inventory'
  | 'alerts'
  | 'arduino'
  | 'orders'
  | 'clients'
  | 'reports'
  | 'security';

export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  documentId: string;
  phone: string;
  role: UserRole;
  passwordHash: string;
  active: boolean;
  createdAt: string;
  lastLogin?: string;
}

export interface ProductLocation {
  aisle: string; // e.g. 'P1'
  shelf: string; // e.g. 'E2'
  level: string; // e.g. 'N3'
  ledPin: number; // Arduino GPIO/Node pin
  ledColor: 'orange' | 'green' | 'blue' | 'red';
}

export interface Product {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  costPrice: number;
  salePrice: number;
  taxRate: number; // e.g. 0, 5, 19
  stock: number;
  minStock: number;
  active: boolean;
  supplierId: string;
  location: ProductLocation;
  updatedAt: string;
}

export type KardexMovementType =
  | 'entrada'
  | 'salida'
  | 'venta'
  | 'devolucion'
  | 'ajuste'
  | 'recepcion_pedido';

export interface KardexEntry {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  type: KardexMovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  unitCost: number;
  reference: string;
  note: string;
  userId: string;
  userName: string;
  timestamp: string;
}

export interface SaleItem {
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  taxRate: number;
  subtotal: number;
}

export type PaymentMethod = 'efectivo' | 'tarjeta' | 'transferencia';

export interface Sale {
  id: string;
  invoiceNumber: string;
  date: string;
  clientId: string;
  clientName: string;
  sellerId: string;
  sellerName: string;
  items: SaleItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  paymentMethod: PaymentMethod;
  amountReceived: number;
  changeAmount: number;
  status: 'completada' | 'devuelta_parcial' | 'anulada';
  returnedItemIds?: string[];
}

export interface Client {
  id: string;
  name: string;
  documentId: string;
  phone: string;
  email: string;
  address: string;
  totalPurchases: number;
  totalSpent: number;
  lastPurchaseAt?: string;
}

export interface Supplier {
  id: string;
  name: string;
  nit: string;
  contactName: string;
  phone: string;
  email: string;
  category: string;
  leadTimeDays: number;
}

export type OrderStatus = 'pendiente' | 'aceptada' | 'rechazada' | 'recibida';

export interface PurchaseOrderItem {
  productId: string;
  sku: string;
  productName: string;
  quantity: number;
  unitCost: number;
}

export interface PurchaseOrder {
  id: string;
  orderNumber: string;
  supplierId: string;
  supplierName: string;
  createdBy: string;
  createdAt: string;
  status: OrderStatus;
  items: PurchaseOrderItem[];
  totalCost: number;
  notes: string;
  supplierResponseNote?: string;
  estimatedDelivery?: string;
  receivedAt?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  module: string;
  action: string;
  detail: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface ArduinoLogEntry {
  id: string;
  timestamp: string;
  direction: 'TX' | 'RX' | 'SYS';
  payload: string;
  latencyMs?: number;
}

export interface ArduinoState {
  connected: boolean;
  mode: 'UART' | 'LAN';
  portOrIp: string;
  baudRate: number;
  activeProductId: string | null;
  activeCoordCode: string | null;
  activeLedPin: number | null;
  activeLedColor: 'orange' | 'green' | 'blue' | 'red';
  sweepActive: boolean;
  logs: ArduinoLogEntry[];
}

export interface AccessibilityConfig {
  theme: 'light' | 'dark';
  highContrast: boolean;
  fontSize: 'standard' | 'large';
  reduceMotion: boolean;
  inactivityMinutes: number; // 15 default, 0.25 for demo test
  inactivityEnabled: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'warning' | 'error' | 'info';
  title: string;
  description?: string;
}

export interface StockyStoreData {
  businessName: string;
  businessNit: string;
  businessAddress: string;
  businessPhone: string;
  businessMode: BusinessMode;
  users: User[];
  categories: string[];
  products: Product[];
  kardex: KardexEntry[];
  sales: Sale[];
  clients: Client[];
  suppliers: Supplier[];
  orders: PurchaseOrder[];
  auditLogs: AuditLog[];
  accessibility: AccessibilityConfig;
}
