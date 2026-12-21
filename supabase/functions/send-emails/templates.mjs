// Modèles des emails de commande (texte + HTML).
// Tout ce que saisit un client (nom, adresse, instructions, noms de produits) est échappé avant d'entrer dans le HTML,
// et nettoyé des retours à la ligne avant d'entrer dans un objet d'email.

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

/** Une seule ligne : pas de retour à la ligne ni de tabulation (objet de l'email, noms). */
export function oneLine(value) {
  return String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim();
}

export function formatEuros(value) {
  return `${Number(value).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}

export function formatOrderNumber(number) {
  return `CF-${String(number).padStart(5, '0')}`;
}

/** '2026-11-02' → 'lundi 2 novembre' (sans décalage de fuseau). */
export function formatDay(isoDay) {
  const [year, month, day] = String(isoDay).split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
}

/** 1.5, 'kg' → '1,5 kg' ; 2, 'barquette' → '2 barquettes' (comme sur le site, js/utils.js). */
export function formatQty(qty, unit) {
  const n = Number(qty);
  const number = n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  if (unit === 'kg') return `${number} kg`;
  return `${number} ${oneLine(unit)}${n >= 2 ? 's' : ''}`;
}

/** '09:00:00' → '9h00'. */
export function formatTime(time) {
  const [hours, minutes] = String(time).split(':');
  return `${Number(hours)}h${minutes}`;
}

function formatAddress(order) {
  return [order.address_line1, order.address_line2, `${order.postal_code} ${order.city}`].filter(Boolean).join(', ');
}

const PAYMENT_LABELS = { unpaid: 'à régler', paid: 'payée', refunded: 'remboursée' };

/** Adresse du site (sans « / » final), ou '' si elle n'est pas renseignée ou n'est pas en http(s). */
function cleanSiteUrl(siteUrl) {
  const url = String(siteUrl ?? '').trim().replace(/\/+$/, '');
  return /^https?:\/\/[^\s"'<>]+$/.test(url) ? url : '';
}

// Mêmes couleurs que le site (voir css/style.css) : corail sur fond crème.
const BRAND = '#D2441A';
const INK = '#241812';
const INK_SOFT = '#6F5D54';
const LINE = '#EFE3D7';
const PAPER = '#FFFBF7';
const PAPER_DEEP = '#F7EEE5';

// Promo appliquée sur une ligne (colonnes discount et promo_label de order_items).
function hasDiscount(item) {
  return Number(item.discount) > 0;
}
function promoHtml(item) {
  return hasDiscount(item)
    ? `<br><span style="color:${INK_SOFT};font-size:13px">Promo ${escapeHtml(oneLine(item.promo_label ?? ''))} : −${escapeHtml(formatEuros(item.discount))}</span>`
    : '';
}
function discountRowHtml(order) {
  return Number(order.discount_total) > 0
    ? `<tr><td style="padding:8px 0;color:${INK_SOFT}">Dont promotions</td><td style="padding:8px 0;text-align:right">−${escapeHtml(formatEuros(order.discount_total))}</td></tr>`
    : '';
}

function itemsHtml(order) {
  const rows = (order.order_items ?? [])
    .map(
      (item) => `
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid ${LINE}">${escapeHtml(item.product_name)}<br><span style="color:${INK_SOFT};font-size:13px">${escapeHtml(formatQty(item.quantity, item.unit))} × ${escapeHtml(formatEuros(item.unit_price))} / ${escapeHtml(item.unit)}</span>${promoHtml(item)}</td>
          <td style="padding:8px 0;border-bottom:1px solid ${LINE};text-align:right;white-space:nowrap">${escapeHtml(formatEuros(item.line_total))}</td>
        </tr>`
    )
    .join('');

  const fee = Number(order.delivery_fee) > 0 ? formatEuros(order.delivery_fee) : 'Offerte';
  return `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:15px">
        ${rows}
        <tr><td style="padding:8px 0;color:${INK_SOFT}">Sous-total</td><td style="padding:8px 0;text-align:right">${escapeHtml(formatEuros(order.subtotal))}</td></tr>
        ${discountRowHtml(order)}
        <tr><td style="padding:8px 0;color:${INK_SOFT}">Livraison</td><td style="padding:8px 0;text-align:right">${escapeHtml(fee)}</td></tr>
        <tr><td style="padding:10px 0;font-weight:bold;font-size:17px">Total</td><td style="padding:10px 0;text-align:right;font-weight:bold;font-size:17px">${escapeHtml(formatEuros(order.total))}</td></tr>
      </table>`;
}

function itemsText(order) {
  const lines = (order.order_items ?? []).map(
    (item) => `- ${oneLine(item.product_name)} : ${formatQty(item.quantity, item.unit)} × ${formatEuros(item.unit_price)} / ${oneLine(item.unit)}`
      + (hasDiscount(item) ? `, promo ${oneLine(item.promo_label ?? '')} −${formatEuros(item.discount)}` : '')
      + ` = ${formatEuros(item.line_total)}`
  );
  const fee = Number(order.delivery_fee) > 0 ? formatEuros(order.delivery_fee) : 'offerte';
  const saving = Number(order.discount_total) > 0 ? [`Dont promotions : −${formatEuros(order.discount_total)}`] : [];
  return [...lines, '', `Sous-total : ${formatEuros(order.subtotal)}`, ...saving, `Livraison : ${fee}`, `Total : ${formatEuros(order.total)}`].join('\n');
}

function layout({ title, intro, bodyHtml, linkUrl, linkLabel, footer }) {
  const button = linkUrl
    ? `<p style="margin:24px 0 0"><a href="${escapeHtml(linkUrl)}" style="display:inline-block;background:${BRAND};color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:999px;font-weight:bold">${escapeHtml(linkLabel)}</a></p>`
    : '';
  return `<!doctype html>
<html lang="fr">
<body style="margin:0;padding:24px;background:${PAPER};font-family:Arial,Helvetica,sans-serif;color:${INK}">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
    <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border:1px solid ${LINE};border-radius:16px;overflow:hidden">
      <tr><td style="padding:28px 28px 8px">
        <div style="font-size:20px;font-weight:bold;letter-spacing:-0.5px;color:${INK}">Croq<span style="color:${BRAND}">Fruits</span></div>
        <h1 style="margin:10px 0 0;font-size:24px;line-height:1.25">${escapeHtml(title)}</h1>
        <p style="margin:12px 0 0;font-size:15px;line-height:1.5">${intro}</p>
      </td></tr>
      <tr><td style="padding:8px 28px 28px">${bodyHtml}${button}</td></tr>
      <tr><td style="padding:16px 28px;background:${PAPER_DEEP};font-size:12px;color:${INK_SOFT};line-height:1.5">${escapeHtml(footer)}</td></tr>
    </table>
  </td></tr></table>
</body>
</html>`;
}

function deliveryHtml(order) {
  const notes = order.delivery_notes
    ? `<br><span style="color:${INK_SOFT}">Instructions : ${escapeHtml(order.delivery_notes)}</span>`
    : '';
  return `
      <h2 style="margin:20px 0 6px;font-size:16px">Livraison</h2>
      <p style="margin:0;font-size:15px;line-height:1.5">${escapeHtml(formatDay(order.delivery_date))}, de ${escapeHtml(formatTime(order.slot_start))} à ${escapeHtml(formatTime(order.slot_end))}<br>${escapeHtml(formatAddress(order))}${notes}</p>
      <h2 style="margin:20px 0 6px;font-size:16px">Votre commande</h2>`;
}

// La commande est validée par SMS par le primeur (voir le README, « Validation des commandes par SMS »).
function smsNoticeHtml(order) {
  return `
      <p style="margin:16px 0 0;padding:12px 14px;background:${PAPER_DEEP};border-radius:12px;font-size:14px;line-height:1.5"><strong style="color:${BRAND}">Prochaine étape :</strong> votre primeur vérifie votre commande et vous envoie un SMS au ${escapeHtml(oneLine(order.customer_phone))} pour la valider.</p>`;
}

function smsNoticeText(order) {
  return `Prochaine étape : votre primeur vérifie votre commande et vous envoie un SMS au ${oneLine(order.customer_phone)} pour la valider.`;
}

// Paiement à la livraison uniquement, pour l'instant (voir les CGV, article 6).
const PAYMENT_NOTICE = 'Règlement à la livraison, par carte bancaire ou en espèces : rien n\'est à payer en ligne.';

function deliveryText(order) {
  const lines = [
    `Livraison : ${formatDay(order.delivery_date)}, de ${formatTime(order.slot_start)} à ${formatTime(order.slot_end)}`,
    `Adresse : ${formatAddress(order)}`,
  ];
  if (order.delivery_notes) lines.push(`Instructions : ${oneLine(order.delivery_notes)}`);
  return lines.join('\n');
}

/**
 * Email envoyé au client quand sa commande est enregistrée.
 * @param {object} order commande avec ses lignes (order_items)
 * @param {{ siteUrl?: string }} [options]
 */
export function renderOrderConfirmation(order, { siteUrl } = {}) {
  const base = cleanSiteUrl(siteUrl);
  const number = formatOrderNumber(order.number);
  const name = oneLine(order.customer_name);
  const link = base ? `${base}/compte-commande.html?id=${encodeURIComponent(order.id)}` : '';

  const html = layout({
    title: 'Merci pour votre commande',
    intro: `Bonjour ${escapeHtml(name)}, votre commande <strong>${escapeHtml(number)}</strong> est bien enregistrée.`,
    bodyHtml:
      smsNoticeHtml(order) +
      deliveryHtml(order) +
      itemsHtml(order) +
      `<p style="margin:16px 0 0;font-size:14px;line-height:1.5;color:${INK_SOFT}">${escapeHtml(PAYMENT_NOTICE)}</p>`,
    linkUrl: link,
    linkLabel: 'Suivre ma commande',
    footer: 'Cet email vous a été envoyé automatiquement suite à votre commande sur CroqFruits.',
  });

  const text = [
    `Bonjour ${name},`,
    '',
    `Votre commande ${number} est bien enregistrée.`,
    smsNoticeText(order),
    '',
    deliveryText(order),
    '',
    'Votre commande :',
    itemsText(order),
    '',
    PAYMENT_NOTICE,
    ...(link ? ['', `Suivre ma commande : ${link}`] : []),
    '',
    'Cet email vous a été envoyé automatiquement suite à votre commande sur CroqFruits.',
  ].join('\n');

  return { subject: `Confirmation de votre commande ${number}`, html, text };
}

/**
 * Email envoyé aux administrateurs à chaque nouvelle commande.
 * @param {object} order commande avec ses lignes (order_items)
 * @param {{ siteUrl?: string }} [options]
 */
export function renderOrderAlert(order, { siteUrl } = {}) {
  const base = cleanSiteUrl(siteUrl);
  const number = formatOrderNumber(order.number);
  const name = oneLine(order.customer_name);
  const payment = PAYMENT_LABELS[order.payment_status] ?? order.payment_status;
  const link = base ? `${base}/admin/commande.html?id=${encodeURIComponent(order.id)}` : '';

  const customerHtml = `
      <h2 style="margin:20px 0 6px;font-size:16px">Client</h2>
      <p style="margin:0;font-size:15px;line-height:1.5">${escapeHtml(name)}<br>${escapeHtml(oneLine(order.customer_email))}<br>${escapeHtml(oneLine(order.customer_phone))}</p>`;

  const html = layout({
    title: `Nouvelle commande ${number}`,
    intro: `Une commande de <strong>${escapeHtml(formatEuros(order.total))}</strong> vient d'être passée (règlement : ${escapeHtml(payment)}). Elle est <strong>à valider par SMS</strong> depuis sa fiche.`,
    bodyHtml: customerHtml + deliveryHtml(order) + itemsHtml(order),
    linkUrl: link,
    linkLabel: 'Ouvrir la commande',
    footer: 'Alerte automatique de CroqFruits, envoyée aux comptes administrateur.',
  });

  const text = [
    `Nouvelle commande ${number} : ${formatEuros(order.total)} (règlement : ${payment}). À valider par SMS depuis sa fiche.`,
    '',
    `Client : ${name}`,
    `Email : ${oneLine(order.customer_email)}`,
    `Téléphone : ${oneLine(order.customer_phone)}`,
    '',
    deliveryText(order),
    '',
    'Commande :',
    itemsText(order),
    ...(link ? ['', `Ouvrir la commande : ${link}`] : []),
  ].join('\n');

  return { subject: `Nouvelle commande ${number} · ${name} · ${formatEuros(order.total)}`, html, text };
}
