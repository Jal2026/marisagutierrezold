// backend/googleDriveService.web.js
// Sincronización Google Drive → Wix CMS + Gestión de proyectos
// VERSION 21

import { Permissions, webMethod } from 'wix-web-module';
import { elevate } from 'wix-auth';
import { files } from 'wix-media.v2';
import wixData from 'wix-data';
import {
  listFiles,
  getFileById
} from '@velo/google-drive-integration-backend';

// ============================================================
// CONFIGURACIÓN
// ============================================================
const ROOT_FOLDER_ID = '16qalat7FJYYvglpD3JPlqetysBYt9BBH';

const CATEGORY_MAP = {
  'Negocios': 'Negocios',
  'Residencial': 'Residencial',
  'DireccionArte': 'Dirección Arte',
  'Direccion Arte': 'Dirección Arte',
  'Dirección Artística': 'Dirección Arte',
  'Dirección Artistica': 'Dirección Arte',
  'DireccionArtistica': 'Dirección Arte',
};

// ============================================================
// HELPERS - Google Drive
// ============================================================
async function listSubFolders(parentFolderId) {
  const query = `'${parentFolderId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const fields = 'files(id, name, mimeType)';
  const result = await listFiles(query, fields);
  return result.files || [];
}

async function listImages(parentFolderId) {
  const query = `'${parentFolderId}' in parents and (mimeType contains 'image/') and trashed = false`;
  const fields = 'files(id, name, mimeType)';
  const result = await listFiles(query, fields);
  return result.files || [];
}

async function readDescripcion(parentFolderId) {
  try {
    const query = `'${parentFolderId}' in parents and name = 'descripcion.txt' and trashed = false`;
    const fields = 'files(id, name)';
    const result = await listFiles(query, fields);
    const txtFiles = result.files || [];
    if (txtFiles.length === 0) return '';
    const fileInfo = await getFileById(txtFiles[0].id, 'webContentLink');
    if (!fileInfo.webContentLink) return '';
    const { fetch } = await import('wix-fetch');
    const response = await fetch(fileInfo.webContentLink, { method: 'GET' });
    if (!response.ok) return '';
    const text = await response.text();
    return text.trim();
  } catch (e) {
    return '';
  }
}

async function uploadDriveImageToWix(fileId, fileName, log) {
  if (!fileName.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
    fileName = fileName + '.jpg';
  }
  const downloadUrl = `https://lh3.googleusercontent.com/d/${fileId}`;
  if (log) log.push(`   URL: ${downloadUrl}`);
  const elevatedImportFile = elevate(files.importFile);
  try {
    const result = await elevatedImportFile(downloadUrl, {
      displayName: fileName,
      mimeType: 'image/jpeg',
      mediaType: 'IMAGE'
    });
    if (log) log.push(`   ✅ OK`);
    return result.file;
  } catch (err) {
    if (log) log.push(`   ❌ ${err.message || JSON.stringify(err).substring(0, 100)}`);
    throw err;
  }
}

// ============================================================
// SYNC - Sincronizar Drive → CMS
// ============================================================
export const syncDriveToWix = webMethod(
  Permissions.Anyone,
  async () => {
    const log = [];
    log.push('🚀 Iniciando sincronización...');
    try {
      const catFolders = await listSubFolders(ROOT_FOLDER_ID);
      log.push(`📁 Categorías encontradas: ${catFolders.length}`);

      for (const catFolder of catFolders) {
        const categoryName = CATEGORY_MAP[catFolder.name] || catFolder.name;
        log.push(`\n── Categoría: "${catFolder.name}" → "${categoryName}"`);
        const projFolders = await listSubFolders(catFolder.id);
        log.push(`   📂 Proyectos: ${projFolders.length}`);

        for (const projFolder of projFolders) {
          log.push(`\n   ── Proyecto: "${projFolder.name}"`);
          try {
            let checkName = projFolder.name;
            if (checkName.includes('_')) {
              checkName = checkName.split('_')[0].trim();
            }
            const existing = await wixData.query('Tarifa').eq('title', checkName).find();
            if (existing.items.length > 0) {
              log.push(`   ⏭️ "${checkName}" ya existe, saltando.`);
              continue;
            }
            const images = await listImages(projFolder.id);
            log.push(`   🖼️ Imágenes: ${images.length}`);
            const descripcionText = await readDescripcion(projFolder.id);
            if (descripcionText) log.push(`   📝 Descripción encontrada`);
            if (images.length === 0) { log.push(`   ⚠️ Sin imágenes, saltando.`); continue; }

            const galleryItems = [];
            for (const img of images) {
              try {
                const wixImage = await uploadDriveImageToWix(img.id, img.name, null);
                const urlParts = wixImage.url.split('/media/');
                const mediaId = urlParts.length > 1 ? urlParts[1] : wixImage.url;
                const wixImageUrl = `wix:image://v1/${mediaId}/${encodeURIComponent(img.name)}#originWidth=${wixImage.width || 1500}&originHeight=${wixImage.height || 1000}`;
                galleryItems.push({ type: 'image', src: wixImageUrl, title: img.name });
                log.push(`   ✅ ${img.name}`);
              } catch (err) { log.push(`   ❌ ${img.name}: ${err.message}`); }
            }
            if (galleryItems.length === 0) { log.push(`   ⚠️ Ninguna imagen subida.`); continue; }

            let projectName = projFolder.name;
            let subCategory = '';
            if (projFolder.name.includes('_')) {
              const parts = projFolder.name.split('_');
              projectName = parts[0].trim();
              subCategory = parts.slice(1).join('_').trim();
            }
            const firstImageSrc = galleryItems[0].src;
            await wixData.insert('Tarifa', {
              title: projectName,
              ubicacin12: categoryName,
              ubicacin1: subCategory,
              descripcion: descripcionText,
              galera1: galleryItems,
              imagenDePortada: firstImageSrc,
              visible: true
            });
            log.push(`   ✅ Creado: "${projectName}" | ${subCategory} | ${galleryItems.length} imgs.`);
          } catch (err) { log.push(`   ❌ Error: ${err.message}`); }
        }
      }
      log.push('\n🏁 Sincronización completada.');
      return { success: true, log };
    } catch (error) {
      log.push(`\n💥 Error general: ${error.message}`);
      return { success: false, log, error: error.message };
    }
  }
);

// ============================================================
// GESTIÓN - Listar proyectos del CMS
// ============================================================
export const getProjects = webMethod(
  Permissions.Anyone,
  async () => {
    try {
      const result = await wixData.query('Tarifa').limit(200).find();
      return {
        success: true,
        items: result.items.map(item => ({
          _id: item._id,
          title: item.title,
          ubicacin12: item.ubicacin12 || '',
          ubicacin1: item.ubicacin1 || '',
          descripcion: item.descripcion || '',
          visible: item.visible !== false,
          imagenDePortada: item.imagenDePortada || '',
          galera1: item.galera1 || [],
          totalImages: (item.galera1 || []).length
        }))
      };
    } catch (error) {
      return { success: false, error: error.message, items: [] };
    }
  }
);

// ============================================================
// GESTIÓN - Actualizar proyecto
// ============================================================
export const updateProject = webMethod(
  Permissions.Anyone,
  async (projectData) => {
    try {
      // Solo actualizar campos editables
      const existing = await wixData.get('Tarifa', projectData._id);
      existing.title = projectData.title;
      existing.ubicacin12 = projectData.ubicacin12;
      existing.ubicacin1 = projectData.ubicacin1;
      existing.descripcion = projectData.descripcion;
      existing.visible = projectData.visible;
      existing.imagenDePortada = projectData.imagenDePortada;
      existing.galera1 = projectData.galera1;

      const result = await wixData.update('Tarifa', existing);
      return { success: true, item: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
);

// ============================================================
// GESTIÓN - Toggle visibilidad
// ============================================================
export const toggleVisibility = webMethod(
  Permissions.Anyone,
  async (projectId) => {
    try {
      const item = await wixData.get('Tarifa', projectId);
      item.visible = !item.visible;
      await wixData.update('Tarifa', item);
      return { success: true, visible: item.visible };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
);

// ============================================================
// GESTIÓN - Borrar proyecto
// ============================================================
export const deleteProject = webMethod(
  Permissions.Anyone,
  async (projectId) => {
    try {
      await wixData.remove('Tarifa', projectId);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
);