# Boulio — Spécifications techniques

**Projet** : Boulio, plateforme communautaire dédiée à la pétanque
**Auteur** : Christophe THEVENET — DIGITOB

> Ce document décrit l'application entière. Ce dépôt n'en montre que le flux Post : les fichiers cités ailleurs restent
> dans le dépôt privé.

---

## 1. Stack technique

### Frontend

| Technologie | Version | Rôle |
|-------------|---------|------|
| React | 19 | Framework UI |
| TypeScript | 6 | Typage statique — obligatoire, jamais de JS pur |
| Vite | 8 | Bundler et dev server |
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
| PHP | 8.4+ | Langage backend |
| Symfony | 7.4 | Framework backend |
| Doctrine ORM | 3+ | ORM et gestion BDD |
| PostgreSQL | 16+ | Base de données principale |
| Mercure | latest | Temps réel (SSE) — chat, notifications |
| Lexik JWT | latest | Authentification JWT |
| KnpUOAuth2ClientBundle | latest | OAuth Google |
| Flysystem | latest | Abstraction stockage fichiers |
| Redis | 7+ | Cache (résultats, mots interdits), compteurs des limites de tentatives |
| Resend | latest | Emails transactionnels |

**Conventions backend :**
- PSR-12 strict
- Architecture MVC — controllers légers, logique dans les services
- POO stricte — encapsulation, héritage, polymorphisme, abstraction
- Principes SOLID, sans abstraction « au cas où »
- Commits en **anglais**, commentaires en **français**

### Services externes

| Service | Usage |
|---------|-------|
| YouTube Data API v3 | Détection lives, récupération vidéos, liste chaînes |
| OAuth Google | Connexion sociale |
| FFPJP (scraping) | Résultats concours par département |

### DevOps

| Outil | Usage |
|-------|-------|
| Docker + Docker Compose | Environnement de développement local |
| GitHub Actions | Contrôles et tests à chaque push sur `dev` et `main` |
| Coolify | Déploiement sur le VPS, lancé par `make deploie` |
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
- Pas d'API Platform — controllers Symfony natifs, documentation OpenAPI par NelmioApiDocBundle
- Codes HTTP justes : 201 créé, 204 sans contenu, 401 non connecté, 403 interdit, 404 introuvable, 422 données
  invalides, 429 trop de demandes ; jamais un 200 qui contient une erreur

**Format d'erreur unique**, Problem Details ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)), produit à un seul
endroit (`ApiProblemSubscriber`) :

```json
{
  "type": "about:blank",
  "title": "Unprocessable Content",
  "status": 422,
  "detail": "…",
  "violations": [{ "propertyPath": "content", "title": "…" }]
}
```

> Ce format a été ajouté dans ce dépôt vitrine. L'application en ligne garde encore son format d'origine
> (`{"error": "…"}`), que son interface consomme.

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
GET    /api/v1/posts                  Feed (query: ?sort=chrono|trending|following&page=1)
POST   /api/v1/posts                  Créer un post
GET    /api/v1/posts/{id}             Détail d'un post
PATCH  /api/v1/posts/{id}             Modifier un post (auteur uniquement — Voter)
DELETE /api/v1/posts/{id}             Supprimer un post (auteur ou modérateur — Voter)
POST   /api/v1/posts/{id}/like        Liker un post
DELETE /api/v1/posts/{id}/like        Unliker un post
POST   /api/v1/posts/{id}/repost      Reposter
DELETE /api/v1/posts/{id}/repost      Annuler repost
POST   /api/v1/posts/{id}/media         Joindre des fichiers
DELETE /api/v1/posts/{id}/media/{mediaId}  Retirer un fichier
```

#### Commentaires
```
GET    /api/v1/posts/{id}/comments           Commentaires d'un post
POST   /api/v1/posts/{id}/comments           Ajouter un commentaire
POST   /api/v1/posts/{id}/comments/{commentId}/replies  Répondre à un commentaire (niveau 2 max)
DELETE /api/v1/comments/{id}                 Supprimer un commentaire
```

#### Forum
```
GET    /api/v1/forum/categories          Liste catégories
GET    /api/v1/forum/categories/{id}     Threads d'une catégorie
GET    /api/v1/forum/threads             Threads de toutes les catégories, les plus récents d'abord
POST   /api/v1/forum/threads             Créer un thread (titre seul, sans message d'ouverture)
GET    /api/v1/forum/threads/{slug}      Détail thread + messages, ordre chronologique (ancien slug servi aussi) ; ?page=N, sans page = dernière page
POST   /api/v1/forum/threads/{id}/posts  Poster un message dans un thread
DELETE /api/v1/forum/posts/{id}          Supprimer un message (le thread reste, même vide)
POST   /api/v1/forum/categories/suggest   Suggérer une catégorie (Membre)
```

Un thread n'a pas de message d'ouverture : il naît avec son titre, et tous les
messages s'y postent ensuite. Un thread vide est un état normal ; seule la
modération supprime un thread.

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
GET    /api/v1/competitions            Concours (?status=finished&dept[]=063&page=1), avec leur issue : `winner` ou `qualified_count`
GET    /api/v1/competitions/live       Concours en cours
GET    /api/v1/competitions/coverage   Départements suivis, et leur nombre de concours terminés (`results_count`)
GET    /api/v1/competitions/{slug}     Fiche : tours, parties, équipes
GET    /api/v1/players?q=nom           Joueurs par début de nom, avec leurs concours et leur résultat (20 par page, `page=2`).
                                       Sans les catégories jeunes ni les fiches masquées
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
POST   /api/v1/reports                 Signaler un contenu (post, commentaire, message forum)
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
PATCH  /api/v1/admin/forum/threads/{id}    Renommer un thread (le slug suit, l'ancien redirige en 301)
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
- **Rôles Symfony** : `ROLE_USER`, `ROLE_MODERATOR`, `ROLE_ADMIN`
- Hiérarchie des rôles configurée dans `security.yaml` :

```yaml
role_hierarchy:
    ROLE_MODERATOR: ROLE_USER
    ROLE_ADMIN: ROLE_MODERATOR
```

### Sécurité générale

- Validation systématique des inputs côté backend (Symfony Validator)
- Sanitisation des contenus avant stockage
- Protection CORS configurée strictement (origines autorisées uniquement)
- **Rate limiting** sur les endpoints sensibles : login, register, signalement, création post
- HTTPS obligatoire en production
- Variables sensibles en `.env.local` (jamais commitées)
- Headers de sécurité HTTP configurés (X-Frame-Options, CSP, HSTS) ; seule page affichable dans un autre site : `GET /integration/resultats/{code}` (HTML, publique), le tableau de résultats des comités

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

## 6. Résultats de concours

- Des relevés planifiés (crons) lisent le site de la fédération avec **Symfony HttpClient** et **DomCrawler**, et
  enregistrent les concours en base
- Un processus à part (`worker`) suit les concours du jour
- L'API lit la base à travers un cache Redis : aucune visite ne déclenche d'appel au site source

---

## 7. Intégration YouTube

### YouTube Data API v3

- Clé API stockée en variable d'environnement, envoyée dans l'en-tête `X-Goog-Api-Key`
- Une commande planifiée vérifie les chaînes chaque minute : flux RSS d'abord, puis un seul appel groupé à l'API
- Une chaîne peut diffuser plusieurs lives à la fois : tous sont gardés
- Notification Mercure publiée sur `youtube/live` dès que les lives d'une chaîne changent
- Le service compte ses unités et se restreint avant d'épuiser le quota gratuit de la journée

---

## 8. Gestion des médias

### Stockage (Flysystem)

- Fichiers stockés sur le VPS, hors du code
- Accessible via URL publique : `/storage/...`
- Abstraction Flysystem permettrait de passer à un stockage objet sans toucher au reste

### Contraintes uploads

- Images posts : 5 max par post, formats JPG/PNG/WebP, 5 Mo par image
- Documents : 4 par post, PDF, Word ou Excel, 10 Mo chacun
- Type réel lu dans le contenu, jamais d'après l'extension
- Images réduites et converties en WebP, version téléphone à part ; dimensions gardées en base

---

## 9. Modération

```
Contenu soumis (post, commentaire, message du forum ou du chat)
    → Mot interdit : refus, 422
    → Sinon : publication
    → Signalement d'un membre : file de modération
```

- `ModerationService` cherche des mots entiers, sans tenir compte des majuscules
- La liste est lue en base au premier contrôle puis gardée dans Redis ; un changement par un admin la recharge

---

## 10. Algorithme de score du feed

```
score = (likes × 2 + commentaires × 3 + reposts × 2) / (âge_en_heures + 1)
```

- Calculé par PostgreSQL à chaque lecture du fil « tendances » (`PostRepository::findTrending`)
- **Strategy** : un tri = une classe qui implémente `FeedStrategy` (`ChronoFeed`, `TrendingFeed`, `FollowingFeed`).
  `FeedService` choisit d'après `FeedSort` ; un nouveau tri s'ajoute sans modifier les autres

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
MERCURE_URL=
MERCURE_PUBLIC_URL=
MERCURE_JWT_SECRET=

# Redis
REDIS_URL=redis://localhost:6379

# OAuth Google
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# YouTube Data API
YOUTUBE_API_KEY=

# Resend (emails)
RESEND_API_KEY=

# Stockage
STORAGE_PATH=/var/www/boulio/storage
STORAGE_PUBLIC_URL=
```

---

## 13. Docker (développement local)

### Services Docker Compose

```yaml
services:
  php:        # PHP 8.4 + FPM + extensions Symfony
  nginx:      # Serveur web
  postgres:   # PostgreSQL 16
  redis:      # Redis 7
  mercure:    # Hub Mercure
  frontend:   # Node 24 + Vite dev server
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
- Commentaires en **français**, pour dire pourquoi ; commits en **anglais**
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
- `dev` fusionnée dans `main`, puis `make deploie`

---

## 15. Tests et mise en ligne

| Contrôle | Outil |
|---|---|
| Style du code | PHP-CS-Fixer (PSR-12), ESLint |
| Types | TypeScript strict, `tsc` |
| Serveur | PHPUnit : services, puis chaque route protégée (visiteur → 401, autre membre → 403) |
| Interface | Vitest, React Testing Library, MSW ; les tests visent les rôles et les libellés |
| Base | Base neuve construite par les migrations, puis comparée au code |
| Dépendances | `composer audit` : rien ne part tant qu'une faille connue est ouverte |

GitHub lance le tout à chaque push sur `dev` et `main` ([`devops/ci.yml`](../devops/ci.yml)). `make deploie` attend ce
résultat, sauvegarde la base, met en ligne, puis contrôle le site. Une mise en ligne ne fait qu'ajouter à la base :
revenir à la version précédente reste toujours possible.
