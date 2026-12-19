# À faire avant l'ouverture de CroqFruits

Le site est prêt techniquement. Ce qui reste demande vos comptes, un achat ou des informations sur l'entreprise : cela ne peut pas être fait à votre place. Cochez au fur et à mesure.

État au 18 décembre 2026 : aucun produit, aucune zone, aucun créneau en base ; emails de commande en pause (validation par SMS à la place) ; site en ligne nulle part.

## 1. Sécurité et inscription (5 minutes)

- [ ] Supprimer la clé secrète `sb_secret_…` qui a circulé dans une conversation : Supabase > *Project Settings* > *API Keys*. Rien sur le site ne s'en sert.
- [ ] Changer le mot de passe du compte administrateur : sur le site, *Mon compte* > *Mes informations*.
- [x] **Indispensable pour que les clients puissent s'inscrire** (fait le 18 décembre 2026) : Supabase > *Authentication* > *Sign In / Providers* > *Email* : désactiver **Confirm email**, puis enregistrer. Sans service d'envoi d'emails, Supabase n'envoie l'email de confirmation qu'à l'équipe du projet : un client ne pourrait jamais confirmer son adresse ni se connecter. Contrepartie : une personne pourrait créer un compte avec l'adresse de quelqu'un d'autre ; la validation de chaque commande par SMS limite ce risque.

## 2. Remplir la boutique (administration du site)

Tant qu'il n'y a ni zone ni créneau, la page de commande affiche « La prise de commande n'est pas encore ouverte ».

- [x] *Livraisons* > zones : « Yvelines (78) », tout le département, livraison gratuite, minimum 20 € (créé le 20 décembre 2026, modifiable dans l'administration).
- [x] *Livraisons* > créneaux : tous les jours de 15h à 19h, 20 commandes par créneau (créés le 20 décembre 2026).
- [ ] *Produits* : nom, prix, unité, photo ; si utile, provenance, poids d'une unité (pour le prix au kilo) et description.

## 3. Validation des commandes par SMS

- [ ] Choisir le téléphone qui enverra les SMS aux clients, et y ouvrir l'administration du site (ajouter la page à l'écran d'accueil pour l'avoir sous la main).
- [ ] À chaque commande : ouvrir sa fiche, « Envoyer le SMS » (le texte est prêt, modifiable), puis « Marquer comme validée ». Le menu de l'administration affiche le nombre de commandes à valider.

## 3 bis. Emails (Brevo)

Le site est prêt : il envoie une confirmation au client et une alerte à l'administration à chaque commande, et les emails de « mot de passe oublié ». Il manque seulement le compte Brevo et deux réglages dans Supabase. Ne transmettre aucune clé, ni dans une conversation, ni dans le code.

- [ ] Créer un compte sur Brevo (offre gratuite, 300 emails par jour) et **vérifier une adresse d'expédition** (Brevo > *Expéditeurs, domaines et IP dédiées* > *Expéditeurs*), par exemple croqfruits7878@gmail.com.
- [ ] **Emails de commande** : Brevo > *SMTP & API* > onglet *Clés API* > créer une clé. Puis Supabase > *Edge Functions* > *Secrets* : ajouter `BREVO_API_KEY` (la clé), `EMAIL_FROM` (l'adresse vérifiée), `SITE_URL` = `https://whitesmoke-parrot-345031.hostingersite.com` (liens « Suivre ma commande ») et, si vous voulez, `EMAIL_FROM_NAME` = `CroqFruits`.
- [ ] **Mot de passe oublié** : Brevo > *SMTP & API* > onglet *SMTP* : noter l'identifiant SMTP et générer une clé SMTP. Puis Supabase > *Authentication* > *Emails* > *SMTP Settings* : activer *Enable custom SMTP* ; *Sender email* = l'adresse vérifiée ; *Sender name* = CroqFruits ; *Host* = `smtp-relay.brevo.com` ; *Port* = `587` ; *Username* = l'identifiant SMTP ; *Password* = la clé SMTP.
- [ ] Supabase > *Authentication* > *Emails* > *Templates* > *Reset Password* : objet « Réinitialisez votre mot de passe CroqFruits », et coller dans *Source* le contenu de `supabase/templates/reset-password.html`.
- [ ] Vérifier : passer une commande de test (sa fiche dans l'administration doit afficher les deux emails « Envoyé ») et tester « mot de passe oublié » avec un compte client.

## 4. Mise en ligne

- [ ] Choisir et acheter un nom de domaine.
- [x] Choisir un hébergeur : Hostinger (adresse provisoire `whitesmoke-parrot-345031.hostingersite.com`). Déposer aussi le fichier `.htaccess` (voir le README, « Mise en ligne »).
- [ ] Mentions légales et politique de confidentialité : nom, adresse et téléphone de l'hébergeur (Hostinger), à recopier depuis les conditions de Hostinger.
- [ ] **Urgent, sinon « mot de passe oublié » renvoie vers `localhost:3000`** : Supabase > *Authentication* > *URL Configuration* : *Site URL* = `https://whitesmoke-parrot-345031.hostingersite.com` ; *Redirect URLs* : ajouter `https://whitesmoke-parrot-345031.hostingersite.com/reinitialiser-mot-de-passe.html`. À refaire avec le nom de domaine définitif.
- [ ] Une fois en ligne : ajouter la ligne `Sitemap:` dans `robots.txt` et confirmer le HTTPS dans la politique de confidentialité.

## 4 bis. Sécurité (audit du 20 décembre 2026)

- [ ] Hostinger (hPanel) > SSL : activer **Forcer HTTPS**.
- [ ] Supabase > *Authentication* > *Sign In / Providers* > *Email* : **Minimum password length** = 8 (comme sur le site).
- [ ] Captcha à l'inscription (recommandé, contre les comptes robots) : créer un site sur Cloudflare Turnstile (gratuit), puis Supabase > *Authentication* > *Attack Protection* : activer le captcha avec la clé secrète Turnstile ; donner ensuite la **clé de site** (publique) pour le brancher dans le formulaire d'inscription.
- [ ] Annuler la commande test CF-00013 dans l'administration (un compte est limité à 3 commandes en cours).

## 5. Avant d'accepter de vraies commandes

- [ ] Passer le projet Supabase en offre payante : l'offre gratuite se met en pause après quelques jours sans activité et n'a pas de sauvegarde automatique (elle n'a pas non plus la protection contre les mots de passe piratés).
- [ ] Faire relire les pages légales (CGV, mentions légales, politique de confidentialité, cookies) par un professionnel du droit.
- [ ] Faire un essai complet en conditions réelles : créer un compte client, commander, envoyer le SMS de validation depuis la fiche de la commande, marquer la commande comme validée, changer son statut, ajouter une photo de produit.

## 6. Questionnaire pour le primeur

Ces réponses remplacent les 51 zones surlignées des pages du site. N'indiquer que des informations exactes : rien n'est inventé sur le site.

### Entreprise (mentions légales, CGV, politique de confidentialité)
1. Raison sociale :
2. Forme juridique et capital social :
3. Immatriculation (SIRET, ou ville et numéro RCS / RM) :
4. Adresse du siège :
5. Nom du directeur de la publication :
6. Email et téléphone de contact de l'entreprise :
7. Hébergeur du site (nom, adresse, contact) : *une fois choisi*

### Coordonnées affichées sur le site (page Contact et bas de chaque page)
8. Email de contact :
9. Téléphone :
10. Adresse du magasin ou du stand :
11. Horaires de réponse :
12. Compte Instagram (facultatif) :

### Livraison (page Livraison, CGV)
13. Villes ou codes postaux livrés, et frais de livraison pour chacun :
14. Minimum de commande, livraison offerte à partir de combien (le cas échéant) :
15. Jours et créneaux horaires de livraison, nombre de commandes possibles par créneau :
16. Que se passe-t-il si le client est absent (nouvelle tentative, dépôt, remboursement…) ?

### Commandes et paiement (page Commande, FAQ, CGV)
17. ~~Comment le client paie~~ : **réglé le 20 décembre 2026** — à la livraison, par carte bancaire ou en espèces.
18. Jusqu'à quand et comment le client peut modifier ou annuler une commande :
19. Le montant est-il ajusté au poids réellement préparé ?
20. Produit manquant : remplacement proposé, retrait de la commande ou remboursement ?
21. Produit abîmé : délai pour réclamer (ex. 24 h) et solution (remplacement, avoir, remboursement) :
22. Médiateur de la consommation (nom, adresse postale, site internet) :

### Données personnelles (politique de confidentialité)
23. Adresse email dédiée aux demandes sur les données personnelles :
24. Combien de temps garder un compte client inactif (ex. 3 ans après la dernière activité) :
25. Combien de temps garder les messages du formulaire de contact (ex. 1 an après le dernier échange) :
26. Combien de temps garder les journaux techniques (ex. 12 mois) :
27. Transferts hors Union européenne de Supabase (garanties à vérifier) ; si un service d'envoi d'emails est branché plus tard : son nom, son lieu de traitement des données et son contrat de sous-traitance.

### Présentation (page « Qui sommes-nous »)
28. Le primeur : qui il est, son parcours, son magasin ou son stand, depuis quand il exerce :
29. Les producteurs avec qui il travaille : noms, régions, pourquoi ce choix (uniquement des informations vérifiées) :
