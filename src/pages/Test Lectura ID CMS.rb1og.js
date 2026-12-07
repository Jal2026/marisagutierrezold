// ═══════════════════════════════════════════════════════════════
// PAGE CODE — Proveedores (añadir a Backoffice.js)
// ═══════════════════════════════════════════════════════════════
// INSTRUCCIONES:
// 1. Añadir este import junto a los imports existentes del page code
// 2. Añadir el listener del widget #htmlProveedores dentro de $w.onReady
// ═══════════════════════════════════════════════════════════════

// ─── IMPORT (añadir arriba del archivo junto a los demás) ───

import { guardarPresupuestoProveedor, listarPresupuestosProveedor,
         obtenerPresupuestoProveedor, borrarPresupuestoProveedor,
         actualizarEstadoProveedor, obtenerPartidasProveedorParaPresupuesto
} from 'backend/supplierQuotes.web';

// ─── LISTENER (añadir dentro de $w.onReady) ───

$w('#htmlProveedores').onMessage(async (event) => {
  const msg = event.data;
  if (!msg || !msg.type) return;

  const TAG = '[Backoffice][Proveedores]';

  const send = (type, data) => {
    $w('#htmlProveedores').postMessage({ type, ...data });
  };

  // ─── GUARDAR PRESUPUESTO PROVEEDOR ───
  if (msg.type === 'saveSupplierQuote') {
    console.log(`${TAG} 📦 Guardar presupuesto proveedor`);
    const res = await guardarPresupuestoProveedor({
      proveedor: msg.proveedor,
      presupuesto: msg.presupuesto,
      partidas: msg.partidas
    });
    send(res?.ok ? 'supplierQuoteSaved' : 'supplierQuoteError', { payload: res });
    return;
  }

  // ─── LISTAR PRESUPUESTOS PROVEEDOR ───
  if (msg.type === 'listSupplierQuotes') {
    const res = await listarPresupuestosProveedor({
      filtroEstado: msg.filtroEstado || '',
      filtroNombre: msg.filtroNombre || ''
    });
    send(res?.ok ? 'supplierQuotesList' : 'supplierQuoteError', { payload: res });
    return;
  }

  // ─── OBTENER PRESUPUESTO PROVEEDOR ───
  if (msg.type === 'getSupplierQuote') {
    const res = await obtenerPresupuestoProveedor({ cmsId: msg.cmsId });
    send(res?.ok ? 'supplierQuoteLoaded' : 'supplierQuoteError', { payload: res });
    return;
  }

  // ─── BORRAR PRESUPUESTO PROVEEDOR ───
  if (msg.type === 'deleteSupplierQuote') {
    const res = await borrarPresupuestoProveedor({ cmsId: msg.cmsId });
    send(res?.ok ? 'supplierQuoteDeleted' : 'supplierQuoteError', { payload: res });
    return;
  }

  // ─── ACTUALIZAR ESTADO ───
  if (msg.type === 'updateSupplierStatus') {
    const res = await actualizarEstadoProveedor({
      cmsId: msg.cmsId,
      nuevoEstado: msg.nuevoEstado
    });
    send(res?.ok ? 'supplierStatusUpdated' : 'supplierQuoteError', { payload: res });
    return;
  }

  // ─── OBTENER PARTIDAS CON MARGEN PARA PRESUPUESTO CLIENTE ───
  if (msg.type === 'getSupplierItemsForQuote') {
    const res = await obtenerPartidasProveedorParaPresupuesto({
      cmsId: msg.cmsId,
      margenPct: msg.margenPct || 0
    });
    send(res?.ok ? 'supplierItemsReady' : 'supplierQuoteError', { payload: res });
    return;
  }
});