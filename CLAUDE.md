# CLAUDE.md — Boulio, vitrine technique

Extrait public de [boulio.com](https://boulio.com), plateforme communautaire dédiée à la pétanque : **le flux Post, de
bout en bout**. Ni `composer.json` ni `package.json` : rien ne se lance ici, le code se vérifie dans le projet réel.

## Où lire quoi

| Fichier | Quand le lire |
|---|---|
| [`README.md`](README.md) | Ce que montre le dépôt, les choix et les design patterns |
| [`docs/technical-specifications.md`](docs/technical-specifications.md) | API, sécurité, temps réel, tests et mise en ligne |
| [`docs/mcd.md`](docs/mcd.md) | Tables, relations, index |
| [`docs/design-system.md`](docs/design-system.md) | **Avant d'écrire un composant** : jetons, composants, règles de style |

## Pile

- **Serveur** : PHP 8.4, Symfony 7.4, Doctrine ORM 3, PostgreSQL 16, Redis 7, Mercure
- **Interface** : React 19, TypeScript strict, TanStack Router et Query, Zustand (pas de Redux), Tailwind CSS 4, shadcn/ui
- **Production** : Docker, Coolify ; tests sur GitHub, mise en ligne par `make deploie`

## Architecture

`Request → Controller → Service → Repository → Entity/DTO → JsonResponse`

- **Controller** : lit la requête (`ApiRequestTrait`), appelle un service, rend une réponse. Aucune règle métier, aucune
  requête. Un controller par sujet.
- **Service** : les règles métier, une responsabilité par classe. Un effet de bord (notification, temps réel) part d'un
  événement, jamais du service lui-même.
- **Repository** : toutes les requêtes. Auteurs et médias chargés avec la liste, jamais dans une boucle.
- **DTO** : une entrée est validée par `InputValidator`, une sortie se construit par `from…()` ou `PostResponseFactory`.
  Une entité n'entre ni ne sort jamais telle quelle.
- **Voter** : qui peut modifier ou supprimer. Jamais un test de rôle dans un controller.
- **Tri du fil** : une classe par tri (`FeedStrategy`). Un nouveau tri = un cas de `FeedSort` et sa classe.

## API

- Préfixe `/api/v1/`, JSON, contrôleurs Symfony natifs (pas d'API Platform)
- JWT en cookie HttpOnly, Secure, SameSite=Strict ; jeton CSRF sur toute mutation
- Codes HTTP justes, erreurs au format Problem Details (RFC 9457), produites par `ApiProblemSubscriber` seulement
- Documentation OpenAPI par les attributs des contrôleurs

## Conventions

- **300 lignes au plus par fichier**, contrôlé par la CI : au-delà, on découpe
- PHP : PSR-12, `declare(strict_types=1)`, types partout
- React : composants fonctions, un par fichier, aucun `any` ; état serveur dans TanStack Query, état client dans Zustand
- Styles : tout vient des jetons de `@theme`. Aucune valeur entre crochets, aucun `style={{…}}` fixe ; un balisage vu deux
  fois devient un composant, ses variantes passent par CVA ; `className` reçu ne sert qu'au placement
- Accessibilité : `button` pour une action, `a` pour un lien ; erreur reliée à son champ ; tout s'utilise au clavier
- Tests : chaque route protégée a « visiteur → 401 » et « autre membre → 403 ». Côté interface, ils visent les rôles et les
  libellés, jamais une classe
- Commentaires en français, pour dire **pourquoi** ; commits en anglais (Conventional Commits), jamais automatiques

## Dépôt public

Aucun secret, aucune donnée personnelle, aucune faille encore ouverte : ni dans le code, ni dans les documents, ni dans un
message de commit.
