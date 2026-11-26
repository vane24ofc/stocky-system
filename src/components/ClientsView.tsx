import React, { useMemo, useState } from 'react';
import { Edit3, Eye, FileText, Plus, Search, Users, X } from 'lucide-react';
import { useStocky } from '../context/StockyContext';
import { Client } from '../types';
import { exportSaleReceiptPDF, formatCOP, formatDateTime } from '../utils/exportUtils';
import { DetailDrawer } from './DetailDrawer';
import { IllusClients } from './IllustratedIcons';
import { Pagination } from './Pagination';
import {
  TABLE_BODY_ROW_CLASS,
  TABLE_CONTAINER_CLASS,
  TABLE_HEAD_ROW_CLASS,
} from './TableBadges';

const PAGE_SIZE = 7;
const Req = () => <span className="text-red-600 dark:text-red-400 font-bold ml-0.5">*</span>;

export const ClientsView: React.FC = () => {
  const { store, createClient, updateClient, addToast } = useStocky();

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  const [name, setName] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.clients.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.documentId.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [store.clients, search]);

  const pagedClients = filteredClients.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCreate = () => {
    setEditingClient(null);
    setName('');
    setDocumentId('');
    setPhone('');
    setEmail('');
    setAddress('');
    setErrors({});
    setShowModal(true);
  };

  const openEdit = (c: Client) => {
    setEditingClient(c);
    setName(c.name);
    setDocumentId(c.documentId);
    setPhone(c.phone);
    setEmail(c.email);
    setAddress(c.address);
    setErrors({});
    setShowModal(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'El nombre es obligatorio.';
    if (!documentId.trim()) errs.documentId = 'Cédula / NIT obligatorio.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    if (editingClient) {
      updateClient(editingClient.id, { name, documentId, phone, email, address });
    } else {
      createClient({ name, documentId, phone, email, address });
    }
    setShowModal(false);
  };

  const clientSales = useMemo(() => {
    if (!selectedClient) return [];
    return store.sales.filter((s) => s.clientId === selectedClient.id);
  }, [selectedClient, store.sales]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar cliente por nombre, cédula/NIT o teléfono..."
            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 pl-9 pr-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 px-3.5 py-2 text-xs font-semibold text-white w-fit"
        >
          <Plus className="h-4 w-4" />
          <span>Registrar Cliente</span>
        </button>
      </div>

      {pagedClients.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-10 text-center space-y-2">
          <Users className="h-8 w-8 text-neutral-400 mx-auto" />
          <p className="font-semibold text-sm">Sin clientes coincidentes</p>
          <button
            type="button"
            onClick={openCreate}
            className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Agregar Cliente
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          <div className={`hidden lg:block ${TABLE_CONTAINER_CLASS}`}>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className={TABLE_HEAD_ROW_CLASS}>
                  <th className="py-2.5 px-3">Documento / NIT</th>
                  <th className="py-2.5 px-3">Cliente</th>
                  <th className="py-2.5 px-3">Contacto</th>
                  <th className="py-2.5 px-3 text-right">Compras</th>
                  <th className="py-2.5 px-3 text-right">Total Facturado</th>
                  <th className="py-2.5 px-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/80 dark:divide-neutral-800">
                {pagedClients.map((client) => (
                  <tr
                    key={client.id}
                    onClick={() => setSelectedClient(client)}
                    className={`${TABLE_BODY_ROW_CLASS} cursor-pointer`}
                  >
                    <td className="py-2.5 px-3 font-mono font-bold text-violet-700 dark:text-violet-300">
                      {client.documentId}
                    </td>
                    <td className="py-2.5 px-3">
                      <p className="font-semibold text-neutral-950 dark:text-white">{client.name}</p>
                      <p className="text-[11px] text-neutral-500 truncate max-w-xs">
                        {client.address || 'Sin dirección'}
                      </p>
                    </td>
                    <td className="py-2.5 px-3">
                      <p>{client.phone || 'N/A'}</p>
                      <p className="text-[11px] text-neutral-500">{client.email}</p>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <span className="inline-flex items-center rounded-full border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/60 px-2.5 py-0.5 font-mono text-[11px] font-bold text-violet-700 dark:text-violet-300 tabular-nums">
                        {client.totalPurchases}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums">
                      {formatCOP(client.totalSpent)}
                    </td>
                    <td
                      className="py-2.5 px-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(client)}
                          className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-1.5 hover:border-violet-500"
                          title="Editar"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedClient(client)}
                          className="inline-flex items-center gap-1 rounded-lg bg-violet-600 text-white px-2.5 py-1 text-xs font-semibold"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Detalle</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tablet & Mobile Client Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:hidden">
            {pagedClients.map((client) => (
              <div
                key={client.id}
                onClick={() => setSelectedClient(client)}
                className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-violet-400 p-3.5 space-y-2.5 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-violet-700 dark:text-violet-300 truncate">
                    {client.documentId}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/60 px-2 py-0.5 font-mono text-[10px] font-bold text-violet-700 dark:text-violet-300 tabular-nums shrink-0">
                    {client.totalPurchases} compras
                  </span>
                </div>
                <p className="font-semibold text-sm text-neutral-950 dark:text-white truncate">
                  {client.name}
                </p>
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-neutral-100 dark:border-neutral-800">
                  <span className="font-mono text-sm font-bold tabular-nums">
                    {formatCOP(client.totalSpent)}
                  </span>
                  <span className="text-[11px] font-semibold text-violet-600 dark:text-violet-400">
                    Ver historial →
                  </span>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            totalItems={filteredClients.length}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Slide-over Client Detail Drawer */}
      <DetailDrawer
        open={!!selectedClient}
        onClose={() => setSelectedClient(null)}
        title={selectedClient?.name ?? ''}
        subtitle={
          selectedClient ? `ID: ${selectedClient.documentId} · ${selectedClient.phone || 'Sin tel.'}` : ''
        }
        icon={<IllusClients className="h-6 w-6" />}
        footer={
          selectedClient && (
            <>
              <button
                type="button"
                onClick={() => {
                  const target = selectedClient;
                  setSelectedClient(null);
                  openEdit(target);
                }}
                className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3.5 py-1.5 text-xs font-semibold"
              >
                Editar Datos
              </button>
              <button
                type="button"
                onClick={() => setSelectedClient(null)}
                className="rounded-lg bg-violet-600 text-white px-4 py-1.5 text-xs font-semibold"
              >
                Cerrar
              </button>
            </>
          )
        }
      >
        {selectedClient && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <p className="text-[11px] text-neutral-500">Compras</p>
                <p className="font-mono text-base font-bold tabular-nums mt-0.5">
                  {selectedClient.totalPurchases}
                </p>
              </div>
              <div className="rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-950/30 p-3 col-span-2">
                <p className="text-[11px] text-violet-700 dark:text-violet-300">Total Facturado</p>
                <p className="font-mono text-base font-bold text-violet-700 dark:text-violet-300 tabular-nums mt-0.5">
                  {formatCOP(selectedClient.totalSpent)}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 text-xs space-y-1">
              <p>
                <strong>Correo:</strong> {selectedClient.email || 'No registrado'}
              </p>
              <p>
                <strong>Dirección:</strong> {selectedClient.address || 'No registrada'}
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                Historial de Comprobantes ({clientSales.length})
              </h4>
              <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-xl">
                {clientSales.length === 0 ? (
                  <p className="text-xs text-neutral-500 p-4">Sin compras registradas.</p>
                ) : (
                  clientSales.map((s) => (
                    <div key={s.id} className="p-3 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-mono font-bold text-violet-700 dark:text-violet-300">
                          {s.invoiceNumber}
                        </p>
                        <p className="text-neutral-500">
                          {formatDateTime(s.date)} · {s.paymentMethod}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-bold tabular-nums">{formatCOP(s.total)}</span>
                        <button
                          type="button"
                          onClick={() => {
                            exportSaleReceiptPDF(s, store);
                            addToast({ type: 'success', title: `PDF ${s.invoiceNumber} descargado` });
                          }}
                          className="rounded-lg border border-violet-200 dark:border-violet-800 p-1.5 text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-950"
                          title="Descargar comprobante PDF"
                        >
                          <FileText className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>

      {/* Create / Edit Client Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="font-display font-bold text-lg">
                {editingClient ? 'Editar Cliente' : 'Registrar Cliente'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3" noValidate>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Nombre / Razón social <Req />
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                />
                {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Cédula / NIT <Req />
                  </label>
                  <input
                    type="text"
                    value={documentId}
                    onChange={(e) => setDocumentId(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm font-mono"
                  />
                  {errors.documentId && (
                    <p className="text-xs text-red-600 mt-1">{errors.documentId}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Teléfono</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Correo electrónico</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Dirección</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-violet-600 hover:bg-violet-700 px-4 py-2 text-xs font-semibold text-white"
                >
                  Guardar Cliente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
