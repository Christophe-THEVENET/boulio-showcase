# Boulio — Showcase technique
### Plateforme communautaire dédiée à la pétanque  

> **Projet conçu seul, architecturé et développé entièrement assisté par Claude AI et Claude Code (Anthropic)**  
> De la conception à la mise en production — cahiers des charges, MCD, maquettes, code backend et frontend.
  
<br>

🌐 **[boulio.com](https://boulio.com)** — déployé en production  

<br>

[![CI](https://github.com/Christophe-THEVENET/boulio-showcase/actions/workflows/ci.yml/badge.svg)](https://github.com/Christophe-THEVENET/boulio-showcase/actions/workflows/ci.yml)
![PHP](https://img.shields.io/badge/PHP_8.4-777BB4?style=flat&logo=PHP&logoColor=white)
![Symfony](https://img.shields.io/badge/Symfony_7.4-000000?style=flat&logo=Symfony&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_16-4169E1?style=flat&logo=PostgreSQL&logoColor=white)
![Redis](https://img.shields.io/badge/Redis_7-DC382D?style=flat&logo=Redis&logoColor=white)
![Mercure](https://img.shields.io/badge/Mercure_SSE-FF6B35?style=flat)
![React](https://img.shields.io/badge/React_19-61DAFB?style=flat&logo=React&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript_6-3178C6?style=flat&logo=TypeScript&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-FF4154?style=flat&logo=ReactQuery&logoColor=white)
![TanStack Router](https://img.shields.io/badge/TanStack_Router-FF4154?style=flat)
![Zustand](https://img.shields.io/badge/Zustand-433E38?style=flat)
![React Hook Form](https://img.shields.io/badge/React_Hook_Form-EC5990?style=flat&logo=ReactHookForm&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=flat&logo=Zod&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=flat&logo=TailwindCSS&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat&logo=Docker&logoColor=white)
![Coolify](https://img.shields.io/badge/Coolify-6C47FF?style=flat)

---

## Le projet

Je suis joueur de pétanque. Et comme beaucoup de joueurs, je navigue entre le site FFPJP pour les résultats (peu ergonomique), Facebook pour les discussions, YouTube pour suivre les lives, sans jamais avoir un outil fait pour nous.

Boulio centralise tout ça en une seule plateforme : réseau social, forum, résultats FFPJP, diffusions YouTube en direct et chat en temps réel. Cible : 400 000 licenciés FFPJP et les joueurs non licenciés et les passionnés.

C'est aussi une vitrine de mon savoir-faire en tant que développeur full-stack freelance — le code de ce dépôt est un extrait complet : le flux Post, de bout en bout.

---

## Développé avec Claude AI — du début à la fin

Ce projet illustre mon workflow avec l'IA comme co-pilote de développement professionnel.

**Conception avec Claude.ai**
- plan d'action détaillé, découpé en étapes et tâches
- Cahiers des charges fonctionnel et technique (v2, en production)
- Modélisation de la base de données (MCD Merise)
- Choix d'architecture : j'ai défini la stack et les grandes lignes, Claude a challengé les choix et aidé à les affiner au fil des échanges
- Maquettes et charte graphique avec Figma 

**Développement avec Claude Code**
- Génération et itération du code backend (Symfony) et frontend (React + TypeScript)
- Evolution feature par feature
- Debugging, refactoring, revues d'architecture, de sécurité, et d'optimisation
- Rédaction de la documentation technique

Le résultat : une application full-stack complète, déployée en production, développée en solo en 1 mois et demi, avec une productivité qui n'aurait pas été possible autrement. C'est ce que le développement assisté par IA permet aujourd'hui quand on sait l'utiliser.

---

## Stack technique

### Backend
| Technologie | Rôle |
|---|---|
| PHP 8.4 / Symfony 7.4 | Framework backend |
| Doctrine ORM 3 / PostgreSQL 16 | Persistance des données |
| Mercure (SSE) | Temps réel — chat, notifications, DM |
| Redis 7 | Cache — mots interdits, résultats FFPJP — et limites de tentatives |
| Lexik JWT | Auth en cookie HttpOnly (pas de localStorage) |
| Resend | Emails transactionnels |
| Cloudflare Turnstile | Anti-bot à l'inscription |

### Frontend
| Technologie | Rôle |
|---|---|
| React 19 + TypeScript 6 (strict, zéro `any`) | Framework UI |
| TanStack Router | Routing type-safe |
| TanStack Query | State serveur, cache, mutations optimistes |
| Zustand | State client |
| Tailwind CSS 4 + shadcn/ui | Styles : jetons dans `@theme`, variantes par CVA |
| React Hook Form + Zod | Formulaires et validation |

### DevOps
- Docker + Docker Compose — environnement local
- GitHub Actions — contrôles et tests à chaque push ([`devops/ci.yml`](devops/ci.yml))
- Coolify — déploiement VPS (Hetzner), lancé par `make deploie` une fois la CI verte
- PostgreSQL et Redis provisionnés comme ressources managées Coolify
- Traefik — reverse proxy + SSL Let's Encrypt automatique

---

## Architecture

```
Request → Controller → Service → Repository → Entity/DTO → JsonResponse
```

- **Controllers** — ils lisent la requête, appellent un service, rendent une réponse. Aucune règle métier
- **Services** — les règles métier, une responsabilité par classe
- **Repositories** — les requêtes, sans N+1 : le nombre de requêtes du fil ne dépend pas du nombre de posts, un test le vérifie
- **DTOs** — en entrée (validés) comme en sortie, jamais une entité exposée
- **Voters** — autorisations par ressource, aucun `isAdmin()` dans les controllers

### Design patterns

| Pattern | Où | Pourquoi |
|---|---|---|
| Strategy | [`Service/Feed/`](backend/Service/Feed) | Un tri du fil = une classe. En ajouter un ne modifie pas les autres |
| Observer | [`Event/`](backend/Event), [`EventSubscriber/`](backend/EventSubscriber) | Publier un post ignore tout des notifications et du temps réel |
| Factory | [`PostResponseFactory`](backend/Service/PostResponseFactory.php) | Un seul endroit construit la réponse d'un post, vue par un membre donné |
| Repository | [`Repository/`](backend/Repository) | Les services ne connaissent pas le SQL |
| DTO | [`DTO/`](backend/DTO) | L'API garde sa forme quand la base change |

L'API REST est construite avec des **controllers Symfony natifs** (pas d'API Platform) — préfixe `/api/v1/`, format JSON exclusivement, auth JWT en cookie HttpOnly, jeton CSRF sur toutes les mutations. Les erreurs suivent un format unique, Problem Details (RFC 9457), et la documentation OpenAPI vient des attributs du code.

> Voir [`docs/technical-specifications.md`](docs/technical-specifications.md) pour la liste complète.

---

## Choix techniques clés

**JWT en cookie HttpOnly**  
Le token n'est jamais exposé au JavaScript — protection XSS native. Cookie `Secure` + `SameSite=Strict` en production.

**Compteurs dénormalisés**  
`likesCount`, `commentsCount`, `repostsCount` sur `Post` — mis à jour dans les Services via méthodes encapsulées. Performances du feed sans agrégats SQL à chaque requête.

**Modération (Redis)**  
La liste des mots interdits est lue en base au premier contrôle, puis gardée dans Redis. Un changement par un admin la recharge.

**Une seule connexion temps réel par onglet**  
Chat, notifications, messages privés et annonce des nouveaux posts partagent un même flux Mercure (SSE). Le fil annonce les nouveautés sans bouger sous les yeux du lecteur.

**Résultats FFPJP**  
Relevés par des tâches planifiées, enregistrés en base, lus à travers un cache Redis. Aucune visite n'appelle le site source.

---

## Qualité et tests

| Ce qui est vérifié | Avec |
|---|---|
| Chaque route protégée : un visiteur reçoit 401, un autre membre 403 | PHPUnit, [`PostAccessTest`](backend/tests/Functional/PostAccessTest.php) |
| La vie d'un post, les réactions, le blocage, les fichiers joints | PHPUnit, [`tests/Functional/`](backend/tests/Functional) |
| Le nombre de requêtes SQL du fil | PHPUnit, [`FeedTest`](backend/tests/Functional/FeedTest.php) |
| Les composants, par leurs rôles et leurs libellés, y compris au clavier et quand le serveur refuse | Vitest, React Testing Library, MSW : les `*.test.tsx`, à côté des composants |
| Le style (PSR-12) et la taille des fichiers, 300 lignes au plus | [CI de ce dépôt](.github/workflows/ci.yml) |

L'extrait compte 38 tests côté serveur et 23 côté interface. Ils ont besoin de l'application entière pour tourner : je les lance dans une copie du projet réel, avec PHPStan (niveau 8), `tsc` et ESLint.

> **Ce que ce dépôt montre exactement.** Le flux Post de Boulio, remanié pour la lecture : fichiers découpés, format d'erreur RFC 9457, tests ajoutés. L'application en ligne fait la même chose, avec des fichiers parfois plus longs et son format d'erreur d'origine.

---

## Déploiement

**Infrastructure**  
VPS Hetzner sécurisé (firewall, SSH hardened, fail2ban), déployé avec Docker via Coolify et ses ressources natives (PostgreSQL, Redis, provisionnés directement dans Coolify).

**Mise en ligne**  
`make deploie`, depuis mon poste : la CI doit être verte, la base est sauvegardée, puis Coolify déploie et le site est contrôlé. Un simple push ne met rien en ligne. Reverse proxy Traefik avec SSL Let's Encrypt automatique.

**Backups**  
Crons configurés sur le VPS pour des sauvegardes automatiques régulières (base de données + fichiers uploadés + config Coolify). Commande de rapatriement pour télécharger l'ensemble des backups en local sur mon poste.

**Monitoring**  
- **Umami** — analytics de trafic (auto-hébergé, RGPD-friendly)
- **Uptime Kuma** — monitoring de disponibilité et alertes de statut
- Hetzner Cloud Console — monitoring des ressources VPS (CPU, RAM, disque)

---

## Ce que contient ce dépôt

Extrait fonctionnel complet autour du flux **Post** :

```
backend/
├── Controller/       Post, réactions, fichiers joints, commentaires : un controller par sujet
├── DTO/              Entrées validées et réponses de l'API
├── Entity/           Post, PostMedia, Like, Repost, Comment
├── Enum/             FeedSort
├── Event/            PostCreated, PostLiked, PostReposted, PostCommented
├── EventSubscriber/  Notifications, temps réel, erreurs de l'API
├── Repository/       PostRepository (tendances en SQL), CommentRepository
├── Security/         PostVoter, CommentVoter
├── Service/          Posts, réactions, fichiers, modération ; Feed/ pour les tris
└── tests/            PHPUnit

frontend/
├── api/              Hooks TanStack Query (lectures, mutations, cache)
├── components/       PostCard, PostFeed, CreatePostModal et leurs parties, avec leurs tests
├── hooks/            Temps réel, bascule optimiste, fichiers joints
├── lib/              Données structurées schema.org
├── pages/            Page d'accueil
├── test/             Fausse API et données de test
└── types/            Types de l'API

devops/
├── Dockerfile, docker-compose.yml
├── default.conf, security-headers.inc    Nginx
└── ci.yml            CI de l'application complète

docs/                 Spécifications techniques, MCD, design system
```

---

## La plateforme complète

Ce dépôt expose le flux Post. L'application en production inclut également :

- **Forum** — catégories, threads, réponses
- **Chat live** — salon global temps réel (Mercure SSE)
- **Messages directs** — conversations privées 1-to-1
- **YouTube** — chaînes pétanque, détection de lives automatique (API v3)
- **Résultats FFPJP** — carte SVG France interactive, relevés planifiés, suivi en direct
- **Notifications** — préférences par utilisateur, temps réel
- **Modération** — mots interdits et file de signalements
- **Back-office admin** — membres, rôles, contenus, broadcast

---

## Contact

**Christophe THEVENET — DIGITOB**  
Développeur web full-stack freelance — Symfony / React / TypeScript

🌐 [christophethevenet.fr](https://christophethevenet.fr)  
📧 digitob@yahoo.com  
💼 Disponible pour missions freelance

---

*Code source complet dans un dépôt privé. Ce dépôt est une vitrine technique.*
