/* ==========================================================================
   Cookies, consentimento (LGPD) e eventos de lead do Google Analytics 4
   --------------------------------------------------------------------------
   - O Google Analytics SÓ é carregado depois que a pessoa clica em "Aceitar".
   - A escolha fica salva no navegador (localStorage) por 12 meses.
   - A pessoa pode mudar de ideia a qualquer momento em "Preferências de cookies"
     (link no rodapé de todas as páginas).
   - Eventos de lead (cliques em WhatsApp, agendamento e Hotmart) só são
     enviados com consentimento e NÃO levam nome, telefone nem mensagem.
   ========================================================================== */
(function () {
  'use strict';

  var GA_ID = 'G-XDW9LWSVWY';
  var CHAVE = 'll_consent_v1';
  var VALIDADE_MS = 365 * 24 * 60 * 60 * 1000; // 12 meses
  var gaCarregado = false;
  var consentido = false;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

  /* ---------- armazenamento da escolha ---------- */
  function lerEscolha() {
    try {
      var bruto = localStorage.getItem(CHAVE);
      if (!bruto) return null;
      var obj = JSON.parse(bruto);
      if (!obj || (obj.v !== 'granted' && obj.v !== 'denied')) return null;
      if (Date.now() - obj.t > VALIDADE_MS) return null; // expirou: pergunta de novo
      return obj.v;
    } catch (e) { return null; }
  }
  function salvarEscolha(valor) {
    try { localStorage.setItem(CHAVE, JSON.stringify({ v: valor, t: Date.now() })); } catch (e) {}
  }

  /* ---------- Google Analytics ---------- */
  function carregarGA() {
    consentido = true;
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
    if (gaCarregado) return;
    gaCarregado = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
  }

  function apagarCookiesGA() {
    var host = location.hostname;
    var partes = host.split('.');
    var dominios = ['', host, '.' + host];
    if (partes.length > 2) dominios.push('.' + partes.slice(-3).join('.'));
    if (partes.length > 1) dominios.push('.' + partes.slice(-2).join('.'));
    document.cookie.split(';').forEach(function (c) {
      var nome = c.split('=')[0].trim();
      if (nome === '_ga' || nome.indexOf('_ga_') === 0 || nome === '_gid') {
        dominios.forEach(function (d) {
          document.cookie = nome + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : '');
        });
      }
    });
  }

  function recusarGA() {
    var estavaAtivo = consentido;
    consentido = false;
    window.gtag('consent', 'update', { analytics_storage: 'denied' });
    apagarCookiesGA();
    return estavaAtivo;
  }

  /* ---------- eventos de lead ---------- */
  function enviar(nome, params) {
    if (!consentido || !gaCarregado) return;
    params.page_path = location.pathname;
    window.gtag('event', nome, params);
  }

  function posicaoDoLink(el) {
    if (el.closest('.wa-float')) return 'botao_flutuante';
    if (el.closest('.nav-wrap, nav.nav, header')) return 'menu';
    if (el.closest('footer')) return 'rodape';
    if (el.closest('.cta-final')) return 'cta_final';
    return 'conteudo';
  }

  document.addEventListener('click', function (ev) {
    var a = ev.target.closest ? ev.target.closest('a[href]') : null;
    if (!a) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (e) { return; }
    var host = url.hostname.replace(/^www\./, '');
    var posicao = posicaoDoLink(a);

    if (host === 'wa.me' || host === 'api.whatsapp.com') {
      enviar('generate_lead', { method: 'whatsapp', lead_position: posicao });
    } else if (
      (host === 'portal-liliane.vercel.app' && url.pathname.indexOf('/agendar') === 0) ||
      (host === location.hostname.replace(/^www\./, '') && url.pathname === '/agendar')
    ) {
      enviar('generate_lead', { method: 'agendamento_online', lead_position: posicao });
    } else if (/(^|\.)hotmart\.com$/.test(host) || host === 'hotm.io' || host === 'go.hotmart.com') {
      enviar('click_hotmart', { link_position: posicao, link_text: (a.textContent || '').trim().slice(0, 80) });
    }
  }, true);

  /* ---------- banner ---------- */
  var CSS = '' +
    '.ll-cookie{position:fixed;left:1rem;right:1rem;bottom:1rem;z-index:2147483000;max-width:520px;' +
    'background:#FAF3EC;color:#3B2E28;border:1px solid rgba(59,46,40,.16);border-radius:16px;' +
    'box-shadow:0 12px 40px rgba(59,46,40,.22);padding:1.15rem 1.25rem 1.1rem;' +
    'font:400 .92rem/1.55 "Work Sans",system-ui,-apple-system,"Segoe UI",sans-serif;' +
    'animation:llCookieIn .35s ease-out both}' +
    '@media(min-width:640px){.ll-cookie{right:auto;left:1.5rem;bottom:1.5rem}}' +
    '@keyframes llCookieIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}' +
    '.ll-cookie h2{margin:0 0 .35rem;font:600 1.05rem/1.3 "Fraunces",Georgia,serif;color:#3B2E28}' +
    '.ll-cookie p{margin:0 0 .9rem}' +
    '.ll-cookie a{color:#7E5449;text-decoration:underline;text-underline-offset:2px}' +
    '.ll-cookie-acoes{display:flex;gap:.6rem;flex-wrap:wrap}' +
    '.ll-cookie button{flex:1 1 140px;cursor:pointer;font:600 .92rem/1 "Work Sans",system-ui,sans-serif;' +
    'padding:.8rem 1rem;border-radius:999px;border:1.5px solid #7E5449;background:transparent;color:#7E5449;min-height:44px}' +
    '.ll-cookie button.ll-aceitar{background:#7E5449;color:#fff}' +
    '.ll-cookie button:hover{background:#7E5449;color:#fff}' +
    '.ll-cookie button:focus-visible,.ll-cookie a:focus-visible{outline:3px solid #96695C;outline-offset:3px}' +
    'button[data-cookie-prefs]{background:none;border:0;padding:0;margin:0;font:inherit;color:inherit;' +
    'text-decoration:underline;text-underline-offset:2px;cursor:pointer}' +
    '@media(prefers-reduced-motion:reduce){.ll-cookie{animation:none}}';

  function injetarCSS() {
    if (document.getElementById('ll-cookie-css')) return;
    var st = document.createElement('style');
    st.id = 'll-cookie-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function fecharBanner() {
    var b = document.getElementById('ll-cookie');
    if (b && b.parentNode) b.parentNode.removeChild(b);
  }

  function abrirBanner() {
    if (document.getElementById('ll-cookie')) return;
    injetarCSS();
    var b = document.createElement('div');
    b.id = 'll-cookie';
    b.className = 'll-cookie';
    b.setAttribute('role', 'dialog');
    b.setAttribute('aria-labelledby', 'll-cookie-titulo');
    b.setAttribute('aria-describedby', 'll-cookie-texto');
    b.innerHTML =
      '<h2 id="ll-cookie-titulo">Sua privacidade importa</h2>' +
      '<p id="ll-cookie-texto">Uso cookies de estatística (Google Analytics) apenas para entender quais conteúdos ajudam mais as pessoas ' +
      'e melhorar o site. Eles só são ativados se você aceitar, e você pode mudar de ideia quando quiser. ' +
      '<a href="/politica-de-privacidade">Política de Privacidade</a>.</p>' +
      '<div class="ll-cookie-acoes">' +
      '<button type="button" class="ll-recusar">Recusar</button>' +
      '<button type="button" class="ll-aceitar">Aceitar</button>' +
      '</div>';
    document.body.appendChild(b);

    b.querySelector('.ll-aceitar').addEventListener('click', function () {
      salvarEscolha('granted'); carregarGA(); fecharBanner();
    });
    b.querySelector('.ll-recusar').addEventListener('click', function () {
      salvarEscolha('denied'); recusarGA(); fecharBanner();
    });
  }

  /* ---------- início ---------- */
  function iniciar() {
    var escolha = lerEscolha();
    if (escolha === 'granted') carregarGA();
    else if (escolha === null) abrirBanner();

    document.addEventListener('click', function (ev) {
      var gatilho = ev.target.closest ? ev.target.closest('[data-cookie-prefs]') : null;
      if (gatilho) { ev.preventDefault(); injetarCSS(); abrirBanner(); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
