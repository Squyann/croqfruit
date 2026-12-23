// Décorations de saison : bonnet sur le logo, guirlande sous l'en-tête et, sur l'accueil, neige et étiquette de vœux.
// Chargé dans le <head> après layout.js, sur les pages publiques sauf la commande (commande.html), et sur la page
// admin « Décorations », qui réutilise la liste des thèmes. Styles : css/decor.css.
//
// Le thème vient de la table site_settings (colonne decor) : 'auto' = selon la date, 'none' = rien, sinon thème forcé.
// Rien n'est gardé dans le navigateur du visiteur. Si le réglage est illisible, rien n'est affiché.
//
// Ajouter une saison : une entrée dans DECOR_THEMES (la valeur doit être acceptée par la contrainte
// site_settings_decor_check : noel, hiver, printemps, ete, automne) et ses dessins.

// from / to : premier et dernier jour, « mois-jour ». Une période peut passer d'une année à l'autre.
const DECOR_THEMES = {
  noel: { label: 'Noël et Nouvel An', from: '12-01', to: '01-06', period: 'du 1er décembre au 6 janvier' },
};

const Decor = (() => {
  // Jour à Paris, « 2026-12-23 »
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });

  function themeForDate(day = today()) {
    const monthDay = day.slice(5);
    const match = Object.entries(DECOR_THEMES).find(([, { from, to }]) =>
      from <= to ? monthDay >= from && monthDay <= to : monthDay >= from || monthDay <= to);
    return match ? match[0] : null;
  }

  // Thème à afficher pour un réglage donné, ou null.
  function resolve(setting) {
    if (setting === 'auto') return themeForDate();
    return DECOR_THEMES[setting] ? setting : null;
  }

  // ---------- dessins ----------
  const HAT = `
      <path d="M14 56C17 30 31 9 52 8c21-1 35 13 37 33-8-7-16-9-23-8 4 7 6 15 6 23Z" fill="#CC3421"/>
      <path d="M66 33c-6-7-13-10-21-10 9-4 17-1 23 5 8 0 15 5 21 13-8-7-16-9-23-8Z" fill="#9E2415"/>
      <rect x="6" y="51" width="75" height="18" rx="9" fill="#fff" stroke="#CFC6AE" stroke-width="2.5"/>
      <circle cx="90" cy="45" r="10" fill="#fff" stroke="#CFC6AE" stroke-width="2.5"/>`;
  // Mêmes repères que les deux fichiers du logo (img/), pour que le bonnet reste en place à toutes les tailles.
  const HAT_HTML = `
    <svg class="decor-hat decor-hat-full" viewBox="0 0 480 283" aria-hidden="true"><g transform="translate(-38 80) rotate(-14) scale(1.45)">${HAT}</g></svg>
    <svg class="decor-hat decor-hat-mark" viewBox="0 0 96 65" aria-hidden="true"><g transform="translate(17 -9) rotate(-16) scale(.36)">${HAT}</g></svg>`;

  const HOLLY = `<svg viewBox="0 0 48 30" aria-hidden="true">
      <path d="M23 19C17 21 14 27 8 25c1-4-3-5-5-9 5 0 5-5 9-7 2 4 8 3 11 10Z" fill="#2F6E10"/>
      <path d="M25 19c6 2 9 8 15 6-1-4 3-5 5-9-5 0-5-5-9-7-2 4-8 3-11 10Z" fill="#4C8A1F"/>
      <circle cx="20.5" cy="20" r="4" fill="#CC3421"/><circle cx="28" cy="20.5" r="4" fill="#CC3421"/><circle cx="24" cy="14.5" r="4" fill="#DD4A34"/>
    </svg>`;

  const CRYSTAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5"/></svg>';

  // Flocons répartis sur toute la largeur ; départ décalé (délai négatif) pour que la neige tombe déjà à l'affichage.
  const SNOW_COUNT = 26; // un sur deux seulement sur petit écran (css/decor.css)
  function snowHtml() {
    return Array.from({ length: SNOW_COUNT }, (_, i) => {
      const left = ((i + Math.random()) / SNOW_COUNT) * 100;
      const duration = 11 + Math.random() * 9;
      const crystal = i % 6 === 2;
      const size = crystal ? 13 + Math.random() * 6 : 4 + Math.random() * 5;
      const style = `left:${left.toFixed(1)}%;--size:${size.toFixed(1)}px;--fall:${duration.toFixed(1)}s;--start:-${(Math.random() * duration).toFixed(1)}s;--sway:${(3 + Math.random() * 3).toFixed(1)}s;--alpha:${(0.5 + Math.random() * 0.4).toFixed(2)}`;
      return `<span class="decor-flake" style="${style}"><i${crystal ? '' : ' class="is-dot"'}>${crystal ? CRYSTAL : ''}</i></span>`;
    }).join('');
  }

  // « Joyeuses fêtes », puis « Bonne année 2027 » pendant le mois de janvier.
  function wishes() {
    const [year, month] = today().split('-');
    return month === '01' ? `Bonne année ${year}` : 'Joyeuses fêtes';
  }

  function element(className, html, tag = 'div') {
    const el = document.createElement(tag);
    el.className = `decor ${className}`;
    el.innerHTML = html;
    return el;
  }

  function showNoel() {
    document.querySelector('site-header .logo')?.insertAdjacentHTML('beforeend', HAT_HTML);

    const garland = element('decor-garland', '<span></span><span></span>');
    garland.setAttribute('aria-hidden', 'true');
    document.querySelector('site-header .site-head')?.after(garland);

    const panel = document.querySelector('.hero-panel');
    if (!panel) return;
    // Après le panneau vert (la neige passe devant lui) mais derrière le texte et les vagues.
    const snow = element('decor-snow', snowHtml());
    snow.setAttribute('aria-hidden', 'true');
    panel.after(snow, element('decor-tag', `<span>${HOLLY}${wishes()}</span>`, 'p'));
  }

  async function init() {
    // Espace d'administration : pas de décoration.
    if (!document.querySelector('site-header:not([variant="admin"])')) return;
    if (typeof supabaseClient === 'undefined' || !supabaseClient) return;
    const { data, error } = await supabaseClient.from('site_settings').select('decor').maybeSingle();
    if (error || !data) {
      console.error('Lecture du réglage des décorations :', error);
      return;
    }
    if (resolve(data.decor) === 'noel') showNoel();
  }
  document.addEventListener('DOMContentLoaded', init);

  return { themeForDate, resolve };
})();
