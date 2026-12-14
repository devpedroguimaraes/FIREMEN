/* FIREMEN: PWA install and Web Push registration. */
(() => {
  let installPrompt = null;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); installPrompt = event;
    const btn = document.getElementById('firemen-install-button'); if (btn) btn.hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    const status = document.getElementById('install-status'); if (status) status.textContent = 'Aplicativo instalado com sucesso!';
    installPrompt = null;
  });
  const installBtn = document.getElementById('firemen-install-button');
  if (installBtn) installBtn.addEventListener('click', async () => {
    if (!installPrompt) { document.getElementById('install-status').textContent = 'Use as instruções de instalação desta página para seu dispositivo.'; return; }
    installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; installBtn.hidden = true;
  });
  // Popup interno do FIREMEN: busca comunicados não vistos e registra a leitura
  // quando o usuário abre a área de avisos ou fecha/dismiss o popup.
  const csrf = () => document.querySelector('meta[name="csrf-token"]')?.content || '';
  let popupBusy = false;
  const soundPreferenceKey = 'firemen_notice_sound';
  const soundEnabled = () => localStorage.getItem(soundPreferenceKey) !== 'off';
  async function playNoticeSound() {
    if (!soundEnabled()) return false;
    try {
      const audio = new Audio('/assets/notification.wav');
      audio.volume = 0.85;
      await audio.play();
      return true;
    } catch (_) { return false; }
  }
  async function checkUnreadNotices() {
    if (popupBusy || !document.body || document.visibilityState === 'hidden') return;
    try {
      const res = await fetch('/api/avisos/nao-vistos', {credentials:'same-origin', cache:'no-store'});
      if (!res.ok) return;
      const data = await res.json();
      const notice = (data.avisos || [])[0];
      if (notice) showNoticePopup(notice);
    } catch (_) { /* offline: polling retoma quando houver conexão */ }
  }
  async function markNoticeSeen(id) {
    try {
      await fetch('/api/avisos/marcar-vistos', {
        method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json','X-CSRF-Token':csrf()},
        body:JSON.stringify({ids:[id]})
      });
    } catch (_) {}
  }
  function showNoticePopup(notice) {
    if (popupBusy || document.getElementById('firemen-notice-popup')) return;
    popupBusy = true;
    // Tenta tocar o alerta; browsers móveis podem exigir interação do usuário.
    playNoticeSound();
    const overlay = document.createElement('div'); overlay.id='firemen-notice-popup';
    overlay.setAttribute('role','dialog'); overlay.setAttribute('aria-modal','true');
    overlay.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(4px)';
    const card=document.createElement('section');
    card.style.cssText='width:min(480px,100%);max-height:85vh;overflow:auto;background:#1c1c1f;color:#f7f7f7;border:1px solid #3c3c3f;border-radius:18px;padding:22px;box-shadow:0 24px 70px rgba(0,0,0,.55);font-family:system-ui,sans-serif';
    const kicker=document.createElement('div'); kicker.textContent='FIREMEN CURSOS · NOVO COMUNICADO'; kicker.style.cssText='color:#d99a24;font-weight:900;font-size:11px;letter-spacing:1.5px;margin-bottom:10px';
    const title=document.createElement('h2'); title.textContent=notice.titulo || 'Novo aviso'; title.style.cssText='font-size:22px;margin:0 0 10px';
    const body=document.createElement('p'); body.textContent=notice.mensagem || 'Há uma atualização disponível.'; body.style.cssText='font-size:14px;line-height:1.6;color:#d0d0d0;white-space:pre-wrap;margin:0 0 18px';
    const buttons=document.createElement('div'); buttons.style.cssText='display:flex;gap:10px;flex-wrap:wrap';
    const sound=document.createElement('button'); sound.type='button'; sound.textContent=soundEnabled()?'🔊 Som ativado':'🔇 Som desativado'; sound.style.cssText='width:100%;min-height:38px;border:1px solid #555;border-radius:9px;background:#242424;color:#eee;padding:8px;font-weight:700;margin-bottom:4px';
    sound.addEventListener('click',async()=>{ const enabled=!soundEnabled(); localStorage.setItem(soundPreferenceKey,enabled?'on':'off'); sound.textContent=enabled?'🔊 Som ativado':'🔇 Som desativado'; if(enabled){const played=await playNoticeSound(); if(!played) sound.textContent='🔊 Som ativado · toque novamente para testar'; }});
    const open=document.createElement('button'); open.type='button'; open.textContent='Abrir avisos'; open.style.cssText='flex:1;min-height:44px;border:0;border-radius:10px;background:#d71920;color:#fff;font-weight:900;padding:10px 14px';
    const close=document.createElement('button'); close.type='button'; close.textContent='Marcar como visto'; close.style.cssText='flex:1;min-height:44px;border:1px solid #555;border-radius:10px;background:#292929;color:#fff;font-weight:800;padding:10px 14px';
    const finish=async (go)=>{ await markNoticeSeen(notice.id); overlay.remove(); popupBusy=false; if(go) window.location.href='/area-aluno/avisos#aviso-'+notice.id; setTimeout(checkUnreadNotices,800); };
    open.addEventListener('click',()=>finish(true)); close.addEventListener('click',()=>finish(false));
    overlay.addEventListener('click',(e)=>{if(e.target===overlay) finish(false)});
    buttons.append(open,close); card.append(kicker,title,body,sound,buttons); overlay.append(card); document.body.append(overlay);
  }
  // Se o usuário abriu uma notificação Push nativa, registre como vista.
  const openedNoticeId = new URLSearchParams(location.search).get('notice_id');
  if (openedNoticeId && /^\d+$/.test(openedNoticeId)) {
    markNoticeSeen(openedNoticeId).finally(() => { const u=new URL(location.href); u.searchParams.delete('notice_id'); history.replaceState({},'',u.pathname+u.search+u.hash); });
  }
  checkUnreadNotices();
  setInterval(checkUnreadNotices, 45000);
  window.addEventListener('focus',checkUnreadNotices);
  window.addEventListener('online',checkUnreadNotices);

  // Ativa Push apenas para quem escolheu "Lembrar de mim" (sessão persistente).
  // A permissão do navegador exige gesto explícito: mostramos um modal com botão.
  async function maybePromptRememberPush() {
    try {
      const r = await fetch('/api/push/status', {credentials:'same-origin', cache:'no-store'});
      if (!r.ok) return;
      const state = await r.json();
      if (!state.loggedIn || !state.remember || !state.enabled || state.subscribed) return;
      if (Notification.permission === 'denied') return;
      if (sessionStorage.getItem('firemen_push_prompt_seen') === '1') return;
      sessionStorage.setItem('firemen_push_prompt_seen', '1');
      const box=document.createElement('div'); box.id='firemen-push-optin';
      box.style.cssText='position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:16px';
      const card=document.createElement('section'); card.style.cssText='max-width:430px;width:100%;background:#1c1c1f;color:#fff;border:1px solid #444;border-radius:16px;padding:22px;font-family:system-ui,sans-serif;box-shadow:0 20px 55px rgba(0,0,0,.5)';
      const h=document.createElement('h2'); h.textContent='Ative as notificações FIREMEN'; h.style.cssText='margin:0 0 10px;color:#d99a24';
      const p=document.createElement('p'); p.textContent='Como você marcou “Lembrar de mim”, pode receber avisos na barra de notificações do celular, tablet ou computador, mesmo sem estar com o FIREMEN aberto. Deseja ativar?'; p.style.cssText='line-height:1.55;color:#ddd;margin:0 0 16px';
      const yes=document.createElement('button'); yes.type='button'; yes.textContent='Ativar notificações'; yes.style.cssText='width:100%;padding:12px;border:0;border-radius:9px;background:#c91d25;color:white;font-weight:800;margin-bottom:9px';
      const no=document.createElement('button'); no.type='button'; no.textContent='Agora não'; no.style.cssText='width:100%;padding:11px;border:1px solid #555;border-radius:9px;background:#292929;color:white;font-weight:700';
      yes.addEventListener('click',async()=>{ yes.disabled=true; yes.textContent='Ativando…'; try { await activatePushSubscription(); p.textContent='Notificações ativadas neste dispositivo!'; yes.textContent='Ativado'; setTimeout(()=>box.remove(),900); } catch(err){ p.textContent=err.message || 'Não foi possível ativar. Tente novamente na página Instalar App.'; yes.disabled=false; yes.textContent='Tentar novamente'; } });
      no.addEventListener('click',()=>box.remove()); card.append(h,p,yes,no); box.append(card); document.body.append(box);
    } catch (_) {}
  }
  async function activatePushSubscription() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) throw new Error('Seu navegador não oferece suporte a notificações Push.');
    const permission=await Notification.requestPermission();
    if(permission!=='granted') throw new Error('Permissão não concedida. Ative as notificações nas configurações do navegador.');
    const reg=await navigator.serviceWorker.register('/service-worker.js',{scope:'/'});
    const keyRes=await fetch('/api/push/public-key',{credentials:'same-origin'}); const keyData=await keyRes.json();
    if(!keyData.enabled || !keyData.publicKey) throw new Error('Push ainda não está configurado no servidor.');
    let sub=await reg.pushManager.getSubscription();
    if(!sub) sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64ToUint8(keyData.publicKey)});
    const response=await fetch('/api/push/subscribe',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf()},body:JSON.stringify({subscription:sub.toJSON()})});
    const result=await response.json(); if(!response.ok || !result.ok) throw new Error(result.error || 'Falha ao registrar o dispositivo.');
    return true;
  }
  if (document.body && document.body.dataset.firemenPushPrompt !== 'off') maybePromptRememberPush();

  const pushBtn = document.getElementById('firemen-push-button');
  if (!pushBtn) return;
  const status = document.getElementById('push-status');
  const b64ToUint8 = (base64) => { const padding = '='.repeat((4 - base64.length % 4) % 4); const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, c => c.charCodeAt(0)); };
  pushBtn.addEventListener('click', async () => {
    try { await activatePushSubscription(); status.textContent='Notificações ativadas neste dispositivo!'; status.className='success'; }
    catch (err) { status.textContent=err.message || 'Erro ao ativar notificações.'; status.className='error'; }
  });
})();
