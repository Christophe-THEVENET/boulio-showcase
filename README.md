# Boulio - Showcase technique

**🌐 [boulio.com](https://boulio.com)**

> Extraits de code d'une plateforme communautaire dediee a la petanque (400 000 licencies FFPJP + passionnes).
> Ce depot presente un flux fonctionnel complet (**Post**) de bout en bout, du backend au frontend.

**Le code source complet est dans un depot prive.** Ce repo est une vitrine technique.

---

## Stack technique

### Backend
- **PHP 8.3** / **Symfony 7.4**
- **Doctrine ORM 3** / **PostgreSQL 16**
- **Mercure** (SSE) — temps reel (chat, notifications, DM, feed)
- **Redis 7** — cache (mots interdits, resultats FFPJP, statuts YouTube)
- **Lexik JWT** — authentification en cookie HttpOnly (pas de localStorage)

### Frontend
- **React 19** + **TypeScript 5** (strict, zero `any`)
- **TanStack Router** — routing type-safe
- **TanStack Query** — state serveur, cache, mutations optimistes
- **Zustand** — state client
- **Tailwind CSS 4** + **shadcn/ui**
- **React Hook Form** + **Zod** — formulaires et validation

### DevOps
- **Docker** + **Docker Compose** — environnement local
- **Coolify** — CI/CD et deploiement VPS
  - Application deployee comme service Docker sur VPS
  - **PostgreSQL 16** provisionne comme ressource Coolify (managed) : volume persistant, backups automatiques, accessible uniquement depuis le reseau interne Docker (pas expose publiquement)
  - **Redis 7** provisionne de la meme facon
  - Variables d'environnement gerees dans l'interface Coolify (pas de `.env` en production)
- **Nginx** — reverse proxy avec headers securite

---

## Architecture backend

```
Request -> Controller -> Service -> Repository -> Entity/DTO -> JsonResponse
```

- **Controllers** : routing, validation requete, appel service, retour JSON. Legers, aucune logique metier.
- **Services** : logique metier, orchestration, appels repositories.
- **Repositories** : requetes Doctrine/SQL, pas de logique metier.
- **DTOs** : transfert de donnees entre couches, validation (Symfony Validator), serialisation JSON.
- **Voters** : autorisations par ressource (pas de `if isAdmin()` dans les controllers).
- **EventSubscribers** : effets de bord decouples (notifications apres like/repost/commentaire).

### Principes appliques
- **SOLID** systematiquement
- **Separation des responsabilites** — controllers legers, logique dans les services
- **Pattern Repository** — acces donnees isole
- **Pattern Observer** — EventSubscribers pour le decouplage
- **DTOs** — jamais de serialisation directe des entites (securite + flexibilite)

---

## Points techniques notables

### Algorithme de feed "Tendances"

Le tri par tendances utilise un score calcule directement en SQL natif cote PostgreSQL :

```sql
score = (likes_count * 2 + comments_count * 3 + reposts_count * 2)
        / (EXTRACT(EPOCH FROM NOW() - created_at) / 3600 + 1)
```

**Pourquoi ce choix :** les compteurs sont denormalises sur l'entite Post (`likesCount`, `commentsCount`, `repostsCount`), ce qui evite des `COUNT(*)` couteux et permet un calcul de score en une seule requete SQL sans jointures.

> Voir [`backend/Repository/PostRepository.php`](backend/Repository/PostRepository.php) — methode `getTrendingPostIds()`

### Moderation automatique via Redis

Les mots interdits sont charges depuis la base de donnees dans un cache Redis permanent. Chaque contenu soumis est verifie contre cette liste en O(n) sans acces BDD. Le cache est invalide uniquement quand un admin ajoute/supprime un mot.

> Voir [`backend/Service/ModerationService.php`](backend/Service/ModerationService.php)

### Autorisations par Voter

Chaque action sensible (edit, delete) passe par un Voter Symfony qui encapsule les regles d'autorisation :
- **Edit** : auteur uniquement
- **Delete** : auteur OU moderateur OU admin

Aucune verification de role dans les controllers — tout est delegue aux Voters.

> Voir [`backend/Security/PostVoter.php`](backend/Security/PostVoter.php)

### Authentification JWT en cookie HttpOnly

Le token JWT est stocke dans un cookie `HttpOnly + Secure + SameSite=Strict`, jamais dans le localStorage ou un header Authorization manuel. Cela protege contre les attaques XSS (JavaScript ne peut pas lire le cookie).

### Temps reel avec Mercure (SSE)

Le feed, le chat et les notifications utilisent Mercure (Server-Sent Events) plutot que des WebSockets. Mercure s'integre nativement avec Symfony et permet un push serveur unidirectionnel performant.

> Voir [`frontend/hooks/useFeedMercure.ts`](frontend/hooks/useFeedMercure.ts)

### Event-Driven Architecture

Les effets de bord (notifications) sont decouples des actions principales via des Events Symfony :
- `PostLikedEvent` -> `PostLikedSubscriber` -> creation notification
- `PostRepostedEvent` -> `PostRepostedSubscriber` -> creation notification
- `PostCommentedEvent` -> `PostCommentedSubscriber` -> creation notification

Cela respecte le **principe ouvert/ferme** (Open/Closed) : ajouter un nouvel effet de bord ne modifie pas le service existant.

---

## Structure de ce depot

```
boulio-showcase/
|
|-- backend/
|   |-- Entity/            # Post, PostMedia, Like, Repost, Comment
|   |-- Repository/        # PostRepository (algo tendances), CommentRepository
|   |-- Service/           # PostService, PostMediaService, ModerationService
|   |-- Controller/        # PostController (REST API)
|   |-- DTO/
|   |   |-- Post/          # CreatePostRequest, UpdatePostRequest, PostResponse
|   |   |-- Comment/       # CreateCommentRequest, CommentResponse
|   |-- Security/          # PostVoter, CommentVoter
|   |-- Event/             # PostLikedEvent, PostRepostedEvent, PostCommentedEvent
|   |-- EventSubscriber/   # Subscribers de notification
|
|-- frontend/
|   |-- types/             # Interfaces TypeScript (Post, Comment, Media...)
|   |-- api/               # Hooks TanStack Query (queries, mutations, cache)
|   |-- components/        # PostCard, PostFeed (infinite scroll), CreatePostModal
|   |-- hooks/             # useFeedMercure (temps reel SSE)
|   |-- pages/             # Page d'accueil avec feed
|
|-- devops/
|   |-- docker-compose.yml # Stack complete (PHP, Nginx, PostgreSQL, Redis, Mercure)
|   |-- default.conf       # Config Nginx (reverse proxy, headers securite)
|   |-- Dockerfile         # Build PHP custom
|
|-- docs/
|   |-- technical-specifications.md  # API REST, auth, architecture, endpoints
|   |-- mcd.md                       # Modelisation BDD (20 tables)
|   |-- design-system.md            # Design system complet (couleurs, typos, composants)
```

---

## Flux complet d'un Post

### Backend : creation d'un post

1. **`PostController::create()`** — recoit la requete, valide via `CreatePostRequest` (DTO + Symfony Validator)
2. **`PostService::create()`** — logique metier : moderation du contenu, persistance, publication Mercure
3. **`ModerationService::shouldBlock()`** — verifie les mots interdits (cache Redis)
4. **`PostMediaService::attachToPost()`** — gestion des fichiers (images, documents) via Flysystem
5. **`PostResponse::fromEntity()`** — serialisation de l'entite en DTO de reponse

### Backend : interaction (like)

1. **`PostController::like()`** — verifie l'authentification, appelle le service
2. **`PostService::like()`** — cree le Like, incremente `likesCount` (compteur denormalise), dispatche `PostLikedEvent`
3. **`PostLikedSubscriber`** — ecoute l'event, cree une notification pour l'auteur du post

### Frontend : affichage du feed

1. **`index.tsx`** — page d'accueil, monte le composant `PostFeed`
2. **`PostFeed.tsx`** — infinite scroll, tri (chrono/tendances/abonnements), skeleton loading
3. **`posts.ts`** — hooks TanStack Query (`useInfinitePostsQuery`) avec gestion du cache et pagination
4. **`PostCard.tsx`** — affichage complet d'un post (medias, likes, commentaires imbriques, actions)
5. **`useFeedMercure.ts`** — ecoute les nouveaux posts en temps reel via SSE, affiche "X nouveaux posts"

---

## Securite

### JWT en cookie HttpOnly

Le token JWT est stocke dans un cookie `HttpOnly + Secure + SameSite=Strict` — jamais dans le `localStorage` ni dans un header `Authorization` manuel. Cela protege contre les attaques XSS (JavaScript ne peut pas lire le cookie) et CSRF (SameSite=Strict bloque les requetes cross-site).

### Autorisations par Voter Symfony

Aucune verification de role dans les controllers — tout est delegue a des Voters Symfony. Le `PostVoter` encapsule les regles metier : edition reservee a l'auteur, suppression autorisee a l'auteur, au moderateur ou a l'admin.

> Voir [`backend/Security/PostVoter.php`](backend/Security/PostVoter.php) et [`backend/Security/CommentVoter.php`](backend/Security/CommentVoter.php)

### Moderation automatique (Redis)

Les mots interdits sont charges en memoire depuis Redis (cache permanent, `TTL = 0`). Chaque contenu soumis est verifie sans acces BDD. Le cache est invalide uniquement quand un admin modifie la liste.

> Voir [`backend/Service/ModerationService.php`](backend/Service/ModerationService.php)

### Headers de securite Nginx

`X-Frame-Options`, `X-Content-Type-Options`, `HSTS`, `Permissions-Policy` et une CSP stricte sont configures sur toutes les reponses. Les fichiers `.php` hors `index.php` et les repertoires sensibles (`/config`, `/vendor`, `/var`) retournent 404.

> Voir [`devops/default.conf`](devops/default.conf)

---

## La plateforme complete

Boulio ne se limite pas aux posts. La plateforme inclut egalement :

- **Forum** — 5 categories, threads, reponses
- **Blog** — articles avec workflow de validation contributeur
- **Chat live** — salon global en temps reel (Mercure)
- **Resultats FFPJP** — carte SVG interactive, scraping + cache Redis
- **YouTube** — chaines petanque, detection de lives automatique
- **Notifications** — 7 types, preferences par utilisateur, temps reel
- **Moderation** — pipeline auto + file de signalements
- **Admin** — back-office complet (membres, roles, contenus)

---

## Contact

Developpe par **Christophe THEVENET**, developpeur full-stack freelance specialise Symfony / React / SQL.

[christophethevenet.fr](https://christophethevenet.fr)
