# CroqFruits

Site de livraison de fruits et légumes : un primeur qui achète ses produits auprès de producteurs et les livre chez des particuliers. Site statique (HTML / CSS / JavaScript, aucun outil de build), avec Supabase pour les produits, les comptes, les commandes et les messages. Les commandes sont **validées par SMS**, envoyé par le primeur depuis son téléphone (voir « Validation des commandes par SMS ») ; le site envoie par email, via Brevo, une confirmation au client et une alerte à l'administration (voir « Emails automatiques »).

**Avant l'ouverture : voir [A-FAIRE.md](A-FAIRE.md)** (réglages, contenu et informations à fournir, avec un questionnaire pour le primeur).

## Aperçu local

Ouvrir une page dans un navigateur, ou lancer un petit serveur depuis ce dossier :

```bash
python -m http.server 5173
```

## Mise en ligne (Hostinger)

Le site est hébergé chez Hostinger (adresse provisoire : `whitesmoke-parrot-345031.hostingersite.com`). Pour le mettre à jour, déposer **tous les fichiers** dans `public_html`, y compris `.htaccess` (fichier caché : l'afficher dans le gestionnaire de fichiers si besoin). Ne pas oublier les dossiers **`fonts/`** (polices du site) et **`img/`** (logo, visuels de l'accueil, photos des paniers). Les dossiers `supabase/` et `.claude/` et les fichiers `.md` ne sont pas nécessaires en ligne.

**Pourquoi un ancien style peut s'afficher.** Les navigateurs gardent en mémoire les fichiers CSS et JavaScript. Deux protections évitent qu'un visiteur voie une page neuve avec un ancien style :

- chaque page charge ses fichiers avec un numéro de version (`css/style.css?v=20261223b`). **Après toute modification d'un fichier CSS ou JS, changer ce numéro dans toutes les pages** (rechercher `?v=20261223b` et remplacer par la date du jour, dans tous les fichiers `.html`) : les navigateurs téléchargent alors la nouvelle version ;
- `.htaccess` demande aux navigateurs de revérifier pages, styles et scripts à chaque visite.

Si l'ancien style apparaît malgré tout : Ctrl + F5 dans le navigateur, et dans hPanel, vider le cache du CDN Hostinger.

**Sécurité (`.htaccess`).** Le fichier envoie aussi des en-têtes de sécurité : une politique de contenu (CSP) qui n'autorise que les scripts et styles du site et les échanges avec Supabase, l'interdiction d'afficher le site dans un cadre (protection de l'administration), le HTTPS obligatoire (HSTS) et quelques protections classiques. Conséquences à connaître :
- **aucun script ne doit être écrit directement dans une page** (`<script>…</script>` ou `onclick="…"`) : il serait bloqué. Tout le code est dans `js/` ;
- **ajouter un service externe** (statistiques, paiement en ligne, police Google…) demande de l'ajouter dans la ligne `Content-Security-Policy` de `.htaccess`, sinon il sera bloqué ;
- dans hPanel, activer **« Forcer HTTPS »** (section SSL) pour que `http://` redirige vers `https://` : le faire depuis Hostinger évite les boucles de redirection.

## Pages

| Zone | Pages | État |
|---|---|---|
| Vitrine | `index.html`, `boutique.html`, `livraison.html`, `a-propos.html`, `contact.html`, `faq.html`, `404.html` | contenu écrit ; textes à compléter signalés ; `livraison.html` affiche zones, créneaux et frais lus en base et vérifie le code postal ; le formulaire de `contact.html` enregistre les messages en base |
| Achat | `boutique.html` (voir ci-dessus), `panier.html`, `commande.html`, `commande-confirmee.html` | panier, commande et confirmation **fonctionnels**. Il n'y a pas de fiche produit : tout est dans la boutique |
| Compte | `connexion.html`, `inscription.html`, `mot-de-passe-oublie.html`, `reinitialiser-mot-de-passe.html` | fonctionnelles ; le lien de réinitialisation par email demande une configuration de Supabase (voir « Mot de passe oublié ») |
| Espace client | `compte.html`, `compte-commandes.html`, `compte-commande.html`, `compte-informations.html`, `compte-adresses.html` | protégé côté navigateur (redirige vers la connexion) ; entièrement fonctionnel : aperçu avec la dernière commande, historique et détail des commandes, carnet d'adresses, « Mes informations » (coordonnées, mot de passe, export des données, suppression du compte) |
| Légal | `cgv.html`, `mentions-legales.html`, `politique-confidentialite.html`, `cookies.html` | modèles à compléter et à faire valider |
| Administration | `admin/index.html`, `produits.html`, `produit-edition.html`, `clients.html`, `commandes.html`, `commande.html`, `livraisons.html` | **fonctionnelles**, réservées au rôle `admin` |

Les maquettes affichent un encadré « Maquette » et leurs boutons sont désactivés tant que la fonctionnalité n'existe pas.

## Administration

Un compte devient administrateur quand sa ligne `profiles.role` vaut `admin` (à positionner en SQL depuis le tableau de bord Supabase : `update public.profiles set role = 'admin' where email = '…';`). Depuis le site, **personne ne peut modifier ce champ**.

- Un admin voit un lien « Administration » dans l'en-tête et dans son espace client.
- Les pages `admin/` redirigent vers la connexion si on n'est pas connecté, et affichent « Accès réservé » pour un compte non-admin. **C'est un simple confort d'affichage** : la vraie protection est dans la base (règles RLS, testées) — un non-admin ne peut ni lire les produits masqués, ni la liste des clients, ni écrire quoi que ce soit.
- Produits : ajout, modification, masquage / mise en vente, suppression, photo (JPG, PNG ou WebP, 3 Mo max) envoyée dans le bucket `product-images`. Un produit masqué (`in_stock = false`) n'apparaît pas dans la boutique.
  **Quatre types de vente** : *au kilo* (le client choisit sa quantité par 0,5 kg : 0,5 kg, 1 kg, 1,5 kg…), *à la barquette*, *à la pièce* ou *au panier* (panier composé), par 1. **Quatre catégories** : Fruits, Légumes, Paniers, Épicerie (elles servent aux filtres de la boutique, dans cet ordre ; les paniers du moment s'affichent aussi en carrousel sur l'accueil).
  Chaque produit de la boutique affiche sa photo, son prix, sa provenance (facultative) et une petite bulle « i » avec sa description (facultative, la bulle n'apparaît que s'il y en a une). Pour un produit vendu à la barquette ou à la pièce, renseigner le **poids d'une unité en grammes** fait afficher aussi le prix au kilo (« soit 13,20 € / kg »).
  Sur chaque carte, le client règle la quantité avec − et + (1 kg, 1 barquette ou 1 pièce au départ), puis clique sur **Valider** pour la mettre dans son panier ; la carte rappelle ensuite « Dans votre panier : 1,5 kg ». Valider à nouveau remplace la quantité du panier.
  **Promotions** (section « Promotion » de la fiche produit) : quatre types au choix, avec un dernier jour facultatif (la promo s'arrête seule le lendemain, à l'heure de Paris) :
  - *réduction en pourcentage* (ex. -20 %) : la boutique affiche le prix barré et le nouveau prix ;
  - *X achetés = Y offerts* (ex. 3 achetés + 1 offert) : dans chaque groupe de 4 dans le panier, 1 est gratuit ;
  - *prix du lot* (ex. 3 pour 5 €) : chaque lot complet coûte 5 €, le reste au prix normal ; le prix du lot doit être inférieur au prix normal ;
  - *réduction dès X achetés* (ex. -20 % dès 3) : la réduction porte sur toute la quantité dès qu'on atteint 3.
  Au kilo, les quantités X et Y sont en kilos. Les promos sont signalées en rouge, couleur réservée à cet usage : contour de la carte, bandeau « PROMO » sur la photo, prix remisé et encadré du gain en euros (`promoBand` et `promoNote` dans `js/utils.js`). Elles passent en tête de la boutique et des sélections de l'accueil ; l'accueil affiche aussi une bannière tant qu'au moins une promo est en cours. La boutique a un filtre « Promos » avec leur nombre (`boutique.html?cat=promos`), et le panier montre la remise de chaque ligne, ce qu'il manque pour en profiter (« Ajoutez 1 pièce pour profiter de la promo. ») et le total « Dont promotions ». **La remise est toujours recalculée par la base au moment de la commande** (`private.promo_discount`) : le site ne fait que l'afficher. La liste des produits signale les promos en cours et les promos terminées (à retirer depuis la fiche).
  **Page d'accueil** : le bouton « Mettre en accueil » de la liste des produits (ou la case de la fiche produit) choisit les **paniers du moment (3 au plus)** et les **produits du moment (5 au plus)** ; la base refuse d'en mettre davantage. Sans choix, l'accueil montre les 3 derniers paniers et les 5 derniers produits ajoutés. Un produit masqué n'apparaît jamais sur l'accueil.
- Clients : liste des comptes inscrits (nom, email, date).
- Commandes : liste filtrable (recherche, statut, jour de livraison), fiche commande avec validation par SMS, changement de statut, suivi du règlement et note interne. Le menu affiche le nombre de commandes à valider (et de messages non lus), mis à jour chaque minute.
- Livraisons : tournées à venir, zones desservies et créneaux (voir ci-dessous).
- Messages : boîte de réception du formulaire de contact (voir ci-dessous).

## Décorations de saison

*Administration* > *Décorations* : **Automatique** (selon la date), un thème affiché en permanence, ou **Aucune**. Le réglage est dans la table `site_settings` (une seule ligne, lisible par tous, modifiable par un admin).

Thème disponible : **Noël et Nouvel An**, du 1er décembre au 6 janvier (heure de Paris). Bonnet sur le logo et guirlande lumineuse sur les pages publiques ; sur l'accueil, neige légère et étiquette « Joyeuses fêtes », puis « Bonne année » en janvier. Rien pendant la commande (`commande.html`) ni dans l'administration. Si l'appareil demande de réduire les animations, rien ne bouge et la neige n'est pas affichée. Tout est dans `js/decor.js` et `css/decor.css`, avec la marche à suivre pour ajouter une saison (la base accepte déjà `hiver`, `printemps`, `ete`, `automne`).

## Formulaire de contact

Le formulaire de `contact.html` enregistre chaque message dans la table `contact_messages`. **Le site n'envoie aucun email** : les messages se lisent dans l'administration (page « Messages », avec un compteur de messages non lus sur le tableau de bord), et le bouton « Répondre par email » ouvre la messagerie de l'admin. Un message ouvert est marqué comme lu ; l'admin peut aussi le marquer comme traité, le remettre en non lu ou le supprimer.

- **Antispam** : un champ caché que seuls les robots remplissent (leur envoi est ignoré sans rien enregistrer) et, côté base, au plus 3 messages par adresse email et par heure et 100 messages par heure au total. Si du spam passe malgré tout, la suite logique est d'ajouter un test anti-robot (par exemple Cloudflare Turnstile).
- **Conservation** : aucun message n'est supprimé automatiquement. La durée de conservation à annoncer figure dans la politique de confidentialité (ligne « Répondre à vos messages », zone surlignée) ; il faudra supprimer les anciens messages à la main, ou ajouter une purge automatique une fois la durée choisie.
- Un client connecté a son nom et son email préremplis ; son message est alors rattaché à son compte.

## Commandes et livraisons

**Pour que les clients puissent commander, il faut définir au moins une zone et un créneau** dans `admin/livraisons.html`. Tant que ce n'est pas fait, la page de commande affiche « La prise de commande n'est pas encore ouverte ».

- **Zone** : un nom, un ou plusieurs codes postaux à 5 chiffres ou départements entiers à 2 chiffres (ex. `78` pour toutes les Yvelines ; un code exact l'emporte sur un département, et un code ne peut appartenir qu'à une zone), des frais de livraison, un seuil optionnel au-delà duquel la livraison est offerte, et un minimum de commande.
- **Créneau** : un jour de la semaine, une plage horaire et une capacité (nombre de commandes acceptées ce jour-là sur ce créneau). Une commande annulée libère sa place.
- **Fenêtre de livraison** : le client choisit un jour entre demain et dans 14 jours (heure de Paris), parmi les créneaux définis. Ces deux bornes sont codées dans `private.delivery_window()` côté base ; il n'y a pas encore d'heure limite de commande.
- **Création d'une commande** : uniquement par la fonction `place_order` de la base. Le navigateur n'envoie que des identifiants de produits et des quantités ; les prix, les frais, le minimum de commande, la zone et la capacité du créneau sont vérifiés et recalculés par la base, qui conserve une copie des noms et prix au moment de l'achat. Elle refuse aussi au-delà de **3 commandes en cours** (ni livrées ni annulées) par compte, pour empêcher qu'un robot remplisse les créneaux avec des comptes jetables, et une quantité qui ne respecte pas le type de vente (par 0,5 kg au kilo, nombre entier à la barquette, à la pièce ou au panier, 99 au maximum). Un client ne peut ni choisir son prix ni créer une commande autrement.
- **Statuts** : À valider (le client voit « En attente de validation ») → Validée → En préparation → En livraison → Livrée (ou Annulée), modifiables par l'admin.
- **Paiement** : uniquement **à la livraison, par carte bancaire ou en espèces** (décision du 20 décembre 2026) ; le site n'encaisse rien et ne collecte aucune donnée de carte. Chaque commande a un état de règlement (à régler / payée / remboursée) que l'admin renseigne à la main après la livraison. Cette information figure sur la page de commande, la confirmation, l'email de confirmation, la FAQ et les CGV (article 6).

## Validation des commandes par SMS

Chaque nouvelle commande arrive avec le statut **À valider**. Le site n'envoie pas de SMS : c'est l'administration qui valide la commande auprès du client. (L'email automatique de confirmation annonce ce SMS au client.)

1. Le tableau de bord et le menu de l'administration affichent le nombre de commandes à valider (pastille sur « Commandes », rafraîchie chaque minute tant qu'une page d'administration est ouverte).
2. La fiche de la commande propose un **SMS prêt à envoyer** (prénom, numéro de commande, total, jour et créneau de livraison), modifiable. Sur téléphone, « Envoyer le SMS » ouvre l'application Messages avec le numéro et le texte remplis ; sur ordinateur, « Copier le message » le copie. Le numéro du client est aussi cliquable pour l'appeler.
3. Une fois le SMS envoyé, « Marquer comme validée » passe la commande en **Validée**.

Côté client, la page de confirmation et le détail de la commande annoncent le SMS au numéro saisi ; la commande y apparaît « En attente de validation » jusqu'à ce que l'admin la valide. Le téléphone est obligatoire à la commande.

## Mot de passe oublié

Le client saisit son email dans `mot-de-passe-oublie.html` ; Supabase lui envoie un lien qui ouvre `reinitialiser-mot-de-passe.html`, où il choisit un nouveau mot de passe (8 caractères minimum). Le message affiché est le même que le compte existe ou non, pour ne pas révéler quelles adresses ont un compte. Après la réinitialisation, le client est connecté et ses autres appareils sont déconnectés. Un lien expiré, déjà utilisé ou ouvert directement affiche « Ce lien n'est plus valable » avec un bouton pour en demander un nouveau.

**Deux réglages sont nécessaires dans Supabase, sinon aucun client ne recevra ni ne pourra utiliser le lien :**

1. **Service d'envoi d'emails (SMTP).** Tant qu'aucun SMTP n'est configuré (*Authentication > Emails > SMTP Settings*), Supabase n'écrit qu'aux membres de l'équipe du projet et en très petit nombre par heure ; le service intégré n'est pas prévu pour la production. Les autres adresses reçoivent l'erreur « L'envoi d'emails n'est pas encore ouvert à cette adresse ». Il faut un service d'envoi (par exemple Resend, Brevo ou Postmark) et une adresse d'expédition au nom de la boutique.
2. **Adresses de redirection autorisées** (*Authentication > URL Configuration*). Renseigner **Site URL** avec l'adresse du site en ligne, et ajouter dans **Redirect URLs** `https://<votre-domaine>/reinitialiser-mot-de-passe.html` (et `http://localhost:5173/reinitialiser-mot-de-passe.html` pour les essais en local). Sans cela, le lien ramène sur l'adresse par défaut de Supabase et non sur le site.

**Avec Brevo** (le même compte que les emails de commande) : *Host* `smtp-relay.brevo.com`, *Port* `587`, *Username* = identifiant SMTP affiché dans Brevo (*SMTP & API* > *SMTP*), *Password* = une clé SMTP générée au même endroit, *Sender email* = une adresse vérifiée dans Brevo. Les étapes détaillées sont dans `A-FAIRE.md`.

Modèle en français : `supabase/templates/reset-password.html`, à coller dans *Authentication > Emails > Templates > Reset Password* (onglet *Source*), avec l'objet « Réinitialisez votre mot de passe CroqFruits ».

## Emails automatiques

**Actifs depuis le 19 décembre 2026** (après une pause du 18 au 19 décembre, pendant laquelle seule la validation par SMS existait). L'email de confirmation annonce au client le SMS de validation ; l'alerte rappelle à l'administration que la commande est à valider par SMS. Les quantités y sont écrites avec leur unité (« 1,5 kg », « 2 barquettes »).

Pour les remettre en pause : `alter table public.orders disable trigger orders_queue_emails;` et `select cron.alter_job(jobid, active := false) from cron.job where jobname in ('send-pending-emails', 'purge-email-outbox');` dans l'éditeur SQL de Supabase.

À chaque commande, le site envoie deux emails : une **confirmation au client** (livraison, adresse, produits, total) et une **alerte « nouvelle commande »** à chaque compte administrateur. L'envoi passe par **Brevo**. Les emails du formulaire de contact, les suivis de statut et les emails de connexion / mot de passe oublié (qui dépendent de Supabase Auth, voir « Mot de passe oublié ») n'en font pas partie.

**Fonctionnement.** Une commande ne peut jamais échouer à cause d'un email : la base ajoute simplement les deux emails dans une file d'attente (`email_outbox`) puis réveille la fonction Edge `send-emails`, qui les envoie et les marque comme envoyés. Si l'envoi échoue (panne de Brevo, réseau…), il est retenté toutes les 5 minutes, 5 fois au plus ; un email resté en attente plus de 24 h est abandonné. Une clé API ou un expéditeur refusés ne consomment pas de tentative : les emails attendent que le réglage soit corrigé. Les emails de plus de 30 jours sont supprimés chaque nuit. La fiche d'une commande (administration) affiche l'état de ses emails (envoyé, en attente, échec et pourquoi).

La fonction ne contient aucun secret et peut être appelée par n'importe qui sans risque : elle n'envoie que ce qui est déjà dans la file, aux destinataires déjà enregistrés. Tant que Brevo n'est pas configuré, elle ne fait rien et les emails restent en attente (ils partiront tous une fois le réglage fait, sous 24 h).

**Mise en route (à faire une fois, sans passer la clé par le chat ni par le dépôt) :**

1. Créer un compte sur [Brevo](https://www.brevo.com) (offre gratuite).
2. Ajouter et **vérifier une adresse d'expédition** dans les réglages de Brevo (section « Expéditeurs ») : Brevo envoie un lien de confirmation à cette adresse. Elle apparaîtra comme expéditeur des emails. Une adresse sur le nom de domaine de la boutique, avec les enregistrements d'authentification (SPF, DKIM) que Brevo indique, évite que les emails finissent en courrier indésirable.
3. Créer une **clé API** (« SMTP & API » > « Clés API ») et la copier : elle n'est affichée qu'une fois. Si vous avez activé la restriction par adresses IP dans Brevo, désactivez-la : les fonctions Supabase n'ont pas d'adresse fixe.
4. Dans Supabase (*Edge Functions > Secrets*), ajouter :
   - `BREVO_API_KEY` : la clé API ;
   - `EMAIL_FROM` : l'adresse d'expédition vérifiée à l'étape 2 ;
   - `EMAIL_FROM_NAME` (facultatif) : le nom affiché, « CroqFruits » par défaut ;
   - `SITE_URL` (facultatif) : l'adresse du site en ligne, par exemple `https://mon-domaine.fr`. Sans elle, les emails ne contiennent pas de lien vers la commande.
5. Passer une commande de test et vérifier sur sa fiche d'administration que les deux emails sont « Envoyés ».

**Fichiers.** Le code est dans `supabase/functions/send-emails/` : `templates.mjs` (modèles des emails, tout ce que saisit un client y est échappé), `sender.mjs` (logique d'envoi et appel à Brevo), `index.ts` (point d'entrée de la fonction Edge) et `test.mjs` (tests : `node supabase/functions/send-emails/test.mjs`). Pour republier la fonction après une modification : `supabase functions deploy send-emails --no-verify-jwt`.

## Mes informations : coordonnées, export et suppression du compte

La page `compte-informations.html` permet au client de modifier son nom et son téléphone (proposés ensuite automatiquement à la commande), de changer son mot de passe, de télécharger ses données et de supprimer son compte. Ces deux dernières fonctions répondent aux droits d'accès, de portabilité et d'effacement du RGPD.

- **Export** : un fichier JSON généré à la demande par la fonction `export_my_data` de la base, avec le compte (email, date de création), le profil, les adresses enregistrées, les commandes (avec leurs lignes) et les messages envoyés par le formulaire de contact (ceux rattachés au compte et ceux envoyés avec la même adresse email). **Il ne contient pas les notes internes de l'administration** (champ `admin_notes` des commandes) ni le statut de traitement des messages : à confirmer avec votre conseil juridique, car le droit d'accès peut s'étendre aux notes qui concernent le client.
- **Suppression** : le client doit ressaisir son mot de passe. La fonction `delete_my_account` efface le compte, le profil, les adresses enregistrées et les messages de contact (rattachés au compte ou envoyés avec la même adresse email). **Les commandes passées sont conservées**, sans lien avec un compte, car elles servent de pièces comptables (10 ans, voir la politique de confidentialité) ; elles gardent le nom, l'adresse et le téléphone saisis à l'époque.
- **Garde-fous** : la suppression est refusée tant qu'une commande est en cours (ni livrée ni annulée), et pour un compte administrateur (pour ne pas se retrouver sans administrateur).

## Structure

```
css/style.css       styles communs (variables de couleur / arrondis, en-tête, formulaires, tableaux, pages légales…)
css/home.css        accueil uniquement
css/boutique.css    boutique (cartes produit, bulle de description), tiroir panier
css/dashboard.css   espace client et administration
fonts/              polices du site (Fredoka pour les titres, DM Sans pour le texte), hébergées sur le site, licence libre OFL (fichiers LICENSE-*.txt)
img/                logo (complet et version courte pour mobile), icône 192 px, photo de la bannière, visuels des rayons (img/rayons/) et photos des paniers (img/paniers/)
js/layout.js        en-tête, pied de page et menus (balises <site-header>, <site-footer>, <dash-nav>)
js/decor.js, css/decor.css   décorations de saison (voir « Décorations de saison »)
js/vendor/          bibliothèque Supabase hébergée sur le site, version figée (voir js/vendor/README.md)
js/supabase-client.js   connexion Supabase + lecture des produits
js/auth.js          état de connexion partagé, déconnexion, réinitialisation du mot de passe, messages d'erreur
js/cart.js          panier (stocké dans le navigateur)
js/utils.js         échappement HTML, formats prix / date / créneau / adresse, statuts de commande, messages de page, pastille produit
js/admin.js         garde des pages admin + envoi / suppression des photos produit
js/boutique.js, panier.js, commande.js, commande-confirmee.js, livraison.js, contact.js, connexion.js, inscription.js, mot-de-passe-oublie.js, reinitialiser-mot-de-passe.js,
  compte.js, compte-apercu.js, compte-commandes.js, compte-commande.js, compte-adresses.js, compte-informations.js   logique par page
js/admin-dashboard.js, admin-produits.js, admin-produit-edition.js, admin-clients.js,
  admin-commandes.js, admin-commande.js, admin-livraisons.js, admin-messages.js            logique des pages admin
supabase/functions/send-emails/   fonction Edge d'envoi des emails de commande (voir « Emails automatiques »)
supabase/templates/reset-password.html   modèle français de l’email « mot de passe oublié », à coller dans Supabase
js/home.js          accueil : aperçu de quelques produits, cartes prix sur l'illustration, nombre de produits par rayon
favicon.ico, apple-touch-icon.png   icône du site (onglet du navigateur, écran d'accueil iPhone), tirée du logo
robots.txt          consignes aux moteurs de recherche (administration, compte et commande exclus)
```

### Ressources externes

Le site ne charge **rien chez un tiers pour s'afficher** : ni polices (elles sont dans `fonts/`), ni bibliothèque (la bibliothèque Supabase est dans `js/vendor/`). Les seules communications avec l'extérieur sont celles avec Supabase (données et comptes) et, côté serveur, avec Brevo (emails). Garder cette règle simplifie la politique de confidentialité : avant d'ajouter un script, une police ou un outil de statistiques externe, il faudrait mettre à jour la politique de confidentialité et la page cookies.

### Moteurs de recherche

`robots.txt` doit être placé à la **racine du domaine** (`https://<domaine>/robots.txt`) : si le site est publié dans un sous-dossier, il ne sera pas pris en compte. Une fois le site en ligne, y ajouter la ligne `Sitemap: https://<domaine>/sitemap.xml` si l'on crée un plan du site (pas encore fait). Les pages privées (compte, panier, commande, connexion, administration) portent aussi une balise `noindex`.

### Apparence

Identité tirée du **logo CroqFruits** (`img/logo-croqfruits-*.webp`, version fruits seuls `img/logo-mark-*.webp` sur mobile) : fond **crème**, **vert sapin** (bandeau du haut, bannière d'accueil, pied de page), **vert feuille** pour les boutons et le lien actif, **jaune** en accent (bouton « Découvrir nos paniers », petit trait ondulé sous les titres, pastille du panier, bandeau « Envie de croquer dans du frais ? »). Deux polices hébergées sur le site (`fonts/`) : **Fredoka** (arrondie) pour les titres et les prix, **DM Sans** pour le texte. En-tête : bandeau vert d'informations (textes dans `TOPBAR_ITEMS`, `js/layout.js` : uniquement des informations vérifiées), logo, liens Accueil / Boutique / rayons, **recherche** (envoie vers `boutique.html?q=…`, qui filtre par nom, rayon, provenance et description), compte et panier ; sur mobile, menu à gauche, logo au centre et **barre d'onglets en bas** (Accueil, Produits, Paniers, Compte). Accueil : bannière (photo `img/hero-fraises.webp` à remplacer par une vraie photo du primeur quand elle existe), engagements, « Nos univers » (Fruits, Légumes, Paniers, Épicerie : liens `boutique.html?cat=…`), « Nos paniers du moment » (produits du rayon **Paniers**, en carrousel), « Nos produits du moment » avec filtres et bouton d'ajout direct au panier (1 kg, 1 barquette, 1 pièce ou 1 panier par clic), puis les quatre étapes. Une description de panier qui commence par « Pour 4 à 6 personnes. » affiche ce nombre de personnes à part, avec une icône. Les produits sans photo affichent leur initiale sur un fond pastel (5 teintes, toujours la même pour un même produit : fonction `productTint` de `js/utils.js`). **Animations de l'accueil** : toutes regroupées à la fin de `css/home.css` (apparition des blocs `data-animate` au défilement, bannière, icônes, survol, ajout au panier) ; elles se coupent d'elles-mêmes si l'appareil demande de réduire les animations. Le site est en mode clair uniquement. **Pour changer les couleurs, les arrondis ou les ombres, tout se règle dans les variables en haut de `css/style.css`** (bloc `:root`). Les visuels des rayons et des paniers viennent de la maquette fournie : les remplacer par de vraies photos dès que possible (même nom de fichier, ou nouvelle photo du produit dans l'administration). Les emails automatiques gardent pour l'instant leurs couleurs (constante `BRAND` dans `supabase/functions/send-emails/templates.mjs`).

### Modifier l'en-tête, le pied de page ou la navigation

Tout est dans `js/layout.js` : une seule modification s'applique à toutes les pages. Les pages dans `admin/` déclarent `<html data-root="../">` pour que les liens restent valides. Toujours écrire la balise fermante (`<site-header ...></site-header>`).

### Coordonnées du commerçant

L'objet `SITE` en haut de `js/layout.js` (email, téléphone, Instagram) alimente le pied de page. **Rien n'est affiché tant qu'une valeur est vide** : aucune coordonnée n'est inventée.

### Textes à compléter

Les champs surlignés (`<mark class="todo">`) sont à remplir avec les vraies informations de l'entreprise : raison sociale, SIRET, médiateur, zones et frais de livraison, moyens de paiement, etc. Pour les retrouver : chercher `class="todo"` dans le projet.

## Supabase

Projet : **CroqFruits** (région UE, Irlande). L'URL et la clé publique (`sb_publishable_…`) sont dans `js/supabase-client.js` — elles sont publiques par conception, la sécurité repose sur les règles RLS. Ne jamais mettre une clé `service_role` / `sb_secret_…` dans le code du site.

Tables actuelles :

- `products` — `id`, `name`, `description`, `price`, `unit`, `unit_weight_grams` (poids d'une unité, pour le prix au kilo), `origin` (provenance), `category`, `image_url`, `in_stock`. Le public ne lit que les produits `in_stock` ; seul un admin peut créer, modifier, supprimer ou voir les produits masqués. Aucun produit n'est codé en dur dans le site. La base impose les mêmes limites que le formulaire : nom (1 à 120 caractères) obligatoire, `unit` parmi `kg`, `barquette`, `pièce`, `panier`, `category` parmi `Fruits`, `Légumes`, `Paniers`, `Épicerie` (vide accepté pour un ancien produit, mais le formulaire l'exige), prix positif ou nul, poids d'une unité entre 1 et 50 000 g, description 600 caractères au maximum. Promotion : `promo_type` (`percent`, `buy_get`, `bundle`, `percent_from` ou vide), `promo_percent` (1 à 90), `promo_qty` (X), `promo_free_qty` (Y), `promo_bundle_price`, `promo_ends_on` (dernier jour) ; la contrainte `products_promo_check` exige les bons champs pour chaque type et rien d'autre. `featured` : mis en avant sur l'accueil (3 paniers et 5 autres produits au plus, vérifié par le déclencheur `products_featured_limit`).
- `site_settings` — une seule ligne : `decor` (`auto`, `none` ou un thème), `updated_at`. Lecture publique ; seul un admin modifie `decor`.
- `profiles` — `id` (réf. `auth.users`), `full_name`, `phone`, `email`, `role` (`customer` par défaut, `admin` à positionner en base), `created_at`. Remplie automatiquement à l'inscription par un déclencheur ; un client ne lit que sa propre ligne, un admin lit toutes les lignes. Un client ne peut modifier que `full_name` et `phone` (droits limités à ces deux colonnes) : ni son rôle, ni son email.
- `delivery_zones` (nom, codes postaux, frais, seuil de gratuité, minimum) et `delivery_slots` (jour, plage horaire, capacité) — lisibles par tous (la page « Livraison » et le formulaire de commande en ont besoin), modifiables par un admin uniquement.
- `orders` — commande avec coordonnées et adresse recopiées au moment de l'achat, créneau, montants, statut, règlement, note interne. Un client ne lit que ses commandes, un admin les lit toutes et peut les modifier ; **personne ne peut en insérer directement** : tout passe par `place_order`.
- `order_items` — lignes d'une commande (nom, unité, prix unitaire et quantité figés à l'achat ; la quantité peut être décimale, ex. 1,5 kg ; `discount` = remise de la promo, `promo_label` = son libellé, ex. « 3 achetés + 1 offert » ; `line_total` = prix × quantité arrondi au centime, moins la remise), visibles avec leur commande. Dans `orders`, `subtotal` est le total des produits après remises et `discount_total` le total des remises.
- `addresses` — carnet d'adresses d'un client (nom, adresse, instructions pour le livreur, adresse par défaut). Chacun ne voit et ne modifie que les siennes (même pas l'admin : une commande garde sa propre copie de l'adresse). Règles imposées par la base : 10 adresses au maximum, une seule adresse par défaut, la première adresse enregistrée l'est d'office. À la commande, l'adresse par défaut est préremplie et le client peut en choisir une autre ou enregistrer celle qu'il vient de saisir.
- `contact_messages` — messages du formulaire de contact (nom, email, sujet, message, statut nouveau / lu / traité). **N'importe quel visiteur peut en écrire, seul un admin peut les lire, modifier ou supprimer** ; un visiteur ne peut ni choisir le statut ni écrire au nom d'un autre compte. Un déclencheur limite le volume (voir « Formulaire de contact »).
- `email_outbox` — file d'attente des emails de commande (type, commande, destinataire, état, dernière erreur). Lisible par les administrateurs seulement ; seuls les déclencheurs de la base et la fonction `send-emails` (rôle service) y écrivent. Un déclencheur sur `orders` la remplit à chaque commande ; deux tâches planifiées (extension `pg_cron`) relancent l'envoi toutes les 5 minutes et purgent les emails de plus de 30 jours. L'extension `pg_net` sert à réveiller la fonction (voir « Emails automatiques »).
- Stockage : bucket public `product-images` (lecture publique, écriture réservée aux admins).
- Fonctions : `private.is_admin()` (règles RLS), `private.create_order()` (enregistre la commande) et `private.delivery_availability()` (places restantes par créneau) vivent dans le schéma `private`, non exposé par l'API ; seules les enveloppes `public.place_order()` et `public.get_delivery_availability()` sont appelables, par les comptes connectés. Il en va de même pour `export_my_data()` et `delete_my_account()` (voir « Mes informations »).

Les comptes eux-mêmes (email, mot de passe haché, sessions) sont gérés par Supabase Authentication.

À prévoir : paiement en ligne.

Remarques :

- Un projet Supabase gratuit se met en pause après une période d'inactivité ; il faut alors le réveiller depuis le tableau de bord (ou passer à une offre payante pour un site en production).
- Les emails de confirmation d'inscription et de réinitialisation de mot de passe sont soumis à une limite d'envoi sur l'offre gratuite, et ne partent qu'à l'équipe du projet tant qu'aucun service d'envoi (SMTP) n'est configuré (voir « Mot de passe oublié »). **Conséquence importante** : tant que l'option *Confirm email* est active dans Supabase (*Authentication > Sign In / Providers > Email*) sans SMTP, un client ne reçoit jamais l'email de confirmation et ne peut donc pas se connecter. Sans emails, il faut désactiver cette option : le compte est alors utilisable dès l'inscription (la page d'inscription gère déjà ce cas).
