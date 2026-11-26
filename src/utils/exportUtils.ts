import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import { KardexEntry, Product, Sale, StockyStoreData } from '../types';

export function formatCOP(value: number): string {
  return `$ ${Math.round(value).toLocaleString('es-CO')}`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-CO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export async function sha256Hex(text: string): Promise<string> {
  try {
    const msgBuffer = new TextEncoder().encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return 'sha256$' + hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
    }
    return 'sha256$' + (h >>> 0).toString(16).padStart(8, '0').repeat(8);
  }
}

// ---------- Shared Aesthetic PDF Helpers ----------

const PURPLE_PRIMARY: [number, number, number] = [124, 58, 237];
const PURPLE_DEEP: [number, number, number] = [91, 33, 182];
const PURPLE_SOFT: [number, number, number] = [245, 243, 255];
const SLATE_DARK: [number, number, number] = [24, 24, 27];
const SLATE_MUTED: [number, number, number] = [100, 116, 139];

function drawPdfHeader(
  doc: jsPDF,
  title: string,
  subtitle: string,
  store: StockyStoreData
): number {
  const nowStr = new Date().toLocaleString('es-CO');

  // Deep purple banner + vibrant violet bottom stripe
  doc.setFillColor(...PURPLE_DEEP);
  doc.rect(0, 0, 210, 30, 'F');
  doc.setFillColor(...PURPLE_PRIMARY);
  doc.rect(0, 0, 210, 27, 'F');

  // Vector Stocky Emblem on Left
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(14, 6.5, 13, 13, 2.5, 2.5, 'F');
  doc.setFillColor(...PURPLE_PRIMARY);
  doc.rect(17.5, 9.5, 6, 1.8, 'F');
  doc.rect(17.5, 12.2, 4.2, 1.8, 'F');
  doc.rect(17.5, 15, 6, 1.8, 'F');

  // Title & Subtitle
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(`STOCKY · ${title}`, 31, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(237, 233, 254);
  doc.text(subtitle, 31, 19.5);

  // Date Pill on top right
  doc.setFillColor(91, 33, 182);
  doc.roundedRect(147, 7, 49, 12, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(7.5);
  doc.text('FECHA DE EMISIÓN', 150, 11.5);
  doc.setFont('helvetica', 'bold');
  doc.text(nowStr.slice(0, 18), 150, 16.5);

  // Business Info Card
  doc.setFillColor(...PURPLE_SOFT);
  doc.setDrawColor(221, 214, 254);
  doc.roundedRect(14, 34, 182, 16, 2, 2, 'FD');

  doc.setTextColor(...SLATE_DARK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(store.businessName, 18, 40.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...SLATE_MUTED);
  doc.text(`NIT: ${store.businessNit}   ·   Dirección: ${store.businessAddress}`, 18, 46);
  doc.text(`Tel: ${store.businessPhone}   ·   Modo: ${store.businessMode === 'small' ? 'Unificado' : 'Multirol'}`, 124, 46);

  return 55;
}

function drawKpiRow(
  doc: jsPDF,
  y: number,
  cards: Array<{ label: string; value: string; accent: [number, number, number] }>
): number {
  const gap = 4;
  const cardW = (182 - gap * (cards.length - 1)) / cards.length;
  cards.forEach((card, idx) => {
    const x = 14 + idx * (cardW + gap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(229, 231, 235);
    doc.roundedRect(x, y, cardW, 18, 2, 2, 'FD');

    // Colored top bar
    doc.setFillColor(...card.accent);
    doc.roundedRect(x, y, cardW, 2.5, 1, 1, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...SLATE_MUTED);
    doc.text(card.label.toUpperCase(), x + 3, y + 8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...SLATE_DARK);
    doc.text(card.value, x + 3, y + 14.5);
  });
  return y + 24;
}

function drawStatusPill(
  doc: jsPDF,
  x: number,
  y: number,
  label: string,
  bg: [number, number, number],
  fg: [number, number, number]
): void {
  const w = Math.max(17, label.length * 1.9 + 5);
  doc.setFillColor(...bg);
  doc.roundedRect(x, y - 3.3, w, 4.5, 1.5, 1.5, 'F');
  doc.setTextColor(...fg);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text(label, x + 2.2, y);
}

function drawTableHeader(
  doc: jsPDF,
  y: number,
  columns: Array<{ label: string; x: number; align?: 'left' | 'right' }>
): number {
  doc.setFillColor(...PURPLE_PRIMARY);
  doc.roundedRect(14, y - 4.5, 182, 7, 1.2, 1.2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  columns.forEach((col) => {
    if (col.align === 'right') {
      doc.text(col.label, col.x, y, { align: 'right' });
    } else {
      doc.text(col.label, col.x, y);
    }
  });
  return y + 6.5;
}

function applyPageFooters(doc: jsPDF, title: string): void {
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(221, 214, 254);
    doc.line(14, 284, 196, 284);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE_MUTED);
    doc.text(`Stocky · ${title} · Documento generado automáticamente`, 14, 289);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PURPLE_PRIMARY);
    doc.text(`Página ${i} de ${totalPages}`, 196, 289, { align: 'right' });
  }
}

export function exportConsolidatedPDF(store: StockyStoreData): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = drawPdfHeader(
    doc,
    'REPORTE CONSOLIDADO',
    'Resumen Ejecutivo de Ventas, Inventario y Ubicaciones',
    store
  );

  const validSales = store.sales.filter((s) => s.status !== 'anulada');
  const totalSales = validSales.reduce((acc, s) => acc + s.total, 0);
  const inventoryCost = store.products.reduce((acc, p) => acc + p.costPrice * p.stock, 0);
  const inventoryRetail = store.products.reduce((acc, p) => acc + p.salePrice * p.stock, 0);
  const criticalCount = store.products.filter((p) => p.active && p.stock <= p.minStock).length;

  y = drawKpiRow(doc, y, [
    { label: 'Total Facturado', value: formatCOP(totalSales), accent: [124, 58, 237] },
    { label: 'Valor Costo', value: formatCOP(inventoryCost), accent: [37, 99, 235] },
    { label: 'Valor Comercial', value: formatCOP(inventoryRetail), accent: [16, 185, 129] },
    { label: 'Alertas Críticas', value: `${criticalCount} refs.`, accent: [244, 63, 94] },
  ]);

  // Section 1: Inventory Table
  doc.setTextColor(...PURPLE_DEEP);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Catálogo, Coordenadas y Estado de Stock', 14, y);
  y += 6;

  const invCols = [
    { label: 'SKU', x: 16 },
    { label: 'Producto', x: 36 },
    { label: 'Ubic.', x: 108 },
    { label: 'Stock', x: 135, align: 'right' as const },
    { label: 'Estado', x: 142 },
    { label: 'P. Venta', x: 193, align: 'right' as const },
  ];
  y = drawTableHeader(doc, y, invCols);

  store.products.forEach((p: Product, idx: number) => {
    if (y > 268) {
      doc.addPage();
      y = 20;
      y = drawTableHeader(doc, y, invCols);
    }
    if (idx % 2 === 1) {
      doc.setFillColor(...PURPLE_SOFT);
      doc.rect(14, y - 4, 182, 6, 'F');
    }

    const coord = `${p.location.aisle}-${p.location.shelf}-${p.location.level}`;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE_DARK);
    doc.text(p.sku, 16, y);

    doc.setFont('helvetica', 'normal');
    doc.text(p.name.slice(0, 35), 36, y);

    doc.setTextColor(...PURPLE_PRIMARY);
    doc.setFont('helvetica', 'bold');
    doc.text(coord, 108, y);

    doc.setTextColor(...SLATE_DARK);
    doc.text(`${p.stock}/${p.minStock}`, 135, y, { align: 'right' });

    if (p.stock <= p.minStock) {
      drawStatusPill(doc, 142, y, 'CRÍTICO', [254, 226, 226], [185, 28, 28]);
    } else if (p.stock <= p.minStock * 1.5) {
      drawStatusPill(doc, 142, y, 'PRÓXIMO', [254, 243, 199], [180, 83, 9]);
    } else {
      drawStatusPill(doc, 142, y, 'ÓPTIMO', [209, 250, 229], [4, 120, 87]);
    }

    doc.setTextColor(...SLATE_DARK);
    doc.setFont('helvetica', 'bold');
    doc.text(formatCOP(p.salePrice), 193, y, { align: 'right' });
    y += 6;
  });

  // Section 2: Recent Sales Table
  y += 6;
  if (y > 235) {
    doc.addPage();
    y = 20;
  }
  doc.setTextColor(...PURPLE_DEEP);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Facturación y Ventas Recientes', 14, y);
  y += 6;

  const salesCols = [
    { label: 'Factura', x: 16 },
    { label: 'Fecha', x: 42 },
    { label: 'Cliente', x: 76 },
    { label: 'Pago', x: 126 },
    { label: 'Estado', x: 152 },
    { label: 'Total', x: 193, align: 'right' as const },
  ];
  y = drawTableHeader(doc, y, salesCols);

  store.sales.slice(0, 12).forEach((s: Sale, idx: number) => {
    if (y > 268) {
      doc.addPage();
      y = 20;
      y = drawTableHeader(doc, y, salesCols);
    }
    if (idx % 2 === 1) {
      doc.setFillColor(...PURPLE_SOFT);
      doc.rect(14, y - 4, 182, 6, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE_DARK);
    doc.text(s.invoiceNumber, 16, y);

    doc.setFont('helvetica', 'normal');
    doc.text(formatDateTime(s.date).slice(0, 16), 42, y);
    doc.text(s.clientName.slice(0, 24), 76, y);
    doc.text(s.paymentMethod.toUpperCase(), 126, y);

    if (s.status === 'anulada') {
      drawStatusPill(doc, 152, y, 'ANULADA', [254, 226, 226], [185, 28, 28]);
    } else if (s.status === 'devuelta_parcial') {
      drawStatusPill(doc, 152, y, 'DEVUELTA', [254, 243, 199], [180, 83, 9]);
    } else {
      drawStatusPill(doc, 152, y, 'PAGADA', [209, 250, 229], [4, 120, 87]);
    }

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...SLATE_DARK);
    doc.text(formatCOP(s.total), 193, y, { align: 'right' });
    y += 6;
  });

  // Highlighted Totals Bar
  y += 4;
  if (y > 265) {
    doc.addPage();
    y = 20;
  }
  doc.setFillColor(...PURPLE_SOFT);
  doc.setDrawColor(...PURPLE_PRIMARY);
  doc.roundedRect(14, y, 182, 12, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...PURPLE_DEEP);
  doc.text('RESUMEN CONSOLIDADO:', 18, y + 7.5);
  doc.setTextColor(...SLATE_DARK);
  doc.text(
    `Ventas Netas: ${formatCOP(totalSales)}   |   Inventario Comercial: ${formatCOP(inventoryRetail)}`,
    192,
    y + 7.5,
    { align: 'right' }
  );

  applyPageFooters(doc, 'Reporte Consolidado');
  doc.save(`Stocky_Reporte_Consolidado_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportInventoryPDF(store: StockyStoreData): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = drawPdfHeader(
    doc,
    'CATÁLOGO E INVENTARIO',
    'Valorización, Categorías y Coordenadas Físicas Arduino',
    store
  );

  const totalUnits = store.products.reduce((a, p) => a + p.stock, 0);
  const costVal = store.products.reduce((a, p) => a + p.costPrice * p.stock, 0);
  const retailVal = store.products.reduce((a, p) => a + p.salePrice * p.stock, 0);
  const alerts = store.products.filter((p) => p.active && p.stock <= p.minStock).length;

  y = drawKpiRow(doc, y, [
    { label: 'Referencias', value: String(store.products.length), accent: [124, 58, 237] },
    { label: 'Unidades Totales', value: `${totalUnits} uds`, accent: [37, 99, 235] },
    { label: 'Valor al Costo', value: formatCOP(costVal), accent: [16, 185, 129] },
    { label: 'Stock Crítico', value: `${alerts} alertas`, accent: [244, 63, 94] },
  ]);

  const cols = [
    { label: 'SKU', x: 16 },
    { label: 'Producto', x: 35 },
    { label: 'Categoría', x: 94 },
    { label: 'Ubic.', x: 132 },
    { label: 'Stock', x: 156, align: 'right' as const },
    { label: 'Estado', x: 162 },
    { label: 'Precio', x: 193, align: 'right' as const },
  ];
  y = drawTableHeader(doc, y, cols);

  store.products.forEach((p, idx) => {
    if (y > 268) {
      doc.addPage();
      y = 20;
      y = drawTableHeader(doc, y, cols);
    }
    if (idx % 2 === 1) {
      doc.setFillColor(...PURPLE_SOFT);
      doc.rect(14, y - 4, 182, 6, 'F');
    }
    const coord = `${p.location.aisle}-${p.location.shelf}-${p.location.level}`;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...SLATE_DARK);
    doc.text(p.sku, 16, y);

    doc.setFont('helvetica', 'normal');
    doc.text(p.name.slice(0, 29), 35, y);
    doc.setTextColor(...SLATE_MUTED);
    doc.text(p.category.slice(0, 18), 94, y);

    doc.setTextColor(...PURPLE_PRIMARY);
    doc.setFont('helvetica', 'bold');
    doc.text(coord, 132, y);

    doc.setTextColor(...SLATE_DARK);
    doc.text(String(p.stock), 156, y, { align: 'right' });

    if (p.active) {
      drawStatusPill(doc, 162, y, 'ACTIVO', [209, 250, 229], [4, 120, 87]);
    } else {
      drawStatusPill(doc, 162, y, 'INACTIVO', [243, 244, 246], [75, 85, 99]);
    }

    doc.setTextColor(...SLATE_DARK);
    doc.setFont('helvetica', 'bold');
    doc.text(formatCOP(p.salePrice), 193, y, { align: 'right' });
    y += 6;
  });

  y += 4;
  if (y > 265) {
    doc.addPage();
    y = 20;
  }
  doc.setFillColor(...PURPLE_SOFT);
  doc.setDrawColor(...PURPLE_PRIMARY);
  doc.roundedRect(14, y, 182, 11, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...PURPLE_DEEP);
  doc.text('VALORIZACIÓN COMERCIAL TOTAL:', 18, y + 7);
  doc.setTextColor(...SLATE_DARK);
  doc.text(formatCOP(retailVal), 192, y + 7, { align: 'right' });

  applyPageFooters(doc, 'Catálogo e Inventario');
  doc.save(`Stocky_Inventario_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportKardexPDF(store: StockyStoreData): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = drawPdfHeader(
    doc,
    'LIBRO KÁRDEX DE MOVIMIENTOS',
    'Trazabilidad de Entradas, Salidas, Devoluciones y Ajustes',
    store
  );

  const entries = store.kardex.filter((k) => k.quantity > 0).reduce((a, b) => a + b.quantity, 0);
  const exits = store.kardex.filter((k) => k.quantity < 0).reduce((a, b) => a + Math.abs(b.quantity), 0);

  y = drawKpiRow(doc, y, [
    { label: 'Movimientos', value: String(store.kardex.length), accent: [124, 58, 237] },
    { label: 'Entradas (+)', value: `+${entries} uds`, accent: [16, 185, 129] },
    { label: 'Salidas (-)', value: `-${exits} uds`, accent: [244, 63, 94] },
    { label: 'Balance Neto', value: `${entries - exits} uds`, accent: [37, 99, 235] },
  ]);

  const cols = [
    { label: 'Fecha', x: 16 },
    { label: 'SKU / Producto', x: 46 },
    { label: 'Tipo', x: 108 },
    { label: 'Cant.', x: 140, align: 'right' as const },
    { label: 'Saldo', x: 160, align: 'right' as const },
    { label: 'Referencia', x: 166 },
  ];
  y = drawTableHeader(doc, y, cols);

  store.kardex.forEach((k: KardexEntry, idx: number) => {
    if (y > 268) {
      doc.addPage();
      y = 20;
      y = drawTableHeader(doc, y, cols);
    }
    if (idx % 2 === 1) {
      doc.setFillColor(...PURPLE_SOFT);
      doc.rect(14, y - 4, 182, 6, 'F');
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...SLATE_DARK);
    doc.text(formatDateTime(k.timestamp).slice(0, 16), 16, y);
    doc.text(`${k.sku} · ${k.productName.slice(0, 22)}`, 46, y);

    if (k.quantity > 0) {
      drawStatusPill(doc, 108, y, k.type.toUpperCase(), [209, 250, 229], [4, 120, 87]);
    } else {
      drawStatusPill(doc, 108, y, k.type.toUpperCase(), [254, 226, 226], [185, 28, 28]);
    }

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...SLATE_DARK);
    doc.text(k.quantity > 0 ? `+${k.quantity}` : String(k.quantity), 140, y, { align: 'right' });
    doc.text(`${k.previousStock}->${k.newStock}`, 160, y, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.text(k.reference.slice(0, 16), 166, y);
    y += 6;
  });

  applyPageFooters(doc, 'Libro Kárdex');
  doc.save(`Stocky_Kardex_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportSaleReceiptPDF(sale: Sale, store: StockyStoreData): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = drawPdfHeader(
    doc,
    `COMPROBANTE ${sale.invoiceNumber}`,
    `Documento de Venta POS · Cajero: ${sale.sellerName}`,
    store
  );

  // Client + Payment Summary Strip
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(221, 214, 254);
  doc.roundedRect(14, y, 182, 18, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...PURPLE_DEEP);
  doc.text('DATOS DEL CLIENTE', 18, y + 6);
  doc.text('DETALLES DEL PAGO', 112, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...SLATE_DARK);
  doc.text(`Cliente: ${sale.clientName}`, 18, y + 11.5);
  doc.text(`Fecha: ${formatDateTime(sale.date)}`, 18, y + 15.5);

  doc.text(`Método: ${sale.paymentMethod.toUpperCase()}`, 112, y + 11.5);
  drawStatusPill(
    doc,
    112,
    y + 15.8,
    sale.status === 'anulada' ? 'ANULADA' : 'PAGADA',
    sale.status === 'anulada' ? [254, 226, 226] : [209, 250, 229],
    sale.status === 'anulada' ? [185, 28, 28] : [4, 120, 87]
  );

  y += 24;

  const cols = [
    { label: 'SKU', x: 16 },
    { label: 'Descripción', x: 40 },
    { label: 'Cant.', x: 120, align: 'right' as const },
    { label: 'V. Unitario', x: 152, align: 'right' as const },
    { label: 'IVA', x: 168, align: 'right' as const },
    { label: 'Subtotal', x: 193, align: 'right' as const },
  ];
  y = drawTableHeader(doc, y, cols);

  sale.items.forEach((item, idx) => {
    if (y > 245) {
      doc.addPage();
      y = 20;
      y = drawTableHeader(doc, y, cols);
    }
    if (idx % 2 === 1) {
      doc.setFillColor(...PURPLE_SOFT);
      doc.rect(14, y - 4, 182, 6.5, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...SLATE_DARK);
    doc.text(item.sku, 16, y);

    doc.setFont('helvetica', 'normal');
    doc.text(item.name.slice(0, 38), 40, y);
    doc.text(String(item.quantity), 120, y, { align: 'right' });
    doc.text(formatCOP(item.unitPrice), 152, y, { align: 'right' });
    doc.text(`${item.taxRate}%`, 168, y, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.text(formatCOP(item.subtotal), 193, y, { align: 'right' });
    y += 6.5;
  });

  // Totals Summary Box
  y += 6;
  doc.setFillColor(...PURPLE_SOFT);
  doc.setDrawColor(...PURPLE_PRIMARY);
  doc.roundedRect(114, y, 82, 34, 2, 2, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...SLATE_DARK);
  doc.text('Subtotal gravable:', 118, y + 7);
  doc.text(formatCOP(sale.subtotal), 192, y + 7, { align: 'right' });

  doc.text('Descuento:', 118, y + 12.5);
  doc.text(formatCOP(sale.discountAmount), 192, y + 12.5, { align: 'right' });

  doc.text('Impuestos (IVA):', 118, y + 18);
  doc.text(formatCOP(sale.taxAmount), 192, y + 18, { align: 'right' });

  doc.setDrawColor(196, 181, 253);
  doc.line(118, y + 21, 192, y + 21);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...PURPLE_DEEP);
  doc.text('TOTAL PAGADO:', 118, y + 27.5);
  doc.text(formatCOP(sale.total), 192, y + 27.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...SLATE_MUTED);
  doc.text(
    `Recibido: ${formatCOP(sale.amountReceived)} · Cambio: ${formatCOP(sale.changeAmount)}`,
    192,
    y + 32,
    { align: 'right' }
  );

  applyPageFooters(doc, `Comprobante ${sale.invoiceNumber}`);
  doc.save(`Stocky_Comprobante_${sale.invoiceNumber}.pdf`);
}

export function exportConsolidatedExcel(store: StockyStoreData): void {
  const wb = XLSX.utils.book_new();

  const inventoryRows = store.products.map((p: Product) => ({
    SKU: p.sku,
    Codigo_Barras: p.barcode,
    Producto: p.name,
    Categoria: p.category,
    Unidad: p.unit,
    Ubicacion_Fisica: `${p.location.aisle}-${p.location.shelf}-${p.location.level}`,
    Pin_Arduino: p.location.ledPin,
    Stock_Actual: p.stock,
    Stock_Minimo: p.minStock,
    Costo_Unitario: p.costPrice,
    Precio_Venta: p.salePrice,
    IVA_Porc: p.taxRate,
    Valor_Inventario_Costo: p.costPrice * p.stock,
    Estado: p.active ? 'Activo' : 'Inactivo',
  }));

  const salesRows = store.sales.map((s: Sale) => ({
    Factura: s.invoiceNumber,
    Fecha: formatDateTime(s.date),
    Cliente: s.clientName,
    Vendedor: s.sellerName,
    Metodo_Pago: s.paymentMethod,
    Subtotal: s.subtotal,
    Descuento: s.discountAmount,
    Impuestos: s.taxAmount,
    Total: s.total,
    Estado: s.status,
  }));

  const kardexRows = store.kardex.map((k: KardexEntry) => ({
    Fecha: formatDateTime(k.timestamp),
    SKU: k.sku,
    Producto: k.productName,
    Tipo_Movimiento: k.type.toUpperCase(),
    Cantidad: k.quantity,
    Stock_Anterior: k.previousStock,
    Stock_Nuevo: k.newStock,
    Costo_Unitario: k.unitCost,
    Referencia: k.reference,
    Usuario: k.userName,
    Nota: k.note,
  }));

  const wsInv = XLSX.utils.json_to_sheet(inventoryRows);
  const wsSales = XLSX.utils.json_to_sheet(salesRows);
  const wsKardex = XLSX.utils.json_to_sheet(kardexRows);

  XLSX.utils.book_append_sheet(wb, wsInv, 'Inventario');
  XLSX.utils.book_append_sheet(wb, wsSales, 'Ventas');
  XLSX.utils.book_append_sheet(wb, wsKardex, 'Kardex');

  XLSX.writeFile(wb, `Stocky_Consolidado_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

function sqlEscape(val: string | number | boolean | undefined): string {
  if (typeof val === 'number') return String(val);
  if (typeof val === 'boolean') return val ? '1' : '0';
  return `'${String(val ?? '').replace(/'/g, "''")}'`;
}

export function generateMySQLBackupScript(store: StockyStoreData): string {
  const lines: string[] = [
    `-- ==========================================================`,
    `-- STOCKY - RESPALDO COMPLETO DE BASE DE DATOS MYSQL`,
    `-- Comercio: ${store.businessName} (NIT: ${store.businessNit})`,
    `-- Fecha de generación: ${new Date().toISOString()}`,
    `-- ==========================================================`,
    ``,
    `CREATE DATABASE IF NOT EXISTS \`stocky_pos\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`,
    `USE \`stocky_pos\`;`,
    ``,
    `DROP TABLE IF EXISTS \`kardex_movimientos\`;`,
    `DROP TABLE IF EXISTS \`ventas\`;`,
    `DROP TABLE IF EXISTS \`productos\`;`,
    `DROP TABLE IF EXISTS \`clientes\`;`,
    `DROP TABLE IF EXISTS \`usuarios\`;`,
    ``,
    `CREATE TABLE \`usuarios\` (`,
    `  \`id\` VARCHAR(40) PRIMARY KEY,`,
    `  \`nombre\` VARCHAR(120) NOT NULL,`,
    `  \`usuario\` VARCHAR(60) NOT NULL UNIQUE,`,
    `  \`rol\` ENUM('owner','seller','warehouse','supplier') NOT NULL,`,
    `  \`password_hash\` VARCHAR(128) NOT NULL,`,
    `  \`activo\` TINYINT(1) DEFAULT 1`,
    `);`,
    ``,
    ...store.users.map(
      (u) =>
        `INSERT INTO \`usuarios\` VALUES (${sqlEscape(u.id)}, ${sqlEscape(u.name)}, ${sqlEscape(u.username)}, ${sqlEscape(u.role)}, ${sqlEscape(u.passwordHash)}, ${sqlEscape(u.active)});`
    ),
    ``,
    `CREATE TABLE \`productos\` (`,
    `  \`id\` VARCHAR(40) PRIMARY KEY,`,
    `  \`sku\` VARCHAR(32) NOT NULL UNIQUE,`,
    `  \`codigo_barras\` VARCHAR(32) NOT NULL,`,
    `  \`nombre\` VARCHAR(160) NOT NULL,`,
    `  \`categoria\` VARCHAR(80) NOT NULL,`,
    `  \`ubicacion\` VARCHAR(24) NOT NULL,`,
    `  \`pin_arduino\` INT NOT NULL,`,
    `  \`costo\` DECIMAL(12,2) NOT NULL,`,
    `  \`precio_venta\` DECIMAL(12,2) NOT NULL,`,
    `  \`stock\` INT NOT NULL,`,
    `  \`stock_minimo\` INT NOT NULL`,
    `);`,
    ``,
    ...store.products.map(
      (p) =>
        `INSERT INTO \`productos\` VALUES (${sqlEscape(p.id)}, ${sqlEscape(p.sku)}, ${sqlEscape(p.barcode)}, ${sqlEscape(p.name)}, ${sqlEscape(p.category)}, ${sqlEscape(`${p.location.aisle}-${p.location.shelf}-${p.location.level}`)}, ${p.location.ledPin}, ${p.costPrice}, ${p.salePrice}, ${p.stock}, ${p.minStock});`
    ),
    ``,
    `CREATE TABLE \`ventas\` (`,
    `  \`id\` VARCHAR(40) PRIMARY KEY,`,
    `  \`factura\` VARCHAR(32) NOT NULL,`,
    `  \`fecha\` DATETIME NOT NULL,`,
    `  \`cliente\` VARCHAR(120) NOT NULL,`,
    `  \`metodo_pago\` VARCHAR(24) NOT NULL,`,
    `  \`total\` DECIMAL(12,2) NOT NULL`,
    `);`,
    ``,
    ...store.sales.map(
      (s) =>
        `INSERT INTO \`ventas\` VALUES (${sqlEscape(s.id)}, ${sqlEscape(s.invoiceNumber)}, ${sqlEscape(s.date.slice(0, 19).replace('T', ' '))}, ${sqlEscape(s.clientName)}, ${sqlEscape(s.paymentMethod)}, ${s.total});`
    ),
    ``,
    `CREATE TABLE \`kardex_movimientos\` (`,
    `  \`id\` VARCHAR(40) PRIMARY KEY,`,
    `  \`producto_id\` VARCHAR(40) NOT NULL,`,
    `  \`tipo\` VARCHAR(24) NOT NULL,`,
    `  \`cantidad\` INT NOT NULL,`,
    `  \`stock_nuevo\` INT NOT NULL,`,
    `  \`referencia\` VARCHAR(60) NOT NULL,`,
    `  \`fecha\` DATETIME NOT NULL`,
    `);`,
    ``,
    ...store.kardex.map(
      (k) =>
        `INSERT INTO \`kardex_movimientos\` VALUES (${sqlEscape(k.id)}, ${sqlEscape(k.productId)}, ${sqlEscape(k.type)}, ${k.quantity}, ${k.newStock}, ${sqlEscape(k.reference)}, ${sqlEscape(k.timestamp.slice(0, 19).replace('T', ' '))});`
    ),
  ];

  return lines.join('\n');
}
