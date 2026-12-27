/* ============================================================
   MUSCU 2027 — CONFIGURATION
   ============================================================
   C'est le SEUL fichier à modifier pour brancher l'application
   sur TON compte Supabase (hébergement gratuit des données).

   Où trouver les deux valeurs ?
   1. Va sur https://supabase.com et ouvre ton projet.
   2. Menu de gauche : « Settings » (roue dentée) → « API ».
   3. « Project URL »  → à coller dans SUPABASE_URL.
   4. « anon public »  → à coller dans SUPABASE_ANON_KEY.
      (C'est la clé PUBLIQUE, faite pour être mise dans une appli.
       Ne mets JAMAIS la clé « service_role » ici.)

   Tant que les deux valeurs ci-dessous sont vides, l'application
   démarre en MODE LOCAL : les données restent dans le navigateur
   de l'appareil (localStorage), avec les données initiales
   (bibliothèque + 3 séances modèles). C'est parfait pour tester.
   Dès que tu remplis les deux valeurs, l'appli passe en MODE
   CONNECTÉ : connexion par e-mail / mot de passe (Supabase Auth)
   et données sauvegardées dans Supabase, accessibles partout.

   Après avoir modifié ce fichier, republie-le sur GitHub
   (voir README.md, section « Déployer une nouvelle version »).
   ============================================================ */

window.MUSCU_CONFIG = {
  SUPABASE_URL: "",        // ex. "https://abcdefghijkl.supabase.co"
  SUPABASE_ANON_KEY: ""    // ex. "eyJhbGciOi..." (clé « anon public »)
};
