# Deus Life

Mon tableau de bord 2027, en PWA (PC + iPhone) : études (ÉcoleDirecte), sport (Suunto → Strava), sommeil (Raccourci iPhone) et routines.

## Lancer en local

```bash
npm install
cp .env.example .env.local   # puis remplir les valeurs
npm run dev
```

## Variables d'environnement

Voir `.env.example`. Sur Vercel : Project → Settings → Environment Variables.

| Variable | Rôle |
| --- | --- |
| `APP_PASSWORD` | mot de passe pour ouvrir l'app |
| `SESSION_SECRET` | chaîne aléatoire longue (signature du cookie) |
| `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET` | application API Strava personnelle (strava.com/settings/api) |
| `SHORTCUT_TOKEN` | jeton secret envoyé par le Raccourci Sommeil |

## Sources de données

- **ÉcoleDirecte** : API interne non officielle ([doc communautaire](https://github.com/Scolup/docsdirecte)). Connexion dans Réglages ; le mot de passe n'est pas stocké, seul un jeton de renouvellement l'est.
- **Strava** : séances de la montre Suunto.
- **Sommeil** : Raccourci iPhone sur le mode Sommeil → `POST /api/sleep?type=bed|wake`.
- **Stockage** : Upstash Redis gratuit, ajouté depuis l'onglet Storage de Vercel (variables `KV_REST_API_URL` et `KV_REST_API_TOKEN` créées automatiquement). En local : fichiers `.data/`.

## Hébergement

Vercel, plan Hobby gratuit : importer le dépôt GitHub, chaque push sur `main` redéploie l'app.
