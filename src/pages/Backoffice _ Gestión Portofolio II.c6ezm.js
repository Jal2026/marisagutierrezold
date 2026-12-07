// Código de página - Widget de Gestión de Proyectos
// VERSION 21
// Elementos necesarios en la página:
//   #html1 — HtmlComponent (pegar el contenido de widget.html)
//   #btnSync — Botón pequeño (oculto o discreto, opcional)

import { syncDriveToWix, getProjects, updateProject, toggleVisibility, deleteProject } from 'backend/googleDriveService.web';

$w.onReady(function () {
  // Escuchar mensajes del widget HTML
  $w('#html1').onMessage((event) => {
    const msg = event.data;
    if (!msg || !msg.type) return;

    switch (msg.type) {

      case 'loadProjects':
        handleLoadProjects();
        break;

      case 'sync':
        handleSync();
        break;

      case 'updateProject':
        handleUpdate(msg.data);
        break;

      case 'toggleVisibility':
        handleToggle(msg.data.projectId);
        break;

      case 'deleteProject':
        handleDelete(msg.data.projectId);
        break;
    }
  });

  // Cargar proyectos iniciales
  handleLoadProjects();
});

// ===== CARGAR PROYECTOS =====
async function handleLoadProjects() {
  try {
    const result = await getProjects();
    if (result.success) {
      $w('#html1').postMessage({ type: 'projectsLoaded', data: result.items });
    } else {
      $w('#html1').postMessage({ type: 'error', data: result.error });
    }
  } catch (err) {
    $w('#html1').postMessage({ type: 'error', data: err.message });
  }
}

// ===== SINCRONIZAR =====
async function handleSync() {
  try {
    const result = await syncDriveToWix();
    if (result.log) {
      result.log.forEach(line => {
        $w('#html1').postMessage({ type: 'syncLog', data: { line } });
      });
    }
    $w('#html1').postMessage({ type: 'syncDone', data: {} });
  } catch (err) {
    $w('#html1').postMessage({ type: 'syncLog', data: { line: '💥 Error: ' + err.message } });
    $w('#html1').postMessage({ type: 'syncDone', data: {} });
  }
}

// ===== ACTUALIZAR PROYECTO =====
async function handleUpdate(projectData) {
  try {
    const result = await updateProject(projectData);
    if (result.success) {
      $w('#html1').postMessage({ type: 'projectUpdated', data: {} });
    } else {
      $w('#html1').postMessage({ type: 'error', data: result.error });
    }
  } catch (err) {
    $w('#html1').postMessage({ type: 'error', data: err.message });
  }
}

// ===== TOGGLE VISIBILIDAD =====
async function handleToggle(projectId) {
  try {
    const result = await toggleVisibility(projectId);
    if (result.success) {
      $w('#html1').postMessage({ type: 'visibilityToggled', data: { visible: result.visible } });
    } else {
      $w('#html1').postMessage({ type: 'error', data: result.error });
    }
  } catch (err) {
    $w('#html1').postMessage({ type: 'error', data: err.message });
  }
}

// ===== BORRAR PROYECTO =====
async function handleDelete(projectId) {
  try {
    const result = await deleteProject(projectId);
    if (result.success) {
      $w('#html1').postMessage({ type: 'projectDeleted', data: {} });
    } else {
      $w('#html1').postMessage({ type: 'error', data: result.error });
    }
  } catch (err) {
    $w('#html1').postMessage({ type: 'error', data: err.message });
  }
}