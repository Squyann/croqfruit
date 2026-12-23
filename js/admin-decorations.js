// Décorations de saison (admin) : automatique selon la date, un thème précis, ou aucune.
// Les thèmes viennent de js/decor.js ; le réglage est dans la table site_settings.
const decorForm = document.getElementById('decor-form');
const decorChoices = document.getElementById('decor-choices');
const decorSubmit = decorForm.querySelector('[type="submit"]');

function renderDecorChoices(current) {
  const now = Decor.themeForDate();
  const choices = [
    ['auto', 'Automatique', `Selon la date. En ce moment : ${now ? DECOR_THEMES[now].label : 'aucune décoration'}.`],
    ...Object.entries(DECOR_THEMES).map(([key, theme]) =>
      [key, theme.label, `Affiché en permanence, jusqu'à ce que vous changiez. En automatique : ${theme.period}.`]),
    ['none', 'Aucune', 'Le site reste sans décoration, toute l\'année.'],
  ];
  decorChoices.innerHTML = `<legend class="sr-only">Décoration à afficher</legend>${choices.map(([value, label, help]) => `
    <label class="choice">
      <input type="radio" name="decor" value="${value}"${value === current ? ' checked' : ''} required>
      <span><strong>${escapeHtml(label)}</strong><small>${escapeHtml(help)}</small></span>
    </label>`).join('')}`;
  decorChoices.disabled = false;
  decorSubmit.disabled = false;
}

decorForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const decor = new FormData(decorForm).get('decor');
  decorSubmit.disabled = true;
  const { data, error } = await supabaseClient.from('site_settings').update({ decor }).eq('id', true).select('decor');
  decorSubmit.disabled = false;
  if (error || !data?.length) {
    console.error('Enregistrement des décorations :', error);
    setNotice('Le réglage n\'a pas pu être enregistré. Réessayez dans un instant.', true);
    return;
  }
  const theme = Decor.resolve(decor);
  setNotice(theme ? `C'est enregistré. Le site affiche : ${DECOR_THEMES[theme].label}.` : 'C\'est enregistré. Le site n\'affiche aucune décoration.');
});

adminReady.then(async () => {
  const { data, error } = await supabaseClient.from('site_settings').select('decor').maybeSingle();
  if (error || !data) {
    console.error('Chargement des décorations :', error);
    decorChoices.innerHTML = '';
    setNotice('Impossible de charger le réglage. Rechargez la page.', true);
    return;
  }
  renderDecorChoices(data.decor);
});
