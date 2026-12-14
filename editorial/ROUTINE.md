# Routine de publication quotidienne

Ce fichier est la procédure suivie chaque jour par la tâche planifiée « Publication quotidienne Élite Nuisibles ».
Objectif : publier sur elite-nuisibles-idf.fr, sans intervention humaine, sans doublon et sans information inventée :

- **un article chaque jour**, 7 jours sur 7 ;
- **une page locale en plus les lundi, mercredi et vendredi**.

Le contenu passe par une demande de fusion (pull request). GitHub vérifie le contenu (`npm run check:content`), génère le site, puis fusionne tout seul : Netlify met en ligne dans la foulée. **Ne jamais pousser directement sur `main`.**

## 1. Préparer

1. Se placer sur `main` à jour (`git checkout main && git pull`), puis `npm ci`.
2. Lire `editorial/queue.json` et `editorial/journal.md`.
3. S'arrêter sans rien publier si :
   - un article porte déjà la date du jour dans `queue.json` (la publication du jour est faite) ;
   - `npm run check:content` ou `npm run build` échoue sur `main` avant toute modification (le site a un problème : le signaler dans le compte rendu, ne rien corriger soi-même en dehors des contenus) ;
   - le fichier `.github/workflows/publication-auto.yml` est absent.
4. S'il reste une demande de fusion ouverte dont la branche commence par `auto/` : la reprendre (corriger ce que le contrôle signale et pousser sur cette branche) au lieu d'en créer une nouvelle.

## 2. Choisir les sujets

- **Chaque jour** : le premier élément de `queue.json` de type `article` dont le statut est `todo`.
- **Les lundi, mercredi et vendredi (heure de Paris)** : en plus, le premier élément de type `locale` dont le statut est `todo`, sauf si une page locale porte déjà la date du jour.

Ne pas changer l'ordre de la file. Les deux contenus du jour partent dans la même demande de fusion.

## 3. Se documenter

- Relire les données du site avant d'écrire : `src/data/site.ts` (téléphone, tarifs, engagements) et `src/data/pests.ts` (méthodes, prix « à partir de »).
- Relire deux contenus existants du même type pour le ton, sans en reprendre les phrases.
- Faire une recherche web pour vérifier chaque fait qui n'est pas une évidence du métier.
- **Page locale** : vérifier sur le site de la mairie ou sur Wikipédia le code postal, le département, les quartiers et ce qui caractérise la ville (cours d'eau, type d'habitat, transports). N'écrire que ce qui est vérifié.

## 4. Rédiger

### Ce qu'on peut affirmer sur l'entreprise (et rien d'autre)

- Élite Nuisibles IDF est basée à Créteil (34 rue de Bretagne) et intervient dans les 8 départements d'Île-de-France, 7j/7, téléphone ouvert 24h/24.
- Technicien sur place **en moins d'1h à Paris et en petite couronne (75, 92, 93, 94)**. Pour le 77, 78, 91 et 95 : écrire « intervention rapide, 7j/7 », jamais « moins d'1h ». Le gabarit des pages locales adapte seul ses pastilles selon le département.
- Déplacement et diagnostic gratuits, prix fixe annoncé avant l'intervention, devis en 5 min.
- Techniciens certifiés Certibiocide, entreprise assurée, véhicules non marqués, résultat garanti.
- Les prix : uniquement ceux de `src/data/site.ts` et `src/data/pests.ts`. Aucun autre montant en euros, même une amende ou un prix moyen du marché (le contrôle le refuse).
- Nuisibles traités : rats, souris, mulots, punaises de lit, cafards et blattes, fourmis, puces, mites, acariens. Ne pas proposer de service pour un autre nuisible (guêpes, frelons, pigeons, termites).

### Interdits

- Chiffres, études, témoignages, noms de clients ou récits d'intervention inventés.
- Conseil médical ou diagnostic de santé. En cas de sujet santé : renvoyer vers un médecin ou un pharmacien.
- Affirmation juridique sans source officielle (service-public.fr, legifrance.gouv.fr, anses.fr, sante.gouv.fr, ecologie.gouv.fr). Rester général et prudent : « en règle générale », « le plus souvent ».
- Citer un concurrent, dénigrer une méthode ou une profession.
- Tiret cadratin (—) et tiret demi-cadratin entre deux mots. Utiliser virgule, deux-points ou parenthèses.
- Recettes de produits dangereux, dosages de biocides, détournement de produits.

### Style

- Vouvoiement. Phrases courtes, une idée par phrase. Aller droit au but dès la première ligne.
- Listes à puces nettes, mots importants en gras (avec mesure), intertitres sous forme de question ou d'action.
- Pas de remplissage, pas de conclusion qui répète le texte. Terminer par une action utile.
- 2 à 4 liens internes placés là où ils aident le lecteur. Pages utiles : `/deratisation-paris/`, `/punaises-de-lit/`, `/desinsectisation-cafards-blattes-idf/`, `/desinsectisation-fourmis-idf/`, `/tarifs-deratisation-desinsectisation-idf/`, `/professionnels-deratisation-paris/`, `/demander-un-devis/`, les articles et les pages locales existants.
- 2 liens externes au plus, uniquement vers des sources officielles, en `https://`.

### Article : `src/content/articles/<adresse>.md`

Le nom du fichier devient l'adresse (`/adresse/`) : court, en minuscules, avec le mot-clé, sans date.

```
---
title: "Titre de l'article (25 à 85 caractères)"
seoTitle: "Titre pour Google (65 caractères maximum)"
seoDescription: "Description pour Google (110 à 175 caractères), avec le bénéfice pour le lecteur."
keyword: "mot-clé principal, celui de la file"
date: AAAA-MM-JJ
image: /images/...   # choisie dans editorial/images.json selon le thème, différente des 3 derniers articles
excerpt: "Résumé affiché sur les cartes du blog (60 à 220 caractères)."
faq:
  - q: "Une question que les gens posent vraiment ?"
    a: "Réponse directe, 40 à 320 caractères."
---
```

Texte : 600 à 900 mots, au moins 3 intertitres `##`, pas de titre `#`, 3 à 5 questions de FAQ différentes de celles des autres contenus.

Ce qui fait un bon article (à respecter à chaque fois) :

1. **La réponse d'abord.** Le premier paragraphe répond à la question du titre en 2 ou 3 phrases (40 à 60 mots), avec la réponse en gras. C'est ce paragraphe que Google et les assistants IA reprennent.
2. **Du concret que les concurrents n'ont pas** : un tableau comparatif, une liste d'étapes numérotées, des repères chiffrés vérifiés (taille, durée, température), une erreur fréquente expliquée.
3. **Un intertitre par question réelle** que se pose le lecteur, formulé comme il la taperait dans Google.
4. **Le maillage** : un lien vers la page de service du nuisible, un lien vers un autre article du même thème, et un lien vers une page locale quand l'article cite une ville ou un département (liste sur `/zones-intervention/`).
5. **Une fin utile** : quand appeler un professionnel, avec le lien vers le devis ou les tarifs. Pas de résumé final.

Avant d'écrire, lire les 3 premiers résultats Google sur le mot-clé pour voir ce qu'ils couvrent, puis apporter au moins un élément qu'aucun ne donne. Ne rien copier.

### Page locale : `src/content/locales/<service>-<ville>.md`

Adresse : `slugPrefix` de la file + ville en minuscules sans accent (`deratisation-alfortville`, `punaises-de-lit-vincennes`, `cafards-creteil`).

```
---
service: deratisation        # deratisation, punaises, cafards ou fourmis
city: "Alfortville"
cityIn: "à Alfortville"      # avec la préposition : « au Kremlin-Bicêtre », « aux Ulis », « dans le Val-de-Marne »
department: "Val-de-Marne"
postalCode: "94140"          # laisser "" pour une page départementale
keyword: "dératisation alfortville"
h1: "Dératisation à Alfortville"
seoTitle: "Dératisation Alfortville (94) : rats, souris | Elite Nuisibles"
seoDescription: "110 à 175 caractères : le problème, la ville, le délai, le prix « à partir de »."
lead: "Accroche de 40 à 140 caractères, propre à la ville."
date: AAAA-MM-JJ
areas: ["Quartier 1", "Quartier 2"]   # 5 à 8 quartiers vérifiés (ou communes pour un département)
faq:
  - q: "Question propre à la ville ?"
    a: "Réponse."
---
```

Texte : 250 à 400 mots, au moins 3 intertitres `##`. **Chaque page locale est écrite de zéro** : partir de ce qui caractérise la ville (bords de Seine ou de Marne, pavillons ou grands ensembles, gare, marché, zone d'activité, proximité de Créteil) et en tirer les situations réelles de nuisibles. Varier les intertitres et l'ordre des parties d'une page à l'autre. Le contrôle refuse une page trop proche d'une autre.

Le reste de la page (photo, tarifs, méthode, formulaire, avis) est ajouté automatiquement par le gabarit : ne pas le répéter dans le texte.

## 5. Contrôler

```
npm run check:content
npm run build
```

Corriger jusqu'à ce que les deux passent. Après 3 essais infructueux sur un même sujet : retirer le fichier, passer l'élément en `skipped` avec la raison, et traiter le suivant du même type (2 sujets tentés au maximum par type et par jour).

Mieux vaut ne rien publier qu'un contenu faible : si un sujet ne permet pas d'écrire un texte utile et distinct de l'existant, le passer en `skipped`.

## 6. Enregistrer et publier

1. Dans `editorial/queue.json`, passer chaque élément traité à `"status": "done"` et ajouter `"slug"` et `"date"`.
2. Ajouter une ligne par contenu à la fin de `editorial/journal.md` : `- AAAA-MM-JJ | type | /adresse/ | mot-clé`.
3. Créer la branche `auto/AAAA-MM-JJ-<adresse de l'article>`, valider, pousser, ouvrir la demande de fusion vers `main` avec le titre `Publication auto : <titre de l'article>`.
4. Une demande de fusion `auto/` ne contient **que** : le ou les nouveaux fichiers de contenu (2 au maximum), `editorial/queue.json` et `editorial/journal.md`. Tout autre fichier la fait refuser.
5. Attendre la fin du contrôle GitHub (quelques minutes) et vérifier que la demande est fusionnée. En cas d'échec : lire le message du contrôle, corriger sur la même branche, pousser (2 corrections au maximum).

## 7. Entretenir la file

Dans la même demande de fusion, ajouter des sujets à la fin de `queue.json` :

- quand il reste moins de 10 articles `todo` : 20 nouveaux articles ;
- quand il reste moins de 6 pages locales `todo` : 12 nouvelles pages locales.

Règles de choix :

- pages locales : d'abord les villes du Val-de-Marne et les communes limitrophes de celles déjà en ligne, puis le reste de la petite couronne, puis la grande couronne ; un seul service par ville et par ajout ;
- articles : des questions concrètes que se posent les particuliers, les syndics et les professionnels, sur les nuisibles traités par l'entreprise ; s'aider de `editorial/requetes-search-console.md` ;
- aucun mot-clé déjà présent dans la file ou dans un contenu publié.

## 8. Compte rendu

Terminer par un message court : ce qui a été publié (titre et adresse complète de chaque contenu), le nombre d'articles et de pages locales restants dans la file, et tout problème rencontré (sujet écarté, contrôle en échec, anomalie du dépôt).
