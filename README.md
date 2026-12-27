# Programme Muscu 2027 — version autonome

Ta application de musculation, **indépendante de Muse** :

- le **code** vit sur **GitHub** (gratuit),
- l'application est **hébergée sur GitHub Pages** (gratuit) et s'ouvre à une adresse web, comme une vraie appli, avec son icône **« Muscu 2027 »** sur l'écran d'accueil de ton iPhone,
- tes **données** (séances, charges, historique) vivent dans **ton projet Supabase** (gratuit), liées à ton compte personnel : elles te suivent sur tous tes appareils et survivent aux mises à jour de l'appli.

Même interface et mêmes fonctionnalités que la version Muse : semaine et anneau 0/3, jours libres, calendrier mensuel avec objectif annuel, séance guidée avec progression automatique des charges et chrono de repos, ajout/retrait de séries, ajout/suppression/réordonnancement d'exercices (enregistré par défaut dans le modèle), bibliothèque de 47 exercices en 7 groupes, blocs de 6 semaines, onglet Progrès, export/import JSON. Aucune mensuration corporelle.

> **Tu peux tester avant même de créer les comptes** : si le fichier `config.js` est vide, l'appli démarre en *mode local* (données dans le navigateur, bibliothèque + 3 séances modèles). Le mode connecté s'active quand tu branches Supabase (étape 5).

---

## Étape 1 — Créer ton compte GitHub et le dépôt

1. Va sur <https://github.com> et crée un compte gratuit (ou connecte-toi).
2. En haut à droite : **+** → **New repository**.
3. Nom du dépôt : `muscu-2027` (ce que tu veux, mais retiens-le).
4. Choisis **Public** (nécessaire pour GitHub Pages gratuit) — rassure-toi : le dépôt ne contient que le *code* de l'appli, **jamais tes données d'entraînement**.
5. Clique **Create repository**.

## Étape 2 — Déposer les fichiers du projet

Dans le dépôt vide, GitHub propose « uploading an existing file » :

1. Clique **uploading an existing file**.
2. Glisse-dépose **tous les fichiers et dossiers** de ce projet : `index.html`, `styles.css`, `app.js`, `config.js`, `manifest.webmanifest`, `sw.js`, `icons/`, `supabase/`, `tools/`, `README.md`.
3. **Le dossier caché `.github`** (il contient le déploiement automatique) ne se glisse pas toujours bien via le web : si l'upload l'ignore, pas de panique — tu peux activer Pages « à la main » à l'étape 3 (branche `main`, dossier `/ (root)`), ça marche aussi. Pour l'ajouter plus tard proprement, utilise GitHub Desktop ou demande à Muse lors d'une session.
4. En bas : **Commit changes**.

## Étape 3 — Activer GitHub Pages

1. Dans le dépôt : **Settings** → **Pages** (menu de gauche).
2. « Build and deployment » → Source : **GitHub Actions** si le dossier `.github` a été déposé, sinon **Deploy from a branch** → branche `main`, dossier `/ (root)` → **Save**.
3. Attends 1 à 2 minutes, retourne sur l'onglet **Actions** du dépôt : le déploiement doit passer au vert.
4. Ton adresse apparaît dans **Settings → Pages**, du type :
   `https://TON-PSEUDO.github.io/muscu-2027/`
   Ouvre-la : l'appli démarre en mode local. 🎉

## Étape 4 — Créer ton projet Supabase (données en ligne)

1. Va sur <https://supabase.com> → crée un compte gratuit → **New project**.
2. Nom : `muscu-2027`. Choisis un mot de passe de base de données (note-le dans ton gestionnaire de mots de passe) et la région **Europe (Frankfurt)** ou la plus proche.
3. Attends la création (1 à 2 minutes).
4. **Installer les tables** : menu de gauche **SQL Editor** → **New query** → colle **tout le contenu** du fichier `supabase/schema.sql` de ce projet → **Run**. Un message de succès doit s'afficher. (Ce script crée les tables, la sécurité « chacun ne voit que ses données » — RLS — et les index. Il peut être relancé sans danger.)

## Étape 5 — Brancher l'appli sur Supabase

1. Dans Supabase : **Settings** (roue dentée) → **API**.
2. Copie **Project URL** et la clé **anon public**.
3. Dans GitHub, ouvre le fichier **`config.js`** du dépôt → crayon ✏️ → colle les deux valeurs entre les guillemets (le fichier est commenté en français, c'est le seul à modifier) → **Commit changes**.
4. Le site se republie tout seul en ~1 minute.

## Étape 6 — Créer TON compte utilisateur

1. Dans Supabase : **Authentication** → **Users** → **Add user** → **Create new user**.
2. Ton e-mail + un mot de passe solide. Coche « Auto Confirm User » si proposé.
3. Ouvre l'adresse de ton appli : un écran de connexion s'affiche. Connecte-toi avec ces identifiants.
4. Au premier lancement, l'appli crée automatiquement la bibliothèque et les 3 séances modèles **dans ton Supabase**. Ensuite, tout ce que tu enregistres est sauvegardé en ligne.

> Sécurité : la clé « anon public » dans `config.js` est normale et publique par conception. Tes données sont protégées par la connexion (Auth) et les règles RLS installées à l'étape 4 : sans ton compte, personne ne peut les lire. Ne mets **jamais** la clé `service_role` dans l'appli.

## Étape 7 — Mettre l'icône sur ton iPhone

1. Ouvre l'adresse de l'appli dans **Safari** (pas Chrome).
2. Bouton **Partager** → **Sur l'écran d'accueil** → **Ajouter**.
3. L'icône **Muscu 2027** (haltère rouge sur fond noir) apparaît : elle lance l'appli en plein écran, comme une appli native.

## Étape 8 — Récupérer tes données de la version Muse

1. Dans la version Muse de l'appli, utilise son export (ou demande l'export à Muse) pour obtenir le fichier JSON de tes données.
2. Dans cette version autonome : **⚙ Réglages** (en haut à droite) → **Importer un export…** → choisis le fichier.
3. Tes séances et ton historique sont importés. L'import remplace les données actuelles : si tu avais déjà testé cette version, exporte d'abord sa copie de secours depuis le même écran.

## Plus tard — Déployer une nouvelle version

1. Remplace les fichiers modifiés dans le dépôt GitHub (même écran d'upload qu'à l'étape 2, ou crayon ✏️ fichier par fichier).
2. **Commit** : GitHub Pages republie automatiquement en ~1 minute. Tes données Supabase ne sont **pas touchées** par une mise à jour du code.
3. Astuce : si tu réactives Muse un jour, demande-lui la nouvelle version de l'appli et dépose simplement les fichiers reçus.

## Revenir à la version précédente

1. Dans le dépôt : onglet **Commits** (ou « History ») → choisis le commit d'avant.
2. Le plus simple : **Code → bouton « … » → Revert** sur le commit fautif depuis l'onglet des commits, ou ré-uploade les anciens fichiers. Après le commit de retour, le site se republie automatiquement.

## En cas de souci

- **Écran blanc** : vérifie dans les réglages du navigateur que JavaScript est activé ; force le rechargement (sur iPhone, ferme puis rouvre depuis l'icône).
- **L'appli reste en « Mode local »** : les deux valeurs de `config.js` sont vides ou l'adresse n'a pas été republiée après modification.
- **Connexion refusée** : l'utilisateur n'existe pas encore dans Supabase → **Authentication → Users** (étape 6), ou mot de passe différent.
- **Données invisibles après connexion** : le SQL de l'étape 4 n'a pas été exécuté (ou partiellement) → relance le fichier complet, il est sans risque.
- **Sauvegarde manuelle** : Réglages → **Exporter mes données (JSON)**. Garde le fichier dans iCloud/Fichiers : c'est ta copie de secours universelle, réimportable à tout moment.

## Structure du projet

| Fichier | Rôle |
|---|---|
| `index.html` | Page unique de l'appli (coquille + écrans) |
| `styles.css` | Design (clair / sombre / automatique) |
| `app.js` | Toute la logique : semaine, calendrier, séance guidée, bibliothèque, progrès, export/import, synchro Supabase |
| `config.js` | **Le seul fichier à remplir** : URL Supabase + clé anon public |
| `manifest.webmanifest`, `sw.js`, `icons/` | Installation sur l'écran d'accueil (PWA) et démarrage rapide |
| `supabase/schema.sql` | Tables + sécurité (RLS) + index, à coller dans Supabase |
| `.github/workflows/pages.yml` | Publication automatique sur GitHub Pages à chaque envoi |
| `tools/generate-icons.py` | Régénère les icônes PNG si besoin (`python3 tools/generate-icons.py`) |

Bon entraînement — objectif : 156 séances en 2027. 💪

---

## Journal des mises à jour

### Mise à jour visuelle — 27 décembre 2026

- **Illustrations par exercice** : les 47 exercices du catalogue ont désormais chacun leur propre scène dessinée (SVG, directement dans le code) — personnage en plein mouvement, matériel visible (haltères, barre, poulie, banc, machine) et **muscle ciblé en rouge**. Les exercices personnalisés affichent une scène générique de leur groupe musculaire, dans le même style.
- **Séance guidée** : l'illustration de l'exercice s'affiche en grand en tête de l'écran de détail.
- **Finition design** : cartes plus arrondies avec ombres plus douces, vignettes d'illustration plus grandes sur fond légèrement teinté, typographie et boutons/chips affinés, badge de mode relooké — en mode clair comme en mode sombre.
- Cache du service worker passé en `muscu2027-v2` : la nouvelle version se charge automatiquement à la prochaine ouverture de l'appli.

Pour en profiter, il suffit de renvoyer sur GitHub les fichiers modifiés : `app.js`, `styles.css` et `sw.js`.
