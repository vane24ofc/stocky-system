import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  Barcode,
  CheckCircle2,
  Cpu,
  CreditCard,
  FileText,
  Filter,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShoppingBag,
  Smartphone,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useStocky } from '../context/StockyContext';
import { PaymentMethod, Product, Sale, SaleItem } from '../types';
import { exportSaleReceiptPDF, formatCOP, formatDateTime } from '../utils/exportUtils';
import { Pagination } from './Pagination';
import { LocationPill } from './TableBadges';

const POS_PAGE_SIZE = 9;

export const PosView: React.FC = () => {
  const {
    store,
    completeSale,
    processReturn,
    createClient,
    arduinoLocateProduct,
    addToast,
  } = useStocky();

  const barcodeInputRef = useRef<HTMLInputElement>(null);

  const [barcodeInput, setBarcodeInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [page, setPage] = useState(1);

  const [cart, setCart] = useState<SaleItem[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>(store.clients[0]?.id ?? 'cli-final');
  const [globalDiscountPercent, setGlobalDiscountPercent] = useState<number>(0);
  const [mobilePane, setMobilePane] = useState<'products' | 'ticket'>('products');

  // Checkout Modal
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo');
  const [amountReceived, setAmountReceived] = useState<string>('');

  // Thermal Ticket Modal
  const [completedSale, setCompletedSale] = useState<Sale | null>(null);
  const [ticketWidth, setTicketWidth] = useState<'58mm' | '80mm'>('80mm');

  // Return Modal
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnSearch, setReturnSearch] = useState('');
  const [selectedSaleForReturn, setSelectedSaleForReturn] = useState<Sale | null>(null);
  const [returnItemIds, setReturnItemIds] = useState<string[]>([]);
  const [returnReason, setReturnReason] = useState('Producto en mal estado o cambio');
  const [returnErr, setReturnErr] = useState('');

  // Quick Client Modal
  const [showQuickClientModal, setShowQuickClientModal] = useState(false);
  const [qcName, setQcName] = useState('');
  const [qcDoc, setQcDoc] = useState('');
  const [qcPhone, setQcPhone] = useState('');
  const [qcError, setQcError] = useState('');

  useEffect(() => {
    barcodeInputRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        barcodeInputRef.current?.focus();
        barcodeInputRef.current?.select();
      } else if (e.key === 'F4') {
        e.preventDefault();
        if (cart.length > 0 && !showCheckoutModal && !completedSale) {
          setAmountReceived(String(cartSummary.total));
          setShowCheckoutModal(true);
        }
      } else if (e.key === 'Escape') {
        setShowCheckoutModal(false);
        setShowReturnModal(false);
        setShowQuickClientModal(false);
        setCompletedSale(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  const activeProducts = useMemo(
    () => store.products.filter((p) => p.active),
    [store.products]
  );

  const filteredProducts = useMemo(() => {
    return activeProducts.filter((p) => {
      const catOk = selectedCategory === 'Todas' || p.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.includes(q);
      return catOk && qOk;
    });
  }, [activeProducts, selectedCategory, searchQuery]);

  const pagedProducts = useMemo(() => {
    const start = (page - 1) * POS_PAGE_SIZE;
    return filteredProducts.slice(start, start + POS_PAGE_SIZE);
  }, [filteredProducts, page]);

  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      addToast({
        type: 'error',
        title: 'Producto agotado',
        description: `${product.name} tiene 0 unidades disponibles.`,
      });
      return;
    }

    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        if (existing.quantity + 1 > product.stock) {
          addToast({
            type: 'warning',
            title: 'Límite de stock alcanzado',
            description: `Solo hay ${product.stock} unidades de ${product.name}.`,
          });
          return prev;
        }
        return prev.map((i) =>
          i.productId === product.id
            ? {
                ...i,
                quantity: i.quantity + 1,
                subtotal: Math.round(
                  product.salePrice * (i.quantity + 1) * (1 - i.discountPercent / 100)
                ),
              }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          quantity: 1,
          unitPrice: product.salePrice,
          discountPercent: 0,
          taxRate: product.taxRate,
          subtotal: product.salePrice,
        },
      ];
    });
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcodeInput.trim();
    if (!code) return;
    const match = activeProducts.find(
      (p) => p.barcode === code || p.sku.toLowerCase() === code.toLowerCase()
    );
    if (match) {
      addToCart(match);
      setBarcodeInput('');
      addToast({
        type: 'success',
        title: `Escaneado: ${match.sku}`,
        description: match.name,
      });
    } else {
      addToast({
        type: 'error',
        title: 'Código no encontrado',
        description: `No existe producto activo con código "${code}".`,
      });
    }
  };

  const simulateRandomScan = () => {
    const available = activeProducts.filter((p) => p.stock > 0);
    if (available.length === 0) return;
    const sample = available[Math.floor(Math.random() * available.length)];
    setBarcodeInput(sample.barcode);
    addToCart(sample);
    setTimeout(() => {
      setBarcodeInput('');
      barcodeInputRef.current?.focus();
    }, 300);
  };

  const updateQuantity = (productId: string, delta: number) => {
    const prod = activeProducts.find((p) => p.id === productId);
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          if (prod && nextQty > prod.stock) {
            addToast({ type: 'warning', title: `Stock máximo: ${prod.stock}` });
            return item;
          }
          return {
            ...item,
            quantity: nextQty,
            subtotal: Math.round(item.unitPrice * nextQty * (1 - item.discountPercent / 100)),
          };
        })
        .filter((x): x is SaleItem => x !== null)
    );
  };

  const updateLineDiscount = (productId: string, discountPct: number) => {
    const safe = Math.min(50, Math.max(0, discountPct));
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId
          ? {
              ...item,
              discountPercent: safe,
              subtotal: Math.round(item.unitPrice * item.quantity * (1 - safe / 100)),
            }
          : item
      )
    );
  };

  const cartSummary = useMemo(() => {
    const gross = cart.reduce((acc, item) => acc + item.subtotal, 0);
    const globalDisc = Math.round(gross * (globalDiscountPercent / 100));
    const total = Math.max(0, gross - globalDisc);
    let tax = 0;
    cart.forEach((item) => {
      const prop = gross > 0 ? item.subtotal / gross : 0;
      const net = total * prop;
      const base = net / (1 + item.taxRate / 100);
      tax += Math.round(net - base);
    });
    const subtotal = total - tax;
    return { gross, globalDisc, subtotal, tax, total };
  }, [cart, globalDiscountPercent]);

  const parsedReceived = Number(amountReceived.replace(/\D/g, '')) || 0;
  const computedChange =
    paymentMethod === 'efectivo' ? Math.max(0, parsedReceived - cartSummary.total) : 0;

  const handleConfirmCheckout = () => {
    if (paymentMethod === 'efectivo' && parsedReceived < cartSummary.total) {
      addToast({
        type: 'error',
        title: 'Monto recibido insuficiente',
        description: `Faltan ${formatCOP(cartSummary.total - parsedReceived)} para cubrir el total.`,
      });
      return;
    }

    const sale = completeSale({
      clientId: selectedClientId,
      items: cart,
      globalDiscountPercent,
      paymentMethod,
      amountReceived: paymentMethod === 'efectivo' ? parsedReceived : cartSummary.total,
    });

    if (sale) {
      setShowCheckoutModal(false);
      setCompletedSale(sale);
      setCart([]);
      setGlobalDiscountPercent(0);
      setAmountReceived('');
    }
  };

  const handleCreateQuickClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qcName.trim() || !qcDoc.trim()) {
      setQcError('Completa los campos obligatorios (*).');
      return;
    }
    const created = createClient({
      name: qcName.trim(),
      documentId: qcDoc.trim(),
      phone: qcPhone.trim() || 'N/A',
      email: '',
      address: 'Cliente POS',
    });
    setSelectedClientId(created.id);
    setShowQuickClientModal(false);
    setQcName('');
    setQcDoc('');
    setQcPhone('');
    setQcError('');
  };

  const matchingReturnSales = useMemo(() => {
    const q = returnSearch.trim().toLowerCase();
    return store.sales.filter(
      (s) =>
        s.status !== 'anulada' &&
        (!q ||
          s.invoiceNumber.toLowerCase().includes(q) ||
          s.clientName.toLowerCase().includes(q))
    );
  }, [store.sales, returnSearch]);

  const handleConfirmReturn = () => {
    if (!selectedSaleForReturn || returnItemIds.length === 0 || !returnReason.trim()) {
      setReturnErr('Selecciona artículos y escribe el motivo obligatorio (*).');
      return;
    }
    processReturn(selectedSaleForReturn.id, returnItemIds, returnReason);
    setShowReturnModal(false);
    setSelectedSaleForReturn(null);
    setReturnItemIds([]);
    setReturnErr('');
  };

  return (
    <div className="space-y-4">
      {/* Top POS Bar */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3.5 sm:p-4 space-y-2.5">
        <div className="flex flex-col md:flex-row md:items-center gap-2">
          <form onSubmit={handleBarcodeSubmit} className="flex-1 min-w-0 flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Barcode className="h-4 w-4 text-violet-600 dark:text-violet-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={barcodeInputRef}
                type="text"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder="Código de barras o SKU (Enter)..."
                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 pl-9 pr-3 py-2 text-xs sm:text-sm font-mono focus:border-violet-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-violet-600 hover:bg-violet-700 active:bg-violet-800 text-white px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              Agregar
            </button>
          </form>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={simulateRandomScan}
              className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-semibold hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-950/40 hover:text-violet-700 dark:hover:text-violet-300 active:bg-violet-100 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              Simular Escáner
            </button>
            <button
              type="button"
              onClick={() => setShowReturnModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-semibold hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-950/40 hover:text-violet-700 dark:hover:text-violet-300 active:bg-violet-100 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
              <span>Devoluciones</span>
            </button>
          </div>
        </div>

        {/* Discreet Shortcuts Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-neutral-100 dark:border-neutral-800 text-[11px] text-neutral-500 dark:text-neutral-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-neutral-700 dark:text-neutral-200">
                F2
              </kbd>
              <span>Escanear</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-neutral-700 dark:text-neutral-200">
                F4
              </kbd>
              <span>Cobrar</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-neutral-700 dark:text-neutral-200">
                Esc
              </kbd>
              <span>Cerrar ventana</span>
            </span>
          </div>
          <span className="font-mono tabular-nums">
            {filteredProducts.length} productos activos
          </span>
        </div>
      </div>

      {/* Mobile & Tablet Switcher: Productos vs Ticket */}
      <div className="lg:hidden flex items-center justify-between gap-2 rounded-xl border border-violet-200/80 dark:border-violet-900/50 bg-white dark:bg-neutral-900 p-1.5">
        <button
          type="button"
          onClick={() => setMobilePane('products')}
          className={`flex-1 rounded-lg py-2 px-3 text-xs font-semibold transition-colors cursor-pointer ${
            mobilePane === 'products'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'text-neutral-600 dark:text-neutral-300 hover:bg-violet-50 dark:hover:bg-violet-950/30'
          }`}
        >
          Productos ({filteredProducts.length})
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('ticket')}
          className={`flex-1 rounded-lg py-2 px-3 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
            mobilePane === 'ticket'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'text-neutral-600 dark:text-neutral-300 hover:bg-violet-50 dark:hover:bg-violet-950/30'
          }`}
        >
          <span>Ticket ({cart.reduce((a, b) => a + b.quantity, 0)})</span>
          {cart.length > 0 && (
            <span
              className={`font-mono text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded ${
                mobilePane === 'ticket'
                  ? 'bg-white/20 text-white'
                  : 'bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300'
              }`}
            >
              {formatCOP(cartSummary.total)}
            </span>
          )}
        </button>
      </div>

      {/* Split Screen */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
        <section
          className={`lg:col-span-7 space-y-3.5 min-w-0 ${
            mobilePane === 'products' ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Search + Category Dropdown (No horizontal overflow) */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar producto por nombre, SKU o código..."
                className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 pl-9 pr-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
              />
            </div>

            <div className="relative sm:w-60 shrink-0">
              <Filter className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setPage(1);
                }}
                aria-label="Filtrar por categoría"
                className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 pl-8 pr-3 py-2 text-xs sm:text-sm font-medium text-neutral-800 dark:text-neutral-100 focus:border-violet-600 focus:outline-none cursor-pointer"
              >
                <option value="Todas">Todas las categorías</option>
                {store.categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {pagedProducts.length === 0 ? (
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 text-center space-y-2">
              <ShoppingBag className="h-8 w-8 text-neutral-400 mx-auto" />
              <p className="font-semibold text-sm">Sin productos coincidentes</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('Todas');
                  setPage(1);
                }}
                className="rounded-lg bg-violet-600 hover:bg-violet-700 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer transition-colors"
              >
                Mostrar todos
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {pagedProducts.map((product) => {
                  const out = product.stock <= 0;
                  const low = product.stock > 0 && product.stock <= product.minStock;
                  const hasLocation =
                    product.location.aisle &&
                    product.location.aisle !== 'SIN' &&
                    product.location.shelf &&
                    product.location.level;
                  const coord = hasLocation
                    ? `${product.location.aisle}-${product.location.shelf}-${product.location.level}`
                    : 'Sin ubic.';

                  return (
                    <div
                      key={product.id}
                      className={`rounded-xl border bg-white dark:bg-neutral-900 p-3.5 flex flex-col justify-between gap-2.5 transition-colors ${
                        out
                          ? 'border-neutral-200 dark:border-neutral-800 opacity-65'
                          : 'border-neutral-200 dark:border-neutral-800 hover:border-violet-500'
                      }`}
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center justify-between gap-1.5 min-w-0">
                          <span className="font-mono text-[11px] font-bold text-violet-700 dark:text-violet-300 truncate">
                            {product.sku}
                          </span>
                          <div className="shrink-0">
                            <LocationPill coord={coord} />
                          </div>
                        </div>

                        <h3 className="text-xs font-semibold text-neutral-950 dark:text-white leading-4 h-8 overflow-hidden line-clamp-2">
                          {product.name}
                        </h3>

                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                          Stock:{' '}
                          <span
                            className={`font-mono font-bold tabular-nums ${
                              out
                                ? 'text-red-600 dark:text-red-400'
                                : low
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {product.stock} {product.unit}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                        <span className="font-display text-[13px] font-bold tabular-nums whitespace-nowrap shrink-0 text-neutral-950 dark:text-white">
                          {formatCOP(product.salePrice)}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => arduinoLocateProduct(product)}
                            className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-950/40 hover:text-violet-600 active:bg-violet-100 cursor-pointer transition-colors shrink-0"
                            title={`Encender LED en ${coord}`}
                            aria-label={`Encender LED para ${product.name}`}
                          >
                            <Cpu className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={out}
                            onClick={() => addToCart(product)}
                            className="h-7 inline-flex items-center justify-center gap-1 rounded-lg bg-violet-600 hover:bg-violet-700 active:bg-violet-800 disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-500 disabled:cursor-not-allowed px-2 text-[11px] font-semibold text-white cursor-pointer transition-colors whitespace-nowrap shrink-0"
                          >
                            <Plus className="h-3 w-3 shrink-0" />
                            <span>{out ? 'Agotado' : 'Añadir'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <Pagination
                page={page}
                pageSize={POS_PAGE_SIZE}
                totalItems={filteredProducts.length}
                onPageChange={setPage}
              />
            </>
          )}
        </section>

        {/* Right: Active Cart with Sticky Viewport Fit */}
        <aside
          className={`lg:col-span-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 sm:p-5 flex-col gap-3.5 lg:sticky lg:top-[4.25rem] lg:max-h-[calc(100vh-5.5rem)] ${
            mobilePane === 'ticket' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="shrink-0 flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
            <div>
              <h3 className="font-display font-bold text-base">Ticket Actual</h3>
              <p className="text-xs text-neutral-500 tabular-nums">
                {cart.reduce((a, b) => a + b.quantity, 0)} artículos en carrito
              </p>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-xs font-semibold text-red-600 hover:text-red-700 hover:underline cursor-pointer transition-colors"
              >
                Vaciar
              </button>
            )}
          </div>

          <div className="shrink-0 flex items-center gap-2">
            <select
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              aria-label="Seleccionar cliente"
              className="flex-1 min-w-0 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-1.5 text-xs font-medium focus:border-violet-600 focus:outline-none cursor-pointer"
            >
              {store.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.documentId})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                setQcError('');
                setShowQuickClientModal(true);
              }}
              className="rounded-lg border border-neutral-300 dark:border-neutral-700 p-2 hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-950/40 cursor-pointer transition-colors shrink-0"
              title="Registrar nuevo cliente rápido"
              aria-label="Registrar nuevo cliente rápido"
            >
              <UserPlus className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            </button>
          </div>

          {cart.length === 0 ? (
            <div className="flex-1 min-h-[120px] flex flex-col items-center justify-center py-6 px-4 text-center space-y-1.5 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl">
              <ShoppingBag className="h-7 w-7 text-neutral-400 mx-auto" />
              <p className="text-xs font-semibold">Caja lista para facturar</p>
              <p className="text-[11px] text-neutral-500">
                Escanea un código o añade productos desde la izquierda.
              </p>
            </div>
          ) : (
            <div className="flex-1 min-h-[120px] max-h-[260px] lg:max-h-none divide-y divide-neutral-200 dark:divide-neutral-800 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.productId} className="py-2 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold leading-snug line-clamp-1">{item.name}</p>
                      <p className="text-[11px] text-neutral-500 font-mono tabular-nums">
                        {formatCOP(item.unitPrice)} c/u · IVA {item.taxRate}%
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCart((p) => p.filter((x) => x.productId !== item.productId))}
                      className="text-neutral-400 hover:text-red-600 p-1 cursor-pointer transition-colors shrink-0"
                      aria-label={`Quitar ${item.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center rounded-lg border border-neutral-200 dark:border-neutral-700">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, -1)}
                        className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer transition-colors"
                        aria-label="Disminuir cantidad"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-2.5 text-xs font-mono font-bold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, 1)}
                        className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer transition-colors"
                        aria-label="Aumentar cantidad"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <label className="text-[11px] text-neutral-500">Desc.%</label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={item.discountPercent}
                        onChange={(e) => updateLineDiscount(item.productId, Number(e.target.value))}
                        className="w-12 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 px-1.5 py-0.5 text-xs font-mono text-right tabular-nums"
                      />
                    </div>

                    <span className="font-mono text-xs font-bold tabular-nums">
                      {formatCOP(item.subtotal)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="shrink-0 mt-auto pt-2.5 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-neutral-600 dark:text-neutral-400">Descuento (%)</span>
                <div className="flex items-center gap-2">
                  {cartSummary.globalDisc > 0 && (
                    <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 tabular-nums">
                      -{formatCOP(cartSummary.globalDisc)}
                    </span>
                  )}
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={globalDiscountPercent}
                    onChange={(e) =>
                      setGlobalDiscountPercent(Math.min(40, Math.max(0, Number(e.target.value))))
                    }
                    className="w-14 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-2 py-0.5 text-right font-mono tabular-nums"
                  />
                </div>
              </div>
              <div className="flex justify-between text-neutral-500">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatCOP(cartSummary.subtotal)}</span>
              </div>
              <div className="flex justify-between text-neutral-500">
                <span>IVA</span>
                <span className="font-mono tabular-nums">{formatCOP(cartSummary.tax)}</span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-neutral-200 dark:border-neutral-800">
                <span className="font-display text-sm font-bold">Total a Pagar</span>
                <span className="font-display text-2xl font-bold text-violet-600 dark:text-violet-400 tabular-nums">
                  {formatCOP(cartSummary.total)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => {
                setAmountReceived(String(cartSummary.total));
                setShowCheckoutModal(true);
              }}
              className="w-full rounded-xl bg-violet-600 hover:bg-violet-700 active:bg-violet-800 disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-500 disabled:cursor-not-allowed py-3 text-sm font-bold text-white cursor-pointer transition-colors shadow-xs"
            >
              Cobrar (F4)
            </button>
          </div>
        </aside>
      </div>

      {/* Persistent Mobile & Tablet Cobrar (F4) Bar */}
      <div className="lg:hidden sticky bottom-2 z-20 rounded-xl border border-violet-300 dark:border-violet-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur px-3.5 py-2.5 shadow-lg flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setMobilePane((p) => (p === 'products' ? 'ticket' : 'products'))}
          className="text-left min-w-0 cursor-pointer"
        >
          <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            {cart.reduce((a, b) => a + b.quantity, 0)} ítem(s) ·{' '}
            <span className="text-violet-600 dark:text-violet-400 font-semibold">
              {mobilePane === 'products' ? 'Ver Ticket' : 'Ver Productos'}
            </span>
          </p>
          <p className="font-display text-base font-bold text-neutral-950 dark:text-white tabular-nums truncate">
            {formatCOP(cartSummary.total)}
          </p>
        </button>

        <button
          type="button"
          disabled={cart.length === 0}
          onClick={() => {
            setAmountReceived(String(cartSummary.total));
            setShowCheckoutModal(true);
          }}
          className="rounded-xl bg-violet-600 hover:bg-violet-700 active:bg-violet-800 disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-500 disabled:cursor-not-allowed px-4 py-2.5 text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          Cobrar (F4)
        </button>
      </div>

      {/* Checkout Modal */}
      {showCheckoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <div>
                <h3 className="font-display text-lg font-bold">Confirmar Cobro</h3>
                <p className="text-xs text-neutral-500">Descuenta stock automáticamente.</p>
              </div>
              <button type="button" onClick={() => setShowCheckoutModal(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl bg-violet-50 dark:bg-violet-950/30 p-3.5 flex items-center justify-between border border-violet-200 dark:border-violet-900">
              <span className="text-sm font-semibold">Total Venta</span>
              <span className="font-display text-2xl font-bold text-violet-700 dark:text-violet-300 tabular-nums">
                {formatCOP(cartSummary.total)}
              </span>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold">
                Método de pago <span className="text-red-600 font-bold">*</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'efectivo' as const, label: 'Efectivo', icon: Banknote },
                  { id: 'tarjeta' as const, label: 'Tarjeta', icon: CreditCard },
                  { id: 'transferencia' as const, label: 'Transfer.', icon: Smartphone },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = paymentMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 px-2 text-xs font-semibold ${
                        active
                          ? 'border-violet-600 bg-violet-50 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300'
                          : 'border-neutral-200 dark:border-neutral-800'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {paymentMethod === 'efectivo' && (
              <div className="space-y-2">
                <label className="block text-xs font-semibold">
                  Efectivo recibido <span className="text-red-600 font-bold">*</span>
                </label>
                <input
                  type="number"
                  value={amountReceived}
                  onChange={(e) => setAmountReceived(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-lg font-mono font-bold tabular-nums focus:border-violet-600 focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAmountReceived(String(cartSummary.total))}
                    className="rounded-md border border-neutral-200 dark:border-neutral-700 px-2.5 py-1 text-xs font-semibold hover:border-violet-500"
                  >
                    Exacto
                  </button>
                  {[10000, 20000, 50000, 100000].map((bill) => (
                    <button
                      key={bill}
                      type="button"
                      onClick={() => setAmountReceived(String(bill))}
                      className="rounded-md border border-neutral-200 dark:border-neutral-700 px-2.5 py-1 text-xs font-mono font-semibold hover:border-violet-500"
                    >
                      {formatCOP(bill)}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-1 text-sm">
                  <span className="text-neutral-600 dark:text-neutral-400">Cambio / Devuelta:</span>
                  <span className="font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatCOP(computedChange)}
                  </span>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCheckoutModal(false)}
                className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmCheckout}
                className="rounded-lg bg-violet-600 hover:bg-violet-700 px-5 py-2 text-xs font-bold text-white"
              >
                Confirmar Venta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Thermal Ticket Modal */}
      {completedSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <h3 className="font-display font-bold text-base">Comprobante Emitido</h3>
              </div>
              <div className="flex items-center gap-1.5">
                {(['58mm', '80mm'] as const).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setTicketWidth(w)}
                    className={`rounded px-2.5 py-1 text-xs font-mono font-semibold ${
                      ticketWidth === w
                        ? 'bg-violet-600 text-white'
                        : 'border border-neutral-300 dark:border-neutral-700'
                    }`}
                  >
                    {w}
                  </button>
                ))}
                <button type="button" onClick={() => setCompletedSale(null)} className="ml-1 p-1">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex justify-center bg-neutral-100 dark:bg-neutral-950 p-4 rounded-xl">
              <div
                id="thermal-receipt-print"
                className={`bg-white text-black font-mono text-[11px] leading-tight p-4 border border-neutral-300 shadow-sm ${
                  ticketWidth === '58mm' ? 'w-[220px]' : 'w-[300px]'
                }`}
              >
                <div className="text-center border-b border-dashed border-neutral-400 pb-2 mb-2">
                  <p className="font-bold text-xs uppercase">{store.businessName}</p>
                  <p>NIT: {store.businessNit}</p>
                  <p>{store.businessAddress}</p>
                </div>
                <div className="border-b border-dashed border-neutral-400 pb-2 mb-2 space-y-0.5">
                  <p>
                    <strong>Factura:</strong> {completedSale.invoiceNumber}
                  </p>
                  <p>Fecha: {formatDateTime(completedSale.date)}</p>
                  <p>Cliente: {completedSale.clientName}</p>
                </div>
                <div className="border-b border-dashed border-neutral-400 pb-2 mb-2 space-y-1">
                  {completedSale.items.map((item) => (
                    <div key={item.productId}>
                      <p className="font-semibold truncate">{item.name}</p>
                      <div className="flex justify-between tabular-nums">
                        <span>
                          {item.quantity} x {formatCOP(item.unitPrice)}
                        </span>
                        <span>{formatCOP(item.subtotal)}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="space-y-0.5 tabular-nums">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>{formatCOP(completedSale.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>IVA:</span>
                    <span>{formatCOP(completedSale.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-xs pt-1 border-t border-neutral-300">
                    <span>TOTAL:</span>
                    <span>{formatCOP(completedSale.total)}</span>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span>Cambio:</span>
                    <span>{formatCOP(completedSale.changeAmount)}</span>
                  </div>
                </div>
                <p className="mt-3 pt-2 border-t border-dashed border-neutral-400 text-center text-[10px]">
                  ¡Gracias por su compra! · Stocky POS
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  exportSaleReceiptPDF(completedSale, store);
                  addToast({
                    type: 'success',
                    title: `Comprobante ${completedSale.invoiceNumber} PDF descargado`,
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-violet-300 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/40 px-3.5 py-2 text-xs font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-100"
              >
                <FileText className="h-4 w-4" />
                <span>Descargar PDF</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 px-4 py-2 text-xs font-semibold text-white"
              >
                <Printer className="h-4 w-4" />
                <span>Imprimir ({ticketWidth})</span>
              </button>
              <button
                type="button"
                onClick={() => setCompletedSale(null)}
                className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-xs font-semibold"
              >
                Nueva Venta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Returns Modal */}
      {showReturnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-xl rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="font-display text-lg font-bold">Devoluciones y Reingreso a Stock</h3>
              <button type="button" onClick={() => setShowReturnModal(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <input
              type="text"
              value={returnSearch}
              onChange={(e) => setReturnSearch(e.target.value)}
              placeholder="Buscar factura (ej. POS-001042) o cliente..."
              className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
            />

            {!selectedSaleForReturn ? (
              <div className="divide-y divide-neutral-200 dark:divide-neutral-800 max-h-60 overflow-y-auto border border-neutral-200 dark:border-neutral-800 rounded-xl">
                {matchingReturnSales.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedSaleForReturn(s);
                      setReturnItemIds([]);
                      setReturnErr('');
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs font-mono font-bold">{s.invoiceNumber}</p>
                      <p className="text-xs text-neutral-500">
                        {s.clientName} · {formatDateTime(s.date)}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums">
                      {formatCOP(s.total)}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between bg-neutral-100 dark:bg-neutral-950 rounded-lg px-3 py-2 text-xs">
                  <span className="font-mono font-bold">
                    {selectedSaleForReturn.invoiceNumber} · {selectedSaleForReturn.clientName}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedSaleForReturn(null)}
                    className="font-semibold text-violet-600 hover:underline"
                  >
                    Cambiar factura
                  </button>
                </div>

                <div className="space-y-1.5">
                  {selectedSaleForReturn.items.map((item) => {
                    const already = selectedSaleForReturn.returnedItemIds?.includes(item.productId);
                    const checked = returnItemIds.includes(item.productId);
                    return (
                      <label
                        key={item.productId}
                        className="flex items-center justify-between rounded-lg border border-neutral-200 dark:border-neutral-800 p-2.5 text-xs cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            disabled={already}
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) setReturnItemIds((p) => [...p, item.productId]);
                              else setReturnItemIds((p) => p.filter((x) => x !== item.productId));
                            }}
                          />
                          <span className="font-semibold">{item.name}</span>
                        </div>
                        <span className="font-mono tabular-nums">{item.quantity} uds</span>
                      </label>
                    );
                  })}
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Motivo de devolución <span className="text-red-600 font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    value={returnReason}
                    onChange={(e) => setReturnReason(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-xs"
                  />
                </div>

                {returnErr && <p className="text-xs text-red-600">{returnErr}</p>}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReturnModal(false)}
                    className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3.5 py-2 text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmReturn}
                    className="rounded-lg bg-violet-600 hover:bg-violet-700 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Procesar Devolución
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Client Modal */}
      {showQuickClientModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">Cliente Rápido</h3>
              <button type="button" onClick={() => setShowQuickClientModal(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateQuickClient} className="space-y-3" noValidate>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Nombre / Razón social <span className="text-red-600 font-bold">*</span>
                </label>
                <input
                  type="text"
                  value={qcName}
                  onChange={(e) => setQcName(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Cédula / NIT <span className="text-red-600 font-bold">*</span>
                </label>
                <input
                  type="text"
                  value={qcDoc}
                  onChange={(e) => setQcDoc(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Teléfono</label>
                <input
                  type="tel"
                  value={qcPhone}
                  onChange={(e) => setQcPhone(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                />
              </div>
              {qcError && <p className="text-xs text-red-600">{qcError}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowQuickClientModal(false)}
                  className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-violet-600 hover:bg-violet-700 px-4 py-2 text-xs font-semibold text-white"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
