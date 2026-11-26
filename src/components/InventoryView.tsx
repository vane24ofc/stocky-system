import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpDown,
  ArrowUpRight,
  Boxes,
  Check,
  Cpu,
  Edit3,
  Eye,
  FileText,
  FolderPlus,
  Plus,
  Power,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useStocky } from '../context/StockyContext';
import { KardexEntry, KardexMovementType, Product } from '../types';
import {
  exportInventoryPDF,
  exportKardexPDF,
  formatCOP,
  formatDateTime,
} from '../utils/exportUtils';
import { DetailDrawer } from './DetailDrawer';
import { IllusInventory } from './IllustratedIcons';
import { Pagination } from './Pagination';
import {
  CategoryPill,
  LocationPill,
  StatusPill,
  StockSemaphorePill,
  TABLE_BODY_ROW_CLASS,
  TABLE_CONTAINER_CLASS,
  TABLE_HEAD_ROW_CLASS,
} from './TableBadges';

const PAGE_SIZE = 7;

const Req = () => (
  <span className="text-red-600 dark:text-red-400 font-bold ml-0.5">*</span>
);

export const InventoryView: React.FC = () => {
  const {
    store,
    createProduct,
    updateProduct,
    toggleProductActive,
    deleteProduct,
    registerKardexMovement,
    addCategory,
    arduinoLocateProduct,
    addToast,
  } = useStocky();

  const [activeTab, setActiveTab] = useState<'catalog' | 'kardex'>('catalog');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('Todas');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'stock' | 'salePrice'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [catalogPage, setCatalogPage] = useState(1);
  const [kardexPage, setKardexPage] = useState(1);

  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [inlinePriceValue, setInlinePriceValue] = useState<string>('');

  // Product Modal
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pSku, setPSku] = useState('');
  const [pBarcode, setPBarcode] = useState('');
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState(store.categories[0] ?? 'Minimercado y Abarrotes');
  const [pUnit, setPUnit] = useState('Unidad');
  const [pCost, setPCost] = useState('0');
  const [pPrice, setPPrice] = useState('0');
  const [pTax, setPTax] = useState('19');
  const [pStock, setPStock] = useState('0');
  const [pMinStock, setPMinStock] = useState('5');
  const [pSupplierId, setPSupplierId] = useState(store.suppliers[0]?.id ?? 'sup-1');
  const [pAisle, setPAisle] = useState('P1');
  const [pShelf, setPShelf] = useState('E1');
  const [pLevel, setPLevel] = useState('N1');
  const [pPin, setPPin] = useState('14');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Kardex Modal
  const [showKardexModal, setShowKardexModal] = useState(false);
  const [kProdId, setKProdId] = useState(store.products[0]?.id ?? '');
  const [kType, setKType] = useState<KardexMovementType>('entrada');
  const [kQty, setKQty] = useState('10');
  const [kRef, setKRef] = useState('');
  const [kNote, setKNote] = useState('');
  const [kError, setKError] = useState('');

  // Category Modal
  const [showCatModal, setShowCatModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [catError, setCatError] = useState('');

  const [confirmDeleteProd, setConfirmDeleteProd] = useState<Product | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [detailKardexEntry, setDetailKardexEntry] = useState<KardexEntry | null>(null);

  const detailKardex = useMemo(() => {
    if (!detailProduct) return [];
    return store.kardex.filter((k) => k.productId === detailProduct.id).slice(0, 6);
  }, [detailProduct, store.kardex]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = store.products.filter((p) => {
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.includes(q);
      const matchCat = catFilter === 'Todas' || p.category === catFilter;
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && p.active) ||
        (statusFilter === 'inactive' && !p.active);
      return matchQ && matchCat && matchStatus;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortBy === 'stock') cmp = a.stock - b.stock;
      else cmp = a.salePrice - b.salePrice;
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [store.products, search, catFilter, statusFilter, sortBy, sortDir]);

  const pagedProducts = filteredProducts.slice(
    (catalogPage - 1) * PAGE_SIZE,
    catalogPage * PAGE_SIZE
  );

  const filteredKardex = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.kardex.filter(
      (k) =>
        !q ||
        k.productName.toLowerCase().includes(q) ||
        k.sku.toLowerCase().includes(q) ||
        k.reference.toLowerCase().includes(q)
    );
  }, [store.kardex, search]);

  const pagedKardex = filteredKardex.slice(
    (kardexPage - 1) * PAGE_SIZE,
    kardexPage * PAGE_SIZE
  );

  const toggleSort = (col: 'name' | 'stock' | 'salePrice') => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setPSku(`SKU-${String(store.products.length + 1).padStart(3, '0')}`);
    setPBarcode(`770200${String(1000000 + Math.floor(Math.random() * 8999999))}`);
    setPName('');
    setPCategory(store.categories[0] ?? 'Minimercado y Abarrotes');
    setPUnit('Unidad');
    setPCost('');
    setPPrice('');
    setPTax('19');
    setPStock('10');
    setPMinStock('5');
    setPSupplierId(store.suppliers[0]?.id ?? 'sup-1');
    setPAisle('P1');
    setPShelf('E1');
    setPLevel('N1');
    setPPin(String(2 + (store.products.length % 14)));
    setFormErrors({});
    setShowProductModal(true);
  };

  const openEditModal = (prod: Product) => {
    setEditingProduct(prod);
    setPSku(prod.sku);
    setPBarcode(prod.barcode);
    setPName(prod.name);
    setPCategory(prod.category);
    setPUnit(prod.unit);
    setPCost(String(prod.costPrice));
    setPPrice(String(prod.salePrice));
    setPTax(String(prod.taxRate));
    setPStock(String(prod.stock));
    setPMinStock(String(prod.minStock));
    setPSupplierId(prod.supplierId);
    setPAisle(prod.location.aisle);
    setPShelf(prod.location.shelf);
    setPLevel(prod.location.level);
    setPPin(String(prod.location.ledPin));
    setFormErrors({});
    setShowProductModal(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!pSku.trim()) errs.sku = 'El código SKU es obligatorio.';
    if (!pName.trim()) errs.name = 'El nombre del producto es obligatorio.';
    if (!pBarcode.trim()) errs.barcode = 'El código de barras es obligatorio.';
    if (Number(pPrice) <= 0) errs.price = 'El precio de venta debe ser mayor a 0.';
    if (Number(pCost) < 0 || pCost === '') errs.cost = 'Costo obligatorio.';
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload = {
      sku: pSku.trim().toUpperCase(),
      barcode: pBarcode.trim(),
      name: pName.trim(),
      category: pCategory,
      unit: pUnit.trim() || 'Unidad',
      costPrice: Number(pCost) || 0,
      salePrice: Number(pPrice) || 0,
      taxRate: Number(pTax) || 0,
      stock: Math.max(0, Math.round(Number(pStock) || 0)),
      minStock: Math.max(0, Math.round(Number(pMinStock) || 0)),
      active: editingProduct ? editingProduct.active : true,
      supplierId: pSupplierId,
      location: {
        aisle: pAisle,
        shelf: pShelf,
        level: pLevel,
        ledPin: Number(pPin) || 2,
        ledColor: editingProduct?.location.ledColor ?? 'orange',
      },
    };

    if (editingProduct) updateProduct(editingProduct.id, payload);
    else createProduct(payload);
    setShowProductModal(false);
  };

  const handleSaveKardex = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(kQty);
    if (!kProdId || qty <= 0 || !kRef.trim()) {
      setKError('Completa todos los campos obligatorios (*) con cantidad válida.');
      return;
    }
    registerKardexMovement(kProdId, kType, qty, kRef, kNote);
    setShowKardexModal(false);
    setKRef('');
    setKNote('');
    setKError('');
  };

  const handleSaveInlinePrice = (prod: Product) => {
    const val = Number(inlinePriceValue);
    if (val > 0 && val !== prod.salePrice) {
      updateProduct(prod.id, { salePrice: val });
    }
    setEditingPriceId(null);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="inline-flex rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-1 w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'catalog'
                ? 'bg-violet-600 text-white'
                : 'text-neutral-600 dark:text-neutral-300'
            }`}
          >
            Catálogo ({store.products.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('kardex')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'kardex'
                ? 'bg-violet-600 text-white'
                : 'text-neutral-600 dark:text-neutral-300'
            }`}
          >
            Movimientos Kárdex ({store.kardex.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (activeTab === 'catalog') {
                exportInventoryPDF(store);
                addToast({ type: 'success', title: 'PDF de Inventario descargado' });
              } else {
                exportKardexPDF(store);
                addToast({ type: 'success', title: 'PDF de Kárdex descargado' });
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/40 px-3 py-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-950"
          >
            <FileText className="h-4 w-4" />
            <span>{activeTab === 'catalog' ? 'PDF Catálogo' : 'PDF Kárdex'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCatError('');
              setShowCatModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-1.5 text-xs font-semibold hover:border-violet-500"
          >
            <FolderPlus className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            <span>Nueva Categoría</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setKProdId(store.products[0]?.id ?? '');
              setKType('entrada');
              setKError('');
              setShowKardexModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-1.5 text-xs font-semibold hover:border-violet-500"
          >
            <ArrowUpDown className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            <span>Entrada / Salida Kárdex</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            <span>Nuevo Producto</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3.5 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCatalogPage(1);
              setKardexPage(1);
            }}
            placeholder={
              activeTab === 'catalog'
                ? 'Buscar por nombre, SKU o código de barras...'
                : 'Filtrar Kárdex por producto, SKU o referencia...'
            }
            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 pl-9 pr-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
          />
        </div>

        {activeTab === 'catalog' && (
          <div className="flex flex-wrap gap-2">
            <select
              value={catFilter}
              onChange={(e) => {
                setCatFilter(e.target.value);
                setCatalogPage(1);
              }}
              className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 px-3 py-1.5 text-xs font-medium"
            >
              <option value="Todas">Todas las categorías</option>
              {store.categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | 'active' | 'inactive');
                setCatalogPage(1);
              }}
              className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 px-3 py-1.5 text-xs font-medium"
            >
              <option value="all">Todos los estados</option>
              <option value="active">Activos</option>
              <option value="inactive">Inactivos</option>
            </select>
          </div>
        )}
      </div>

      {/* TAB 1: CATALOG (7 rows/page) */}
      {activeTab === 'catalog' ? (
        pagedProducts.length === 0 ? (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-10 text-center space-y-2">
            <Boxes className="h-8 w-8 text-neutral-400 mx-auto" />
            <p className="font-display font-bold text-sm">No se encontraron productos</p>
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Crear Primer Producto
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            <div className={`hidden lg:block ${TABLE_CONTAINER_CLASS}`}>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={TABLE_HEAD_ROW_CLASS}>
                    <th className="py-2.5 px-3">SKU</th>
                    <th className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('name')}
                        className="inline-flex items-center gap-1 hover:text-violet-600"
                      >
                        <span>Producto</span>
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-3">Categoría</th>
                    <th className="py-2.5 px-3">Ubicación</th>
                    <th className="py-2.5 px-3">Estado</th>
                    <th className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('salePrice')}
                        className="inline-flex items-center gap-1 hover:text-violet-600"
                      >
                        <span>P. Venta</span>
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('stock')}
                        className="inline-flex items-center gap-1 hover:text-violet-600"
                      >
                        <span>Semáforo Stock</span>
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200/80 dark:divide-neutral-800 text-xs">
                  {pagedProducts.map((prod) => {
                    const coord = `${prod.location.aisle}-${prod.location.shelf}-${prod.location.level}`;
                    return (
                      <tr
                        key={prod.id}
                        onClick={() => setDetailProduct(prod)}
                        className={`${TABLE_BODY_ROW_CLASS} cursor-pointer ${
                          !prod.active ? 'opacity-60' : ''
                        }`}
                      >
                        <td className="py-2 px-3 font-mono whitespace-nowrap">
                          <span className="font-bold text-violet-700 dark:text-violet-300">
                            {prod.sku}
                          </span>
                        </td>
                        <td className="py-2 px-3 max-w-[210px]">
                          <p className="font-semibold text-neutral-950 dark:text-white truncate">
                            {prod.name}
                          </p>
                          <p className="font-mono text-[10px] text-neutral-500">{prod.barcode}</p>
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <CategoryPill category={prod.category} />
                        </td>
                        <td
                          className="py-2 px-3 whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <LocationPill
                            coord={coord}
                            onClick={() => arduinoLocateProduct(prod)}
                          />
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <StatusPill active={prod.active} />
                        </td>
                        <td
                          className="py-2 px-3 text-right font-mono font-bold tabular-nums whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {editingPriceId === prod.id ? (
                            <div className="inline-flex items-center gap-1">
                              <input
                                type="number"
                                value={inlinePriceValue}
                                onChange={(e) => setInlinePriceValue(e.target.value)}
                                className="w-20 rounded border border-violet-600 bg-white dark:bg-neutral-950 px-1.5 py-0.5 text-right text-xs"
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveInlinePrice(prod)}
                                className="rounded bg-violet-600 p-1 text-white"
                              >
                                <Check className="h-3 w-3" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPriceId(prod.id);
                                setInlinePriceValue(String(prod.salePrice));
                              }}
                              className="inline-flex items-center gap-1 hover:text-violet-600"
                            >
                              <span>{formatCOP(prod.salePrice)}</span>
                              <Edit3 className="h-3 w-3 text-neutral-400" />
                            </button>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right whitespace-nowrap">
                          <StockSemaphorePill stock={prod.stock} minStock={prod.minStock} />
                        </td>
                        <td
                          className="py-2 px-3 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setDetailProduct(prod)}
                              className="rounded-lg p-1 text-violet-600 hover:bg-violet-100 dark:hover:bg-violet-950"
                              title="Ver detalle"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setKProdId(prod.id);
                                setKType('entrada');
                                setKError('');
                                setShowKardexModal(true);
                              }}
                              className="rounded-lg border border-neutral-200 dark:border-neutral-800 px-2 py-1 text-[11px] font-semibold hover:border-violet-500"
                            >
                              ± Stock
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(prod)}
                              className="rounded-lg p-1 text-neutral-500 hover:text-violet-600"
                              title="Editar"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleProductActive(prod.id)}
                              className="rounded-lg p-1 text-neutral-500 hover:text-amber-600"
                              title={prod.active ? 'Desactivar' : 'Activar'}
                            >
                              <Power className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteProd(prod)}
                              className="rounded-lg p-1 text-neutral-500 hover:text-red-600"
                              title="Eliminar"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Tablet & Mobile Cards (Essentials Only, Tap for DetailDrawer) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:hidden">
              {pagedProducts.map((prod) => {
                const coord = `${prod.location.aisle}-${prod.location.shelf}-${prod.location.level}`;
                return (
                  <div
                    key={prod.id}
                    onClick={() => setDetailProduct(prod)}
                    className={`rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-violet-400 p-3.5 space-y-2.5 cursor-pointer transition-colors ${
                      !prod.active ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex justify-between items-center gap-2 text-xs font-mono">
                      <span className="font-bold text-violet-700 dark:text-violet-300 truncate">
                        {prod.sku}
                      </span>
                      <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                        <LocationPill coord={coord} onClick={() => arduinoLocateProduct(prod)} />
                      </div>
                    </div>
                    <p className="font-semibold text-sm text-neutral-950 dark:text-white line-clamp-2 leading-snug">
                      {prod.name}
                    </p>
                    <div className="flex justify-between items-center gap-2 text-xs pt-1 border-t border-neutral-100 dark:border-neutral-800">
                      <span className="font-mono font-bold text-sm sm:text-base tabular-nums">
                        {formatCOP(prod.salePrice)}
                      </span>
                      <StockSemaphorePill stock={prod.stock} minStock={prod.minStock} />
                    </div>
                  </div>
                );
              })}
            </div>

            <Pagination
              page={catalogPage}
              pageSize={PAGE_SIZE}
              totalItems={filteredProducts.length}
              onPageChange={setCatalogPage}
            />
          </div>
        )
      ) : (
        /* TAB 2: KARDEX (7 rows/page) */
        <div className="space-y-3.5">
          <div className={`hidden lg:block ${TABLE_CONTAINER_CLASS}`}>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={TABLE_HEAD_ROW_CLASS}>
                  <th className="py-2.5 px-3">Fecha / Hora</th>
                  <th className="py-2.5 px-3">Producto</th>
                  <th className="py-2.5 px-3">Movimiento</th>
                  <th className="py-2.5 px-3 text-right">Cantidad</th>
                  <th className="py-2.5 px-3 text-right">Saldo Ant. → Nuevo</th>
                  <th className="py-2.5 px-3">Referencia / Responsable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/80 dark:divide-neutral-800 text-xs">
                {pagedKardex.map((k) => {
                  const incoming = k.quantity > 0;
                  return (
                    <tr
                      key={k.id}
                      onClick={() => setDetailKardexEntry(k)}
                      className={`${TABLE_BODY_ROW_CLASS} cursor-pointer`}
                    >
                      <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                        {formatDateTime(k.timestamp)}
                      </td>
                      <td className="py-2.5 px-3">
                        <p className="font-semibold text-neutral-950 dark:text-white truncate max-w-[200px]">
                          {k.productName}
                        </p>
                        <p className="font-mono text-[10px] text-violet-700 dark:text-violet-300">
                          {k.sku}
                        </p>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                            incoming
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                        >
                          {incoming ? (
                            <ArrowDownLeft className="h-3 w-3" />
                          ) : (
                            <ArrowUpRight className="h-3 w-3" />
                          )}
                          {k.type.replace('_', ' ')}
                        </span>
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono font-bold tabular-nums ${
                          incoming
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {incoming ? `+${k.quantity}` : k.quantity}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {k.previousStock} → <strong>{k.newStock}</strong>
                      </td>
                      <td className="py-2.5 px-3">
                        <p className="font-mono font-semibold text-[11px]">{k.reference}</p>
                        <p className="text-[11px] text-neutral-500 truncate max-w-[220px]">
                          {k.userName} · {k.note}
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Tablet & Mobile Cards for Kardex */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:hidden">
            {pagedKardex.map((k) => {
              const incoming = k.quantity > 0;
              return (
                <div
                  key={k.id}
                  onClick={() => setDetailKardexEntry(k)}
                  className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-violet-400 p-3.5 space-y-2.5 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                        incoming
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                      }`}
                    >
                      {incoming ? (
                        <ArrowDownLeft className="h-3 w-3" />
                      ) : (
                        <ArrowUpRight className="h-3 w-3" />
                      )}
                      {k.type.replace('_', ' ')}
                    </span>
                    <span
                      className={`font-mono text-sm font-bold tabular-nums ${
                        incoming
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {incoming ? `+${k.quantity}` : k.quantity}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-neutral-950 dark:text-white truncate">
                      {k.productName}
                    </p>
                    <p className="font-mono text-[11px] text-violet-700 dark:text-violet-300">
                      {k.sku} · Ref: {k.reference}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-neutral-500 pt-1 border-t border-neutral-100 dark:border-neutral-800">
                    <span className="font-mono tabular-nums">{formatDateTime(k.timestamp)}</span>
                    <span className="font-mono font-semibold text-neutral-800 dark:text-neutral-200 tabular-nums">
                      Saldo: {k.newStock}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination
            page={kardexPage}
            pageSize={PAGE_SIZE}
            totalItems={filteredKardex.length}
            onPageChange={setKardexPage}
          />
        </div>
      )}

      {/* Slide-over Product Detail Drawer */}
      <DetailDrawer
        open={!!detailProduct}
        onClose={() => setDetailProduct(null)}
        title={detailProduct?.name ?? ''}
        subtitle={detailProduct ? `SKU ${detailProduct.sku} · EAN ${detailProduct.barcode}` : ''}
        icon={<IllusInventory className="h-6 w-6" />}
        footer={
          detailProduct && (
            <>
              <button
                type="button"
                onClick={() => {
                  toggleProductActive(detailProduct.id);
                  setDetailProduct((prev) => (prev ? { ...prev, active: !prev.active } : null));
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 dark:border-neutral-700 px-2.5 py-1.5 text-xs font-semibold hover:border-amber-500"
              >
                <Power className="h-3.5 w-3.5" />
                <span>{detailProduct.active ? 'Desactivar' : 'Activar'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailProduct;
                  setDetailProduct(null);
                  setConfirmDeleteProd(target);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 dark:border-red-900 px-2.5 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Eliminar</span>
              </button>
              <button
                type="button"
                onClick={() => arduinoLocateProduct(detailProduct)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/40 px-3 py-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300"
              >
                <Cpu className="h-3.5 w-3.5" />
                <span>LED</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailProduct;
                  setDetailProduct(null);
                  setKProdId(target.id);
                  setKType('entrada');
                  setKError('');
                  setShowKardexModal(true);
                }}
                className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-1.5 text-xs font-semibold"
              >
                ± Kárdex
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailProduct;
                  setDetailProduct(null);
                  openEditModal(target);
                }}
                className="rounded-lg bg-violet-600 hover:bg-violet-700 px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                Editar
              </button>
            </>
          )
        }
      >
        {detailProduct && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryPill category={detailProduct.category} />
              <LocationPill
                coord={`${detailProduct.location.aisle}-${detailProduct.location.shelf}-${detailProduct.location.level}`}
                onClick={() => arduinoLocateProduct(detailProduct)}
              />
              <StatusPill active={detailProduct.active} />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <p className="text-[11px] text-neutral-500">Costo Unit.</p>
                <p className="font-mono text-sm font-bold tabular-nums mt-0.5">
                  {formatCOP(detailProduct.costPrice)}
                </p>
              </div>
              <div className="rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-950/30 p-3">
                <p className="text-[11px] text-violet-700 dark:text-violet-300">Precio Venta</p>
                <p className="font-mono text-sm font-bold tabular-nums text-violet-700 dark:text-violet-300 mt-0.5">
                  {formatCOP(detailProduct.salePrice)}
                </p>
              </div>
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <p className="text-[11px] text-neutral-500">Margen</p>
                <p className="font-mono text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {detailProduct.costPrice > 0
                    ? `${Math.round(
                        ((detailProduct.salePrice - detailProduct.costPrice) /
                          detailProduct.costPrice) *
                          100
                      )}%`
                    : '—'}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3.5 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold">Nivel de Existencias</p>
                <p className="text-[11px] text-neutral-500">
                  Stock actual: {detailProduct.stock} {detailProduct.unit} · Mínimo:{' '}
                  {detailProduct.minStock} · Pin Arduino #{detailProduct.location.ledPin}
                </p>
              </div>
              <StockSemaphorePill stock={detailProduct.stock} minStock={detailProduct.minStock} />
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                Últimos movimientos en Kárdex
              </h4>
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-200 dark:divide-neutral-800">
                {detailKardex.length === 0 ? (
                  <p className="p-4 text-xs text-neutral-500">Sin movimientos recientes.</p>
                ) : (
                  detailKardex.map((k) => (
                    <div key={k.id} className="p-2.5 flex items-center justify-between text-xs">
                      <div className="min-w-0 pr-2">
                        <p className="font-semibold uppercase text-[11px]">
                          {k.type.replace('_', ' ')} ·{' '}
                          <span className="font-mono">{k.reference}</span>
                        </p>
                        <p className="text-[11px] text-neutral-500 truncate">
                          {formatDateTime(k.timestamp)} · {k.userName}
                        </p>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <p
                          className={`font-bold ${
                            k.quantity > 0 ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {k.quantity > 0 ? `+${k.quantity}` : k.quantity}
                        </p>
                        <p className="text-[10px] text-neutral-400">Saldo: {k.newStock}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>

      {/* Slide-over Kardex Movement Detail Drawer */}
      <DetailDrawer
        open={!!detailKardexEntry}
        onClose={() => setDetailKardexEntry(null)}
        title={detailKardexEntry?.productName ?? ''}
        subtitle={
          detailKardexEntry
            ? `${detailKardexEntry.sku} · ${formatDateTime(detailKardexEntry.timestamp)}`
            : ''
        }
        icon={<IllusInventory className="h-6 w-6" />}
        footer={
          <button
            type="button"
            onClick={() => setDetailKardexEntry(null)}
            className="rounded-lg bg-violet-600 text-white px-4 py-1.5 text-xs font-semibold"
          >
            Cerrar
          </button>
        }
      >
        {detailKardexEntry && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <p className="text-[11px] text-neutral-500">Movimiento</p>
                <p className="font-mono text-xs font-bold uppercase mt-1 text-violet-700 dark:text-violet-300">
                  {detailKardexEntry.type.replace('_', ' ')}
                </p>
              </div>
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <p className="text-[11px] text-neutral-500">Variación</p>
                <p
                  className={`font-mono text-base font-bold tabular-nums mt-0.5 ${
                    detailKardexEntry.quantity > 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {detailKardexEntry.quantity > 0
                    ? `+${detailKardexEntry.quantity}`
                    : detailKardexEntry.quantity}
                </p>
              </div>
              <div className="rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-950/30 p-3">
                <p className="text-[11px] text-violet-700 dark:text-violet-300">Saldo Nuevo</p>
                <p className="font-mono text-base font-bold tabular-nums text-violet-700 dark:text-violet-300 mt-0.5">
                  {detailKardexEntry.previousStock} → {detailKardexEntry.newStock}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3.5 text-xs space-y-1.5">
              <p>
                <strong>Referencia:</strong>{' '}
                <span className="font-mono">{detailKardexEntry.reference}</span>
              </p>
              <p>
                <strong>Responsable:</strong> {detailKardexEntry.userName}
              </p>
              <p>
                <strong>Costo unitario:</strong>{' '}
                <span className="font-mono tabular-nums">
                  {formatCOP(detailKardexEntry.unitCost)}
                </span>
              </p>
              <p>
                <strong>Observación:</strong> {detailKardexEntry.note || 'Sin observación'}
              </p>
            </div>
          </div>
        )}
      </DetailDrawer>

      {/* Modal: Create / Edit Product */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-2xl rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <div>
                <h3 className="font-display text-lg font-bold">
                  {editingProduct ? 'Editar Producto' : 'Alta de Nuevo Producto'}
                </h3>
                <p className="text-xs text-neutral-500">
                  Los campos con <span className="text-red-600 font-bold">*</span> son obligatorios.
                </p>
              </div>
              <button type="button" onClick={() => setShowProductModal(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-4 space-y-3.5" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    SKU <Req />
                  </label>
                  <input
                    type="text"
                    value={pSku}
                    onChange={(e) => setPSku(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono focus:border-violet-600 focus:outline-none"
                  />
                  {formErrors.sku && <p className="text-xs text-red-600 mt-1">{formErrors.sku}</p>}
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">
                    Código de Barras (EAN-13) <Req />
                  </label>
                  <input
                    type="text"
                    value={pBarcode}
                    onChange={(e) => setPBarcode(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono focus:border-violet-600 focus:outline-none"
                  />
                  {formErrors.barcode && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.barcode}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Nombre del producto <Req />
                </label>
                <input
                  type="text"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                />
                {formErrors.name && <p className="text-xs text-red-600 mt-1">{formErrors.name}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Categoría <Req />
                  </label>
                  <select
                    value={pCategory}
                    onChange={(e) => setPCategory(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                  >
                    {store.categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Unidad</label>
                  <input
                    type="text"
                    value={pUnit}
                    onChange={(e) => setPUnit(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Proveedor</label>
                  <select
                    value={pSupplierId}
                    onChange={(e) => setPSupplierId(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                  >
                    {store.suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Costo ($) <Req />
                  </label>
                  <input
                    type="number"
                    value={pCost}
                    onChange={(e) => setPCost(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  />
                  {formErrors.cost && <p className="text-xs text-red-600 mt-1">{formErrors.cost}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Precio Venta <Req />
                  </label>
                  <input
                    type="number"
                    value={pPrice}
                    onChange={(e) => setPPrice(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  />
                  {formErrors.price && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.price}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">IVA %</label>
                  <select
                    value={pTax}
                    onChange={(e) => setPTax(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  >
                    <option value="0">0%</option>
                    <option value="5">5%</option>
                    <option value="19">19%</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Stock</label>
                  <input
                    type="number"
                    disabled={!!editingProduct}
                    value={pStock}
                    onChange={(e) => setPStock(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Stock Mín. <Req />
                  </label>
                  <input
                    type="number"
                    value={pMinStock}
                    onChange={(e) => setPMinStock(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                <div>
                  <label className="block text-xs font-semibold mb-1">Pasillo</label>
                  <select
                    value={pAisle}
                    onChange={(e) => setPAisle(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  >
                    <option value="P1">P1</option>
                    <option value="P2">P2</option>
                    <option value="P3">P3</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Estante</label>
                  <select
                    value={pShelf}
                    onChange={(e) => setPShelf(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  >
                    <option value="E1">E1</option>
                    <option value="E2">E2</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Nivel</label>
                  <select
                    value={pLevel}
                    onChange={(e) => setPLevel(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  >
                    <option value="N1">N1</option>
                    <option value="N2">N2</option>
                    <option value="N3">N3</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Pin LED Arduino</label>
                  <input
                    type="number"
                    min={2}
                    max={53}
                    value={pPin}
                    onChange={(e) => setPPin(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-violet-600 hover:bg-violet-700 px-5 py-2 text-xs font-semibold text-white"
                >
                  {editingProduct ? 'Guardar Cambios' : 'Crear Producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Register Kardex Movement */}
      {showKardexModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-3.5">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="font-display text-lg font-bold">Registrar Movimiento Kárdex</h3>
              <button type="button" onClick={() => setShowKardexModal(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveKardex} className="space-y-3" noValidate>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Producto <Req />
                </label>
                <select
                  value={kProdId}
                  onChange={(e) => setKProdId(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                >
                  {store.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} · {p.name} (Stock: {p.stock})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Tipo <Req />
                  </label>
                  <select
                    value={kType}
                    onChange={(e) => setKType(e.target.value as KardexMovementType)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                  >
                    <option value="entrada">Entrada (+)</option>
                    <option value="salida">Salida (-)</option>
                    <option value="ajuste">Ajuste / Merma (-)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Cantidad <Req />
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={kQty}
                    onChange={(e) => setKQty(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Documento / Referencia <Req />
                </label>
                <input
                  type="text"
                  value={kRef}
                  onChange={(e) => setKRef(e.target.value)}
                  placeholder="Ej. FAC-9021 o CONTEO-NOV"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Observación</label>
                <input
                  type="text"
                  value={kNote}
                  onChange={(e) => setKNote(e.target.value)}
                  placeholder="Motivo del movimiento"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                />
              </div>

              {kError && <p className="text-xs text-red-600">{kError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowKardexModal(false)}
                  className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-violet-600 hover:bg-violet-700 px-4 py-2 text-xs font-semibold text-white"
                >
                  Aplicar al Kárdex
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: New Category */}
      {showCatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">Nueva Categoría</h3>
              <button type="button" onClick={() => setShowCatModal(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCatName.trim()) {
                  setCatError('El nombre de categoría es obligatorio.');
                  return;
                }
                addCategory(newCatName);
                setNewCatName('');
                setShowCatModal(false);
              }}
              className="space-y-3"
              noValidate
            >
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Nombre de categoría <Req />
                </label>
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Ej. Aseo y Hogar"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                />
                {catError && <p className="text-xs text-red-600 mt-1">{catError}</p>}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCatModal(false)}
                  className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Crear Categoría
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete */}
      {confirmDeleteProd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" role="alertdialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
            <h3 className="font-display font-bold text-base">¿Eliminar producto del catálogo?</h3>
            <p className="text-xs text-neutral-600 dark:text-neutral-400">
              Se eliminará <strong>{confirmDeleteProd.name}</strong> ({confirmDeleteProd.sku}).
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteProd(null)}
                className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3.5 py-2 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteProduct(confirmDeleteProd.id);
                  setConfirmDeleteProd(null);
                }}
                className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-semibold text-white"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
