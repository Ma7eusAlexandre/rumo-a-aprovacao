'use strict';
/* Login com Google e backup na nuvem (Supabase), sem biblioteca: só fetch.
   Cada usuário tem uma linha em dados_usuario (protegida por RLS: ninguém vê os dados de outro).
   A chave abaixo é a "publishable" do Supabase: feita para ficar no navegador. */
const NUVEM = {
  url: 'https://yrrzfpynmtgtazcffcku.supabase.co',
  chave: 'sb_publishable_uJ08VcA_xbw1E2jJC66J2w_z3zNWYwJ',
  CHAVE_SESSAO: 'rumo-sessao',
  CHAVE_SYNC: 'rumo-ultimo-sync',
};

const Nuvem = (() => {
  let sessao = null, erroLogin = '';
  try { sessao = JSON.parse(localStorage.getItem(NUVEM.CHAVE_SESSAO)); } catch (e) { sessao = null; }

  // Volta do Google: o Supabase devolve os tokens no endereço (#access_token=...). Guarda e limpa o endereço
  // antes de o app ler o # como nome de tela.
  (function lerRetorno() {
    const h = location.hash.slice(1);
    if (!/(^|&)(access_token|error)=/.test(h)) return;
    const p = new URLSearchParams(h);
    if (p.get('access_token')) {
      sessao = { access: p.get('access_token'), refresh: p.get('refresh_token'), expira: Date.now() + (+p.get('expires_in') || 3600) * 1000, email: '' };
      guardar();
    } else erroLogin = p.get('error_description') || p.get('error') || 'erro no login';
    history.replaceState(null, '', location.pathname + location.search + '#config');
  })();

  function guardar() { if (sessao) localStorage.setItem(NUVEM.CHAVE_SESSAO, JSON.stringify(sessao)); else localStorage.removeItem(NUVEM.CHAVE_SESSAO); }
  const cab = token => ({ apikey: NUVEM.chave, Authorization: 'Bearer ' + (token || NUVEM.chave), 'Content-Type': 'application/json' });

  async function token() {
    if (!sessao) return null;
    if (Date.now() < sessao.expira - 60000) return sessao.access;
    const r = await fetch(NUVEM.url + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: cab(), body: JSON.stringify({ refresh_token: sessao.refresh }) });
    if (!r.ok) { if (r.status === 400 || r.status === 401) { sessao = null; guardar(); } return null; }
    const j = await r.json();
    sessao = { ...sessao, access: j.access_token, refresh: j.refresh_token, expira: Date.now() + (j.expires_in || 3600) * 1000 };
    guardar();
    return sessao.access;
  }
  async function usuario() {
    const t = await token(); if (!t) return null;
    if (sessao.id && sessao.email) return { id: sessao.id, email: sessao.email };
    const r = await fetch(NUVEM.url + '/auth/v1/user', { headers: cab(t) });
    if (!r.ok) return null;
    const u = await r.json();
    sessao = { ...sessao, id: u.id, email: u.email || '' }; guardar();
    return { id: u.id, email: u.email };
  }
  function entrar() {
    const volta = location.origin + location.pathname;
    location.href = NUVEM.url + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(volta);
  }
  async function sair() {
    const t = sessao && sessao.access;
    sessao = null; guardar(); localStorage.removeItem(NUVEM.CHAVE_SYNC);
    if (t) fetch(NUVEM.url + '/auth/v1/logout', { method: 'POST', headers: cab(t) }).catch(() => {});
  }
  async function baixar() {
    const t = await token(); if (!t) throw new Error('sem login');
    const r = await fetch(NUVEM.url + '/rest/v1/dados_usuario?select=dados,atualizado', { headers: cab(t) });
    if (!r.ok) throw new Error('falha ao baixar (' + r.status + ')');
    const l = await r.json();
    return l[0] || null;
  }
  async function enviar(dados) {
    const u = await usuario(); if (!u) throw new Error('sem login');
    const r = await fetch(NUVEM.url + '/rest/v1/dados_usuario?on_conflict=user_id', {
      method: 'POST', headers: { ...cab(sessao.access), Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ user_id: u.id, dados, atualizado: dados.atualizado || Date.now() }),
    });
    if (!r.ok) throw new Error('falha ao enviar (' + r.status + ')');
    localStorage.setItem(NUVEM.CHAVE_SYNC, String(dados.atualizado || 0));
  }
  return {
    get logado() { return !!sessao; },
    get email() { return sessao && sessao.email; },
    get erroLogin() { const e = erroLogin; erroLogin = ''; return e; },
    get ultimoSync() { return +localStorage.getItem(NUVEM.CHAVE_SYNC) || 0; },
    entrar, sair, usuario, baixar, enviar,
  };
})();
