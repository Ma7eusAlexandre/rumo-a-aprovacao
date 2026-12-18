'use strict';
/* Login com Google e backup na nuvem — igual ao app de finanças: Firebase (plano grátis).
   Os dados de estudo ficam em usuarios/{seu id}/estudos/dados, separados das finanças.
   Só você lê e escreve os seus (login com Google + regras do Firestore).
   firebase-config.js só diz qual projeto usar; não é senha. */
const NUVEM = { CHAVE_SYNC: 'rumo-ultimo-sync', FB_VERSAO: '12.6.0' };

const Nuvem = (() => {
  let fb = null, usuarioAtual = null, ouvinte = null, aoMudar = null;
  let resolverPronto; const pronto = new Promise(r => { resolverPronto = r; });
  const caminho = () => fb.fsM.doc(fb.db, 'usuarios', usuarioAtual.uid, 'estudos', 'dados');

  async function iniciar() {
    if (!window.FIREBASE_CONFIG) { resolverPronto(); return; }
    try {
      const base = 'https://www.gstatic.com/firebasejs/' + NUVEM.FB_VERSAO + '/';
      const [appM, authM, fsM] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
      const app = appM.initializeApp(window.FIREBASE_CONFIG, 'rumo');
      const auth = authM.getAuth(app);
      fb = { authM, fsM, auth, db: fsM.getFirestore(app) };
      authM.getRedirectResult(auth).catch(() => {});
      authM.onAuthStateChanged(auth, u => {
        usuarioAtual = u;
        if (ouvinte) { ouvinte(); ouvinte = null; }
        // aviso quando outro aparelho salvar
        if (u) ouvinte = fsM.onSnapshot(caminho(), s => { if (!s.metadata.hasPendingWrites && aoMudar) aoMudar(); }, () => {});
        resolverPronto();
        if (aoMudar) aoMudar();
      });
    } catch (e) { console.warn('Nuvem indisponível:', e); resolverPronto(); }
  }
  iniciar();

  async function entrar() {
    if (!fb) { toast(navigator.onLine ? 'Aguarde um instante, carregando…' : 'Sem internet agora.'); return; }
    const p = new fb.authM.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    try { await fb.authM.signInWithPopup(fb.auth, p); }
    catch (e) {
      if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) await fb.authM.signInWithRedirect(fb.auth, p);
      else if (e.code !== 'auth/popup-closed-by-user') throw e;
    }
  }
  async function sair() { localStorage.removeItem(NUVEM.CHAVE_SYNC); if (fb) await fb.authM.signOut(fb.auth); }
  async function baixar() {
    if (!usuarioAtual) throw new Error('sem login');
    const s = await fb.fsM.getDoc(caminho());
    if (!s.exists()) return null;
    const d = s.data();
    return { dados: JSON.parse(d.json), atualizado: d.atualizado || 0 };
  }
  async function enviar(dados) {
    if (!usuarioAtual) throw new Error('sem login');
    // guarda como texto: o Firestore não aceita alguns formatos (listas dentro de listas, chaves com ponto)
    await fb.fsM.setDoc(caminho(), { json: JSON.stringify(dados), atualizado: dados.atualizado || Date.now() });
    localStorage.setItem(NUVEM.CHAVE_SYNC, String(dados.atualizado || 0));
  }
  return {
    pronto,
    get logado() { return !!usuarioAtual; },
    get email() { return usuarioAtual && usuarioAtual.email; },
    get erroLogin() { return ''; },
    get ultimoSync() { return +localStorage.getItem(NUVEM.CHAVE_SYNC) || 0; },
    set aoMudar(f) { aoMudar = f; },
    entrar, sair, baixar, enviar,
    async usuario() { await pronto; return usuarioAtual; },
  };
})();
