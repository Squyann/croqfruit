// Éléments communs à toutes les pages : en-tête, pied de page, menus d'espace.
//
// Chargé dans le <head> (script bloquant) : les balises <site-header>,
// <site-footer> et <dash-nav> sont remplies dès que le navigateur les lit,
// donc sans scintillement. Penser à toujours écrire la balise fermante.
//
// Pages dans un sous-dossier (admin/) : <html data-root="../"> pour que les
// liens restent valides.

// Coordonnées du commerçant : laisser vide tant qu'elles ne sont pas confirmées.
// Rien n'est affiché dans le pied de page pour une valeur vide.
const SITE = {
  email: '',
  phone: '',
  instagram: '',
};

const ROOT = document.documentElement.dataset.root || '';

// Lien « mot de passe oublié » arrivé sur une autre page (Supabase renvoie vers son « Site URL » quand l'adresse
// demandée n'est pas dans ses Redirect URLs) : on le transmet à la page de réinitialisation, jeton compris.
// Fait ici, dans le <head>, avant que la bibliothèque Supabase ne lise et n'efface le jeton de l'adresse.
if (/(^#|&)(type=recovery|error_code=otp_expired)/.test(window.location.hash)
    && !window.location.pathname.endsWith('/reinitialiser-mot-de-passe.html')) {
  window.location.replace(`${ROOT}reinitialiser-mot-de-passe.html${window.location.hash}`);
}

// Logo de la marque (img/) : version complète avec le nom, version courte (fruits seuls) sur mobile.
function logoImage(compactOnMobile = true) {
  const full = `<img class="logo-img" src="${ROOT}img/logo-croqfruits-240.webp" srcset="${ROOT}img/logo-croqfruits-240.webp 240w, ${ROOT}img/logo-croqfruits-480.webp 480w" sizes="120px" width="240" height="140" alt="CroqFruits">`;
  if (!compactOnMobile) return full;
  return `<picture><source media="(max-width: 760px)" srcset="${ROOT}img/logo-mark-96.webp 1x, ${ROOT}img/logo-mark-192.webp 2x" width="96" height="65">${full}</picture>`;
}

const icon = (paths, width = 1.8) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

const ICONS = {
  cart: icon('<path d="M3 4h2l2.2 10.2a1.6 1.6 0 0 0 1.6 1.3h8.4a1.6 1.6 0 0 0 1.6-1.2L20.5 8H6.1"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>'),
  user: icon('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.2-3.8 4.2-5.6 7.5-5.6s6.3 1.8 7.5 5.6"/>', 1.7),
  menu: icon('<path d="M4 7h16M4 12h16M4 17h16"/>', 2),
  search: icon('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>', 2),
  truck: icon('<path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7"/><circle cx="6.5" cy="17.5" r="1.7"/><circle cx="17" cy="17.5" r="1.7"/>'),
  leaf: icon('<path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15"/><path d="M5 19c3-4 6-7 9-9"/>'),
  basket: icon('<path d="M4 10h16l-1.6 8.4a2 2 0 0 1-2 1.6H7.6a2 2 0 0 1-2-1.6L4 10Z"/><path d="M8.5 10 11 4.5M15.5 10 13 4.5"/>'),
  card: icon('<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/>'),
  home: icon('<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/>'),
  grid: icon('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><circle cx="16.8" cy="16.8" r="2.8"/><path d="m19 19 1.5 1.5"/>'),
  arrow: icon('<path d="M5 12h14M13 6l6 6-6 6"/>', 2),
};

// Bandeau vert du haut : uniquement des informations vérifiées (zone et paiement : voir la page Livraison).
const TOPBAR_ITEMS = [
  ['truck', 'Livraison dans les Yvelines (78)', 'livraison.html'],
  ['leaf', 'Fruits et légumes frais'],
  ['basket', 'Commandes préparées à la main'],
  ['card', 'Paiement à la livraison, carte ou espèces', 'livraison.html'],
];

function searchForm(extraClass, id) {
  return `<form class="nav-search ${extraClass}" action="${ROOT}boutique.html" method="get" role="search">
      ${ICONS.search}
      <label class="sr-only" for="${id}">Rechercher un produit</label>
      <input id="${id}" type="search" name="q" placeholder="Rechercher un produit…" autocomplete="off" maxlength="60">
    </form>`;
}

class SiteHeader extends HTMLElement {
  connectedCallback() {
    let active = this.getAttribute('active') || '';
    const isAdmin = this.getAttribute('variant') === 'admin';

    if (isAdmin) {
      this.innerHTML = `
        <header class="site-head">
          <div class="wrap">
            <div class="nav">
              <a class="logo" href="${ROOT}admin/index.html">${logoImage(false)}<span class="admin-tag">Administration</span></a>
              <div class="nav-side nav-side-end">
                <a class="account-link nav-site-link" href="${ROOT}index.html">Voir le site</a>
                <button type="button" class="btn btn-dark btn-sm" data-logout>Se déconnecter</button>
              </div>
            </div>
          </div>
        </header>`;
      return;
    }

    // Boutique ouverte sur un rayon (boutique.html?cat=Fruits) : c'est ce rayon qui est mis en avant.
    const params = new URLSearchParams(window.location.search);
    if (active === 'boutique' && params.get('cat')) active = `cat:${params.get('cat')}`;

    const item = (href, label, key) =>
      `<li><a href="${ROOT}${href}"${key === active ? ' aria-current="page"' : ''}>${label}</a></li>`;
    const tab = (href, label, iconName, key) =>
      `<a href="${ROOT}${href}"${key === active ? ' aria-current="page"' : ''}>${ICONS[iconName]}${label}</a>`;

    const topbar = TOPBAR_ITEMS.map(([iconName, text, href]) => href
      ? `<a class="topbar-item" href="${ROOT}${href}">${ICONS[iconName]}${text}</a>`
      : `<span class="topbar-item">${ICONS[iconName]}${text}</span>`).join('');

    this.innerHTML = `
      <div class="topbar"><div class="wrap topbar-inner">${topbar}</div></div>
      <header class="site-head">
        <div class="wrap">
          <div class="nav">
            <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="nav-main" aria-label="Ouvrir le menu">${ICONS.menu}</button>
            <a class="logo" href="${ROOT}index.html">${logoImage()}</a>
            <nav class="nav-main" id="nav-main" aria-label="Navigation principale">
              <ul class="nav-links">
                ${item('index.html', 'Accueil', 'accueil')}
                ${item('boutique.html', 'Boutique', 'boutique')}
                ${item('boutique.html?cat=Fruits', 'Fruits', 'cat:Fruits')}
                ${item('boutique.html?cat=L%C3%A9gumes', 'Légumes', 'cat:Légumes')}
                ${item('boutique.html?cat=Paniers', 'Paniers', 'cat:Paniers')}
                ${item('boutique.html?cat=%C3%89picerie', 'Épicerie', 'cat:Épicerie')}
                <li data-admin-link hidden><a href="${ROOT}admin/index.html">Administration</a></li>
              </ul>
              ${searchForm('nav-search-menu', 'search-menu')}
            </nav>
            ${searchForm('nav-search-bar', 'search-bar')}
            <div class="nav-side">
              <a class="account-link" href="${ROOT}admin/index.html" data-admin-link hidden>Administration</a>
              <a class="icon-link" href="${ROOT}connexion.html" data-auth-link aria-label="Se connecter">${ICONS.user}<span class="sr-only" data-auth-label>Se connecter</span></a>
              <a class="icon-link" href="${ROOT}panier.html" data-cart-trigger aria-label="Voir le panier">
                ${ICONS.cart}
                <span class="cart-badge" data-cart-badge hidden>0</span>
              </a>
            </div>
          </div>
        </div>
      </header>
      <nav class="tabbar" aria-label="Accès rapide">
        ${tab('index.html', 'Accueil', 'home', 'accueil')}
        ${tab('boutique.html', 'Produits', 'grid', 'boutique')}
        ${tab('boutique.html?cat=Paniers', 'Paniers', 'basket', 'cat:Paniers')}
        ${tab('compte.html', 'Compte', 'user', 'compte')}
      </nav>`;
    document.documentElement.classList.add('has-tabbar');

    // Recherche déjà faite (boutique.html?q=…) : on la remet dans les champs.
    const query = params.get('q');
    if (query) this.querySelectorAll('.nav-search input').forEach((input) => { input.value = query; });

    const header = this.querySelector('header');
    const toggle = this.querySelector('.nav-toggle');
    const setOpen = (open) => {
      header.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    };
    toggle.addEventListener('click', () => setOpen(!header.classList.contains('nav-open')));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') setOpen(false);
    });
    // Un clic en dehors du menu le referme ; un lien du menu aussi (ancre de la même page).
    document.addEventListener('click', (event) => {
      if (!event.target.closest('.nav') || event.target.closest('.nav-links a')) setOpen(false);
    });
  }
}

class SiteFooter extends HTMLElement {
  connectedCallback() {
    const contact = [
      SITE.email && `<a href="mailto:${SITE.email}">${SITE.email}</a>`,
      SITE.phone && `<a href="tel:${SITE.phone.replace(/\s/g, '')}">${SITE.phone}</a>`,
      SITE.instagram && `<a href="${SITE.instagram}" rel="noopener">Instagram</a>`,
    ].filter(Boolean).join('');

    const link = (href, label) => `<a href="${ROOT}${href}">${label}</a>`;

    this.innerHTML = `
      <footer class="site-foot">
        <div class="wrap">
          <div class="foot-cta">
            <div>
              <h2>Envie de croquer dans du frais&nbsp;?</h2>
              <p>Des fruits et légumes choisis par votre primeur, préparés à la main et livrés chez vous.</p>
            </div>
            <div class="foot-cta-actions">
              <a class="btn btn-dark btn-lg" href="${ROOT}boutique.html">Voir les produits ${ICONS.arrow}</a>
              <a class="btn btn-ghost btn-lg" href="${ROOT}inscription.html">Créer mon compte</a>
            </div>
          </div>
        </div>
        <div class="wrap footer-grid">
          <div>
            <a class="foot-logo" href="${ROOT}index.html">${logoImage(false)}</a>
            <p class="footer-tagline">Fruits et légumes sélectionnés par votre primeur auprès de producteurs, livrés chez vous.</p>
            ${contact ? `<div class="footer-col footer-contact">${contact}</div>` : ''}
          </div>
          <div class="footer-col">
            <h5>Le service</h5>
            ${link('boutique.html', 'Boutique')}
            ${link('livraison.html', 'Livraison')}
            ${link('index.html#comment', 'Comment ça marche')}
            ${link('a-propos.html', 'Qui sommes-nous')}
            ${link('faq.html', 'Questions fréquentes')}
            ${link('contact.html', 'Contact')}
          </div>
          <div class="footer-col">
            <h5>Mon espace</h5>
            ${link('compte.html', 'Mon compte')}
            ${link('compte-commandes.html', 'Mes commandes')}
            ${link('panier.html', 'Mon panier')}
          </div>
          <div class="footer-col">
            <h5>Informations</h5>
            ${link('cgv.html', 'Conditions générales de vente')}
            ${link('mentions-legales.html', 'Mentions légales')}
            ${link('politique-confidentialite.html', 'Politique de confidentialité')}
            ${link('cookies.html', 'Cookies')}
          </div>
        </div>
        <div class="wrap footer-bottom">
          <span>© ${new Date().getFullYear()} CroqFruits</span>
          <a href="#">Haut de page ↑</a>
        </div>
      </footer>`;
  }
}

const DASH_SETS = {
  account: {
    label: 'Mon espace',
    items: [
      ['compte.html', 'Aperçu', 'apercu'],
      ['compte-commandes.html', 'Mes commandes', 'commandes'],
      ['compte-informations.html', 'Mes informations', 'informations'],
      ['compte-adresses.html', 'Mes adresses', 'adresses'],
    ],
    extra: `<li data-admin-only hidden><a href="${ROOT}admin/index.html">Administration</a></li>
            <li><button type="button" class="dash-nav-muted" data-logout>Se déconnecter</button></li>`,
  },
  admin: {
    label: 'Administration',
    items: [
      ['admin/index.html', 'Tableau de bord', 'dashboard'],
      ['admin/commandes.html', 'Commandes', 'commandes'],
      ['admin/produits.html', 'Produits', 'produits'],
      ['admin/clients.html', 'Clients', 'clients'],
      ['admin/livraisons.html', 'Livraisons', 'livraisons'],
      ['admin/messages.html', 'Messages', 'messages'],
      ['admin/decorations.html', 'Décorations', 'decorations'],
    ],
    extra: `<li><a class="dash-nav-muted" href="${ROOT}index.html">Retour au site</a></li>`,
  },
};

class DashNav extends HTMLElement {
  connectedCallback() {
    const set = DASH_SETS[this.getAttribute('set')];
    if (!set) return;
    const active = this.getAttribute('active') || '';
    const items = set.items
      .map(([href, label, key]) => `<li><a href="${ROOT}${href}" data-nav="${key}"${key === active ? ' aria-current="page"' : ''}>${label}</a></li>`)
      .join('');
    this.innerHTML = `<nav class="dash-nav" aria-label="${set.label}"><ul>${items}${set.extra}</ul></nav>`;
  }
}

customElements.define('site-header', SiteHeader);
customElements.define('site-footer', SiteFooter);
customElements.define('dash-nav', DashNav);

// Apparition en douceur du contenu des blocs [data-animate] (page d'accueil, voir css/home.css), sauf si l'utilisateur
// a demandé à réduire les animations. Sans IntersectionObserver, tout reste visible.
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('reveal-on');
  document.addEventListener('DOMContentLoaded', () => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('[data-animate]').forEach((el) => observer.observe(el));
  });
}
