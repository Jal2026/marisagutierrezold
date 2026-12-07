// ═══════════════════════════════════════════════════════════════
// PAGE CODE — Backoffice | Sincro Drive + Portfolio
// Puente Kamisuite: Widget HTML ←→ Page Code ←→ Backend
// VERSION 2.0
// ═══════════════════════════════════════════════════════════════

import {
  syncDriveToWix,
  getProjects,
  updateProject,
  toggleVisibility,
  deleteProject
} from 'backend/googleDriveService.web';

$w.onReady(function () {

  // ── Widget Portfolio (HTML Component) ──
  // Ajusta el ID si tu HTML Component tiene otro nombre
  const widget = $w('#htmlPortfolio');

  widget.onMessage(async (event) => {
    const msg = event.data;
    if (!msg || !msg.type) return;

    console.log('[PageCode] Widget msg:', msg.type);

    switch (msg.type) {

      // ── Ready ──
      case 'ready':
        console.log('[PageCode] Widget portfolio listo');
        break;

      // ── Cargar proyectos ──
      case 'getProjects':
        try {
          const result = await getProjects();
          if (result.success) {
            widget.postMessage({
              type: 'projectsLoaded',
              items: result.items
            });
          } else {
            widget.postMessage({
              type: 'error',
              message: 'Error cargando proyectos: ' + (result.error || '')
            });
          }
        } catch (err) {
          widget.postMessage({
            type: 'error',
            message: 'Error: ' + err.message
          });
        }
        break;

      // ── Actualizar proyecto ──
      case 'updateProject':
        try {
          const result = await updateProject(msg.data);
          if (result.success) {
            widget.postMessage({
              type: 'projectUpdated',
              item: result.item
            });
          } else {
            widget.postMessage({
              type: 'error',
              message: 'Error actualizando: ' + (result.error || '')
            });
          }
        } catch (err) {
          widget.postMessage({
            type: 'error',
            message: 'Error: ' + err.message
          });
        }
        break;

      // ── Toggle visibilidad ──
      case 'toggleVisibility':
        try {
          const result = await toggleVisibility(msg.projectId);
          if (result.success) {
            widget.postMessage({
              type: 'visibilityToggled',
              projectId: msg.projectId,
              visible: result.visible
            });
          } else {
            widget.postMessage({
              type: 'error',
              message: 'Error toggle: ' + (result.error || '')
            });
          }
        } catch (err) {
          widget.postMessage({
            type: 'error',
            message: 'Error: ' + err.message
          });
        }
        break;

      // ── Eliminar proyecto ──
      case 'deleteProject':
        try {
          const result = await deleteProject(msg.projectId);
          if (result.success) {
            widget.postMessage({
              type: 'projectDeleted',
              projectId: msg.projectId
            });
          } else {
            widget.postMessage({
              type: 'error',
              message: 'Error eliminando: ' + (result.error || '')
            });
          }
        } catch (err) {
          widget.postMessage({
            type: 'error',
            message: 'Error: ' + err.message
          });
        }
        break;

      // ── Sincronizar Drive ──
      case 'syncDrive':
        try {
          widget.postMessage({
            type: 'syncProgress',
            message: '⏳ Sincronizando… puede tardar varios minutos'
          });
          const result = await syncDriveToWix();
          widget.postMessage({
            type: 'syncComplete',
            log: result.log,
            success: result.success
          });
        } catch (err) {
          widget.postMessage({
            type: 'syncError',
            error: err.message
          });
        }
        break;

      default:
        console.log('[PageCode] Mensaje no reconocido:', msg.type);
    }
  });
});