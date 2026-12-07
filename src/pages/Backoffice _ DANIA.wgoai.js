// =====================================================
// DANIA — Page Code: Consola IA
// =====================================================
// Elemento: #htmlDaniaConsole (HtmlComponent)
// Version: 1.0.0
// =====================================================

import { chatDania, cargarMensajes, listarSesiones, cargarConfigDania } from 'backend/daniaBackend.web';
import { currentMember } from 'wix-members';

const TAG = '[DaniaPage]';
let currentUserId = '';
let currentUserName = 'Usuario';

$w.onReady(function () {
  $w('#htmlDaniaConsole').onMessage(async (event) => {
    const msg = event.data;
    if (!msg || !msg.type) return;
    const send = function(type, data) {
      $w('#htmlDaniaConsole').postMessage(Object.assign({ type: type }, data));
    };

    // ─── Widget arranca ───
    if (msg.type === 'ready') {
      console.log(TAG + ' Inicializando DANIA...');

      // Identificar usuario
      try {
        const member = await currentMember.getMember();
        if (member) {
          currentUserId = member._id || '';
          const profile = member.profile || {};
          currentUserName = (profile.nickname || ((profile.firstName || '') + ' ' + (profile.lastName || '')).trim()) || 'Usuario';
        }
      } catch (e) {
        console.log(TAG + ' Sin sesión de miembro activa');
      }

      // Enviar datos de usuario al widget
      send('initUser', { userId: currentUserId, userName: currentUserName });

      // Cargar config + sesiones
      try {
        const configRes = await cargarConfigDania();
        const sesionesRes = await listarSesiones({ userId: currentUserId });

        send('configLoaded', {
          guardrails: (configRes.ok && configRes.guardrails) ? configRes.guardrails : [],
          sessions: (sesionesRes.ok && sesionesRes.sessions) ? sesionesRes.sessions : []
        });

        console.log(TAG + ' ✅ DANIA lista | Config: ' + (configRes.ok ? 'OK' : 'SIN CONFIG') + ' | Sesiones: ' + ((sesionesRes.sessions || []).length));
      } catch (e) {
        console.error(TAG + ' Error inicializando:', e.message);
        send('configLoaded', { guardrails: [], sessions: [] });
      }
      return;
    }

    // ─── Enviar mensaje (chat) ───
    if (msg.type === 'sendMessage') {
      console.log(TAG + ' Chat: ' + msg.message.substring(0, 40));
      try {
        const res = await chatDania({
          message: msg.message,
          sessionId: msg.sessionId || null,
          userId: currentUserId,
          userName: currentUserName
        });
        send('chatResponse', { payload: res });
      } catch (e) {
        console.error(TAG + ' Error chat:', e.message);
        send('error', { payload: { error: e.message } });
      }
      return;
    }

    // ─── Cargar mensajes de una sesión ───
    if (msg.type === 'loadChat') {
      try {
        const res = await cargarMensajes({ sessionId: msg.sessionId });
        send('messagesLoaded', { payload: res, sessionId: msg.sessionId });
      } catch (e) {
        send('error', { payload: { error: e.message } });
      }
      return;
    }

    console.warn(TAG + ' ⚠️ Tipo desconocido: ' + msg.type);
  });

  console.log(TAG + ' ✅ v1.0 listo');
});