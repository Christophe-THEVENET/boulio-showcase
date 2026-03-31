# BOULIO — Cahier des Charges Technique (MVP)

**Projet** : Boulio — Plateforme communautaire dédiée à la pétanque  
**Auteur** : Christophe THEVENET — DIGITOB  
**Version** : 1.1 MVP  
**Date** : Février 2025  
**Référence** : boulio-cdc-fonctionnel.md

---

## 1. Stack technique

### Frontend

| Technologie | Version | Rôle |
|-------------|---------|------|
| React | 19 | Framework UI |
| TypeScript | 5+ | Typage statique — obligatoire, jamais de JS pur |
| Vite | 6+ | Bundler et dev server |
| TanStack Router | latest | Routing type-safe |
| TanStack Query | latest | State serveur, cache, requêtes API |
| Zustand | latest | State client global |
| Tailwind CSS | 4+ | Styling utility-first |
| shadcn/ui | latest | Composants UI |
| Zod | latest | Validation des formulaires et schémas |
| React Hook Form | latest | Gestion des formulaires |

**Conventions frontend :**
- Functional components uniquement, jamais de class components
- Hooks React systématiquement
- Pas de Redux — Zustand uniquement pour le state client
- TanStack Query pour tout state serveur (fetch, cache, mutations)
- TypeScript strict, pas de `any`

### Backend

| Technologie | Version | Rôle |
|-------------|---------|------|
| PHP | 8.3+ | Langage backend |
| Symfony | 7.4 | Framework backend |
| Doctrine ORM | 3+ | ORM et gestion BDD |
| PostgreSQL | 16+ | Base de données principale |
| Mercure | latest | Temps réel (SSE) — chat, notifications |
| Lexik JWT | latest | Authentification JWT |
| KnpUOAuth2ClientBundle | latest | OAuth Google |
| Flysystem | latest | Abstraction stockage fichiers |
| Redis | 7+ | Cache (résultats FFPJP, cache applicatif) |
| Resend | latest | Emails transactionnels |

**Conventions backend :**
- PSR-12 strict
- Architecture MVC — controllers légers, logique dans les services
- POO stricte — encapsulation, héritage, polymorphisme, abstraction
- Principes SOLID systématiquement appliqués
- Commits et commentaires en **anglais**

### Services externes

| Service | Usage |
|---------|-------|
| YouTube Data API v3 | Détection lives, récupération vidéos, liste chaînes |
| API Perspective (Google) | Modération automatique — détection toxicité |
| OAuth Google | Connexion sociale |
| FFPJP (scraping) | Résultats concours par département |

### DevOps

| Outil | Usage |
|-------|-------|
| Docker + Docker Compose | Environnement de développement local |
| Coolify | CI/CD et déploiement VPS |
| VPS (Hetzner/OVH) | Hébergement production |

**Environnements :**
- `dev` — local Docker
- `prod` — VPS Coolify
- `staging` — prévu en v2

---

## 2. Architecture du projet

### Structure monorepo

```
boulio/
├── frontend/                 # React + TypeScript
│   ├── src/
│   │   ├── components/       # Composants réutilisables
│   │   ├── pages/            # Pages (routes TanStack Router)
│   │   ├── features/         # Modules fonctionnels (posts, forum, chat...)
│   │   ├── hooks/            # Hooks custom
│   │   ├── stores/           # Zustand stores
│   │   ├── api/              # Fonctions fetch + TanStack Query keys
│   │   ├── types/            # Types TypeScript globaux
│   │   └── lib/              # Utilitaires, helpers
│   ├── public/
│   ├── vite.config.ts
│   └── package.json
├── backend/                  # Symfony
│   ├── src/
│   │   ├── Controller/       # Controllers REST légers
│   │   ├── Service/          # Logique métier
│   │   ├── Repository/       # Accès données (pattern Repository)
│   │   ├── Entity/           # Entités Doctrine
│   │   ├── DTO/              # Data Transfer Objects
│   │   ├── EventSubscriber/  # Event listeners Symfony
│   │   ├── Security/         # Voters, Guards
│   │   └── Scraper/          # Scraping FFPJP
│   ├── config/
│   ├── migrations/
│   └── composer.json
├── docker/
│   ├── php/
│   ├── nginx/
│   └── postgres/
├── docker-compose.yml
├── docker-compose.prod.yml
├── CLAUDE.md                 # Contexte Claude Code projet
└── README.md
```

### Architecture backend

**Flux d'une requête :**
```
Request → Controller → Service → Repository → Entity/DTO → JsonResponse
```

**Principes :**
- Controllers : routing, validation de la requête, appel service, retour JsonResponse
- Services : logique métier, orchestration, appels repositories
- Repositories : requêtes Doctrine, pas de logique métier
- DTOs : transfert de données entre couches, sérialisation JSON
- EventSubscribers : effets de bord (notifications, logs, cache invalidation)
- Voters : gestion des autorisations par ressource

**Design patterns appliqués :**
- **Repository** — abstraction accès données
- **DTO** — transfert et sérialisation des données
- **Service Layer** — encapsulation logique métier
- **Observer** — EventSubscribers Symfony
- **Factory** — création d'entités complexes
- **Strategy** — algorithmes interchangeables (ex: tri du feed)

---

## 3. API REST

### Convention des endpoints

- Préfixe global : `/api/v1/`
- Format : JSON exclusivement
- Authentification : JWT en cookie HttpOnly
- Pas d'API Platform — controllers Symfony natifs

### Endpoints principaux

#### Authentification
```
POST   /api/v1/auth/register          Inscription email/mdp
POST   /api/v1/auth/login             Connexion email/mdp
POST   /api/v1/auth/logout            Déconnexion (suppression cookie)
POST   /api/v1/auth/refresh           Rafraîchissement token JWT
GET    /api/v1/auth/verify-email/{token}  Vérification email
GET    /api/v1/auth/google            Redirection OAuth Google
GET    /api/v1/auth/google/callback   Callback OAuth Google
```

#### Utilisateurs / Profil
```
GET    /api/v1/me                     Profil de l'utilisateur connecté
PATCH  /api/v1/me                     Mise à jour profil
GET    /api/v1/users/{id}             Profil public d'un membre
GET    /api/v1/users/{id}/posts       Posts d'un membre
```

#### Posts
```
GET    /api/v1/posts                  Feed (query: ?sort=chrono|trending&page=1)
POST   /api/v1/posts                  Créer un post
GET    /api/v1/posts/{id}             Détail d'un post
PATCH  /api/v1/posts/{id}             Modifier un post (auteur uniquement — Voter)
DELETE /api/v1/posts/{id}             Supprimer un post (auteur ou modérateur — Voter)
POST   /api/v1/posts/{id}/like        Liker un post
DELETE /api/v1/posts/{id}/like        Unliker un post
POST   /api/v1/posts/{id}/repost      Reposter
DELETE /api/v1/posts/{id}/repost      Annuler repost
```

#### Commentaires
```
GET    /api/v1/posts/{id}/comments           Commentaires d'un post
POST   /api/v1/posts/{id}/comments           Ajouter un commentaire
POST   /api/v1/comments/{id}/replies         Répondre à un commentaire (niveau 2 max)
DELETE /api/v1/comments/{id}                 Supprimer un commentaire
```

#### Blog
```
GET    /api/v1/articles               Liste articles publiés (paginée)
POST   /api/v1/articles               Créer un article (Contributeur+)
GET    /api/v1/articles/{id}          Détail article
PATCH  /api/v1/articles/{id}          Modifier article
DELETE /api/v1/articles/{id}          Supprimer article
POST   /api/v1/articles/{id}/publish  Publier (Admin ou Contributeur confirmé)
```

#### Commentaires d'articles
```
GET    /api/v1/articles/{id}/comments          Commentaires d'un article
POST   /api/v1/articles/{id}/comments          Ajouter un commentaire
POST   /api/v1/article-comments/{id}/replies   Répondre à un commentaire (niveau 2 max)
DELETE /api/v1/article-comments/{id}           Supprimer un commentaire
```

#### Forum
```
GET    /api/v1/forum/categories          Liste catégories
GET    /api/v1/forum/categories/{id}     Threads d'une catégorie
POST   /api/v1/forum/threads             Créer un thread
GET    /api/v1/forum/threads/{id}        Détail thread + messages
POST   /api/v1/forum/threads/{id}/posts  Répondre dans un thread
DELETE /api/v1/forum/posts/{id}          Supprimer un message
POST   /api/v1/forum/categories/suggest   Suggérer une catégorie (Membre)
```

#### Chat
```
GET    /api/v1/chat/messages              Historique (derniers messages, paginé)
POST   /api/v1/chat/messages              Envoyer un message (persist + publish Mercure)
```

#### YouTube
```
GET    /api/v1/youtube/channels        Liste chaînes référencées + statut live
GET    /api/v1/youtube/live            Chaînes actuellement en live
```

#### Résultats concours
```
GET    /api/v1/competitions/{dept}     Résultats par département (code dept ex: 63)
```

#### Notifications
```
GET    /api/v1/notifications           Notifications de l'utilisateur connecté
PATCH  /api/v1/notifications/{id}/read Marquer comme lue
PATCH  /api/v1/notifications/read-all  Tout marquer comme lu
PATCH  /api/v1/me/notification-prefs   Préférences de notifications
```

#### Signalements (Modération)
```
POST   /api/v1/reports                 Signaler un contenu (post, commentaire, commentaire article, message forum)
```

#### Admin
```
GET    /api/v1/admin/users             Liste membres (inclut lastLoginAt)
PATCH  /api/v1/admin/users/{id}/role   Changer le rôle d'un membre
POST   /api/v1/admin/users/{id}/ban    Bannir un membre
GET    /api/v1/admin/reports           File de modération
PATCH  /api/v1/admin/reports/{id}      Traiter un signalement
POST   /api/v1/admin/youtube/channels  Ajouter une chaîne YouTube
DELETE /api/v1/admin/youtube/channels/{id} Supprimer une chaîne
POST   /api/v1/admin/forum/categories  Créer une catégorie forum
PATCH  /api/v1/admin/forum/categories/{id} Modifier une catégorie
DELETE /api/v1/admin/forum/categories/{id} Supprimer une catégorie
POST   /api/v1/admin/notifications/broadcast Notification globale
GET    /api/v1/admin/banned-words          Liste des mots interdits
POST   /api/v1/admin/banned-words          Ajouter un mot interdit
DELETE /api/v1/admin/banned-words/{id}     Supprimer un mot interdit
```

---

## 4. Authentification et sécurité

### JWT + Cookie HttpOnly

- Token JWT stocké en **cookie HttpOnly** (non accessible au JavaScript)
- Cookie `Secure` en production (HTTPS uniquement)
- Cookie `SameSite=Strict`
- **CSRF token** ajouté sur toutes les mutations (POST, PATCH, DELETE)
- Refresh token en cookie séparé, durée de vie plus longue

### OAuth (Google)

- KnpUOAuth2ClientBundle
- Callback sécurisé avec state parameter anti-CSRF
- Création automatique du compte si premier login OAuth

### Autorisations

- **Voters Symfony** pour les autorisations par ressource (ex: seul l'auteur peut modifier un post, l'auteur ou un modérateur peut supprimer un post)
- **Rôles Symfony** : `ROLE_USER`, `ROLE_CONTRIBUTOR`, `ROLE_CONTRIBUTOR_CONFIRMED`, `ROLE_MODERATOR`, `ROLE_ADMIN`
- Hiérarchie des rôles configurée dans `security.yaml` :

```yaml
role_hierarchy:
    ROLE_CONTRIBUTOR: ROLE_USER
    ROLE_CONTRIBUTOR_CONFIRMED: ROLE_CONTRIBUTOR
    ROLE_MODERATOR: ROLE_USER
    ROLE_ADMIN: [ROLE_MODERATOR, ROLE_CONTRIBUTOR_CONFIRMED]
```

### Sécurité générale

- Validation systématique des inputs côté backend (Symfony Validator)
- Sanitisation des contenus avant stockage
- Protection CORS configurée strictement (origines autorisées uniquement)
- **Rate limiting** sur les endpoints sensibles : login, register, signalement, création post
- HTTPS obligatoire en production
- Variables sensibles en `.env.local` (jamais commitées)
- Headers de sécurité HTTP configurés (X-Frame-Options, CSP, HSTS)

---

## 5. Temps réel (Mercure)

**Usages Mercure dans Boulio :**

| Fonctionnalité | Topic Mercure |
|----------------|---------------|
| Chat global | `chat/global` |
| Notifications utilisateur | `notifications/user/{userId}` |
| Statut live YouTube | `youtube/live` |

**Principe :**
- Le backend publie sur les topics Mercure via le hub
- Le frontend subscribe aux topics via EventSource (SSE)
- Visiteurs non connectés peuvent subscribe au chat en lecture

---

## 6. Scraping FFPJP

### Stratégie

1. Inspecter les requêtes réseau du site FFPJP — si appels JSON détectés, utiliser l'endpoint directement
2. Sinon : scraping HTML avec **Symfony HttpClient** + **DomCrawler**

### Cache Redis

- Résultats mis en cache **15 minutes** par département
- Clé Redis : `ffpjp:results:{dept}`
- Invalidation manuelle possible depuis le back-office Admin
- Évite les requêtes répétées vers le site FFPJP

### Service dédié

```
src/Scraper/FfpjpScraperService.php
```

Encapsule toute la logique de scraping, appelé par le Controller via le Service competitions.

---

## 7. Intégration YouTube

### YouTube Data API v3

- Clé API stockée en variable d'environnement
- Vérification du statut live toutes les **2-3 minutes** via un Symfony Scheduler ou cron
- Résultats cachés dans Redis : `youtube:channels:status`
- Notification Mercure publiée sur `youtube/live` dès qu'un live démarre

### Quota API YouTube

- Quota gratuit : 10 000 unités/jour
- Une vérification de statut = ~1 unité par chaîne
- Largement suffisant pour le MVP (ex: 20 chaînes × 480 vérifications/jour = 9 600 unités)

---

## 8. Gestion des médias

### Flysystem (stockage local MVP)

- Images et PDF uploadés stockés sur le VPS
- Répertoire : `/var/www/boulio/storage/`
- Accessible via URL publique : `https://boulio.fr/storage/...`
- Abstraction Flysystem permet migration vers Cloudflare R2 en v2 sans refactoring

### Contraintes uploads

- Images posts : 5 max par post, formats JPG/PNG/WebP, taille max 5MB par image
- PDF : 1 par post, taille max 10MB
- Image de couverture article : 1 par article, formats JPG/PNG/WebP, taille max 5MB
- Redimensionnement automatique des images (thumbnail + full) via Imagine Bundle ou Intervention Image

---

## 9. Modération automatique

### Pipeline de modération

```
Contenu soumis (post, commentaire, message forum, message chat)
    → Filtre mots interdits (Redis set)
    → API Perspective (score toxicité)
    → Si score > seuil : masquage automatique + alerte modérateur
    → Sinon : publication normale
```

### API Perspective

- Endpoint : `https://commentanalyzer.googleapis.com/v1alpha1/comments:analyze`
- Attributs analysés : `TOXICITY`, `INSULT`, `THREAT`
- Seuil configurable par l'Admin (défaut : 0.8)
- Appel asynchrone pour ne pas bloquer la réponse API

---

## 10. Algorithme de score du feed

```
score = (likes × 2 + commentaires × 3 + reposts × 2) / (âge_en_heures + 1)
```

- Recalculé à chaque requête du feed "tendances"
- Implémenté en DQL Doctrine (calcul côté PostgreSQL pour les performances)
- Strategy pattern — `ChronoFeedStrategy` et `TrendingFeedStrategy` interchangeables

---

## 11. User Stories clés (condensées)

### Authentification
- En tant que visiteur, je veux m'inscrire rapidement avec email/pseudo/mdp pour accéder à la communauté
- En tant que visiteur, je veux me connecter via Google pour éviter de créer un nouveau compte
- En tant que membre, je veux choisir d'afficher mon vrai nom ou un pseudo pour contrôler ma vie privée

### Posts et feed
- En tant que membre, je veux publier un post avec texte et images pour partager avec la communauté
- En tant que visiteur, je veux consulter le feed sans m'inscrire pour découvrir le contenu avant de rejoindre
- En tant que membre, je veux switcher entre feed chronologique et tendances pour trouver le contenu le plus pertinent

### YouTube
- En tant que visiteur, je veux voir en un coup d'œil si une chaîne pétanque diffuse en live pour ne rien rater
- En tant que membre, je veux recevoir une notification quand un live démarre pour être alerté automatiquement

### Résultats concours
- En tant que membre, je veux cliquer sur mon département sur la carte de France pour voir les résultats de concours immédiatement
- En tant que visiteur, je veux consulter les résultats sans m'inscrire pour accéder à l'information librement

### Forum
- En tant que membre, je veux poster dans la catégorie Mercato pour discuter des transferts de mon département
- En tant que membre, je veux suggérer une nouvelle catégorie de forum pour enrichir les discussions

### Modération
- En tant que membre, je veux signaler un contenu inapproprié pour contribuer à la qualité de la communauté
- En tant que modérateur, je veux traiter une file de signalements pour maintenir la communauté saine

---

## 12. Variables d'environnement

```env
# App
APP_ENV=prod
APP_SECRET=

# Base de données
DATABASE_URL=postgresql://user:password@localhost:5432/boulio

# JWT
JWT_SECRET_KEY=%kernel.project_dir%/config/jwt/private.pem
JWT_PUBLIC_KEY=%kernel.project_dir%/config/jwt/public.pem
JWT_PASSPHRASE=

# Mercure
MERCURE_URL=https://boulio.fr/.well-known/mercure
MERCURE_PUBLIC_URL=https://boulio.fr/.well-known/mercure
MERCURE_JWT_SECRET=

# Redis
REDIS_URL=redis://localhost:6379

# OAuth Google
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# YouTube Data API
YOUTUBE_API_KEY=

# API Perspective
PERSPECTIVE_API_KEY=

# Resend (emails)
RESEND_API_KEY=

# Stockage
STORAGE_PATH=/var/www/boulio/storage
STORAGE_PUBLIC_URL=https://boulio.fr/storage
```

---

## 13. Docker (développement local)

### Services Docker Compose

```yaml
services:
  php:        # PHP 8.3 + FPM + extensions Symfony
  nginx:      # Serveur web
  postgres:   # PostgreSQL 16
  redis:      # Redis 7
  mercure:    # Hub Mercure
  frontend:   # Node 20 + Vite dev server
```

### Ports locaux

| Service | Port |
|---------|------|
| Frontend (Vite) | 5173 |
| Backend (Nginx) | 8000 |
| PostgreSQL | 5432 |
| Redis | 6379 |
| Mercure | 3000 |

---

## 14. Conventions de code

### PHP / Symfony

- PSR-12 strict
- Typage strict (`declare(strict_types=1)` dans chaque fichier)
- Type hints systématiques (paramètres + retours)
- Commentaires et commits en **anglais**
- PHPDoc sur les méthodes publiques des services

### TypeScript / React

- `strict: true` dans `tsconfig.json`
- Jamais de `any`
- Functional components uniquement
- Nommage : PascalCase composants, camelCase fonctions/variables, UPPER_SNAKE_CASE constantes
- Un composant par fichier

### Git

- Branches : `feature/nom-feature`, `fix/nom-bug`, `chore/nom-tache`
- Commits conventionnels en anglais : `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`
- PR sur `main` uniquement depuis une branche feature

---

## 15. Backlog technique v2

| Tâche | Description |
|-------|-------------|
| Stockage Cloudflare R2 | Migration Flysystem local → R2 |
| Notifications email | Intégration Resend complète avec templates |
| Environnement staging | 2ème instance VPS ou Coolify staging |
| Tests automatisés | PHPUnit (backend) + Vitest (frontend) |
| Système de follow | Table `user_follow` + feed personnalisé |
| Espaces clubs | Entités Club, pages dédiées, rôle Club |
| Monitoring | Sentry ou Bugsnag pour les erreurs production |
