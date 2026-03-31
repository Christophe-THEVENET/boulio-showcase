# BOULIO — Modélisation BDD (MCD)

**Référence** : boulio-cdc-fonctionnel.md + boulio-cdc-technique.md  
**Outil** : Doctrine ORM + PostgreSQL  
**Total** : 22 tables  
**Version** : 1.1 — Février 2025  

---

## Choix de conception globaux

- Les compteurs `likesCount`, `commentsCount`, `repostsCount` sur `Post` sont **dénormalisés** — stockés en base pour les performances du feed. Mis à jour directement dans les Services via des méthodes encapsulées dans les entités (ex: `incrementLikesCount()`).
- Les compteurs `postsCount` sur `ForumThread` sont **dénormalisés** selon le même principe.
- `LIKE`, `REPOST`, `FOLLOW` et `BLOCK` ont une **clé primaire composite** (paire de FK) — garantit l'unicité sans id auto.
- `REPORT` a quatre FK nullables — une seule renseignée selon le type de contenu signalé. Contrainte CHECK en PostgreSQL.
- `FOLLOW` est modélisée en BDD mais sans logique métier développée dans le MVP.
- `NOTIFICATION.data` est en JSON — stocke le contexte variable selon le type de notification.
- Les résultats de concours FFPJP ne sont **pas persistés en base** — scrapés à la demande et cachés dans Redis.
- Les autorisations par ressource sont gérées par des **Voters Symfony** (ex: seul l'auteur ou un modérateur peut supprimer un post). Le champ `role` reste un string unique, la hiérarchie est gérée dans `security.yaml`.

---

## 1. USER

Table centrale de l'application. Gère l'identité, le profil et le rôle.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| id | int | PK, auto | Identifiant |
| pseudo | string(50) | UK, NOT NULL | Identifiant unique affiché |
| email | string(180) | UK, NOT NULL | Email de connexion |
| password | string | nullable | Null si connexion OAuth uniquement |
| displayMode | string(10) | NOT NULL | `pseudo` ou `real` |
| firstName | string(100) | nullable | Prénom — affiché si displayMode=real |
| lastName | string(100) | nullable | Nom — affiché si displayMode=real |
| avatar | string | nullable | Chemin Flysystem vers l'image |
| bio | text | nullable | Présentation libre |
| position | string(20) | nullable | `pointeur`, `tireur` ou `milieu` |
| city | string(100) | nullable | Ville facultative |
| licenseNumber | string(50) | nullable | Numéro licence FFPJP |
| ffpjpLevel | string(20) | nullable | `normal`, `honneur` ou `elite` (à vérifier) |
| role | string(30) | NOT NULL | `user`, `contributor`, `contributor_confirmed`, `moderator`, `admin` |
| isBanned | boolean | NOT NULL, default false | Bannissement |
| isEmailVerified | boolean | NOT NULL, default false | Email vérifié |
| emailVerifiedAt | datetime | nullable | Date de vérification email |
| lastLoginAt | datetime | nullable | Dernière connexion |
| createdAt | datetime | NOT NULL | Date d'inscription |
| followersCount | int | NOT NULL, default 0 | Compteur dénormalisé abonnés (phase 13) |
| followingCount | int | NOT NULL, default 0 | Compteur dénormalisé abonnements (phase 13) |
| dmPreference | string(10) | NOT NULL, default 'everyone' | `everyone`, `following` ou `nobody` (phase 16) |
| updatedAt | datetime | NOT NULL | Dernière modification |

**Autorisations :** Voters Symfony pour les autorisations par ressource. Hiérarchie des rôles dans `security.yaml` :
```yaml
role_hierarchy:
    ROLE_CONTRIBUTOR: ROLE_USER
    ROLE_CONTRIBUTOR_CONFIRMED: ROLE_CONTRIBUTOR
    ROLE_MODERATOR: ROLE_USER
    ROLE_ADMIN: [ROLE_MODERATOR, ROLE_CONTRIBUTOR_CONFIRMED]
```

**Relations :**
- OneToMany → OAuthAccount
- OneToMany → Post
- OneToMany → Comment
- OneToMany → Like
- OneToMany → Repost
- OneToMany → Article
- OneToMany → ArticleComment
- OneToMany → ForumThread
- OneToMany → ForumPost
- OneToMany → ChatMessage
- OneToMany → Notification
- OneToMany → NotificationPreference
- OneToMany → Report (reporter)
- OneToMany → Report (resolver)
- OneToMany → BannedWord (createdBy)
- OneToMany → ForumCategory (suggestedBy)
- OneToMany → Follow (follower + followed — v2)

---

## 2. OAUTH_ACCOUNT

Stocke les connexions sociales séparément du compte User. Un User peut avoir plusieurs providers.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| id | int | PK, auto | Identifiant |
| provider | string(20) | NOT NULL | `google` |
| providerId | string(255) | NOT NULL | ID retourné par le provider |

**Contrainte :** UNIQUE(provider, providerId) — un même ID provider ne peut exister qu'une fois par provider.
| user_id | int | FK → User, NOT NULL | Propriétaire du compte |
| createdAt | datetime | NOT NULL | Date de liaison |

---

## 3. POST

Publication d'un membre dans le fil social.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| id | int | PK, auto | Identifiant |
| content | text | NOT NULL | Contenu textuel |
| likesCount | int | NOT NULL, default 0 | Compteur dénormalisé |
| commentsCount | int | NOT NULL, default 0 | Compteur dénormalisé |
| repostsCount | int | NOT NULL, default 0 | Compteur dénormalisé |
| isHidden | boolean | NOT NULL, default false | Masqué par modération |
| isEdited | boolean | NOT NULL, default false | Modifié par l'auteur après publication |
| createdAt | datetime | NOT NULL | Date de publication |
| updatedAt | datetime | NOT NULL | Dernière modification |
| user_id | int | FK → User, NOT NULL | Auteur |

**Méthodes encapsulées (POO) :**
```php
incrementLikesCount() / decrementLikesCount()
incrementCommentsCount() / decrementCommentsCount()
incrementRepostsCount() / decrementRepostsCount()
```

**Relations :**
- ManyToOne → User
- OneToMany → PostMedia
- OneToMany → Comment
- OneToMany → Like
- OneToMany → Repost
- OneToMany → Report (nullable)

---

## 4. POST_MEDIA

Fichiers attachés à un post (images et PDF).

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| id | int | PK, auto | Identifiant |
| filename | string(255) | NOT NULL | Chemin Flysystem |
| type | string(10) | NOT NULL | `image` ou `pdf` |
| position | int | NOT NULL | Ordre d'affichage (0 à 4) |
| post_id | int | FK → Post, NOT NULL | Post parent |

**Contraintes métier :**
- Max 5 images par post
- Max 1 PDF par post
- Images : JPG, PNG, WebP, max 5MB
- PDF : max 10MB

---

## 5. COMMENT

Commentaire sur un post. Supporte 2 niveaux d'imbrication via `parent_id`.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| id | int | PK, auto | Identifiant |
| content | text | NOT NULL | Contenu |
| isHidden | boolean | NOT NULL, default false | Masqué par modération |
| createdAt | datetime | NOT NULL | Date |
| user_id | int | FK → User, NOT NULL | Auteur |
| post_id | int | FK → Post, NOT NULL | Post parent |
| parent_id | int | FK → Comment, nullable | Commentaire parent (niveau 2 max) |

**Règle métier :** Si `parent_id` est renseigné, le commentaire est une réponse. Un commentaire avec `parent_id` ne peut pas lui-même avoir des enfants (niveau 2 max — à valider en Service).

---

## 6. LIKE

Table de liaison User ↔ Post. Clé primaire composite. Les likes s'appliquent uniquement aux posts.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| user_id | int | FK → User, PK | Utilisateur |
| post_id | int | FK → Post, PK | Post liké |
| createdAt | datetime | NOT NULL | Date du like |

---

## 7. REPOST

Repost d'un post par un membre. Clé primaire composite (même principe que LIKE).

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| user_id | int | FK → User, PK | Membre qui reposte |
| post_id | int | FK → Post, PK | Post reposté |
| createdAt | datetime | NOT NULL | Date |

---

## 8. ARTICLE

Article de blog rédigé par un Contributeur.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| id | int | PK, auto | Identifiant |
| title | string(255) | NOT NULL | Titre |
| content | text | NOT NULL | Contenu (rich text) |
| slug | string(255) | UK, NOT NULL | URL friendly |
| coverImage | string | nullable | Chemin Flysystem vers l'image de couverture |
| status | string(20) | NOT NULL | `draft`, `pending`, `published` |
| isPinned | boolean | NOT NULL, default false | Épinglé à la une |
| publishedAt | datetime | nullable | Date de publication |
| createdAt | datetime | NOT NULL | Date de création |
| updatedAt | datetime | NOT NULL | Dernière modification |
| author_id | int | FK → User, NOT NULL | Auteur |

**Règles métier :**
- `Contributeur` → status `pending` à la création (validation Admin requise)
- `Contributeur confirmé` → peut passer directement à `published`
- Un seul article peut avoir `isPinned = true` à la fois
- `coverImage` utilisée pour l'affichage à la une, les listes d'articles et les balises Open Graph

---

## 9. ARTICLE_COMMENT

Commentaire sur un article. Même structure que Comment.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| id | int | PK, auto | Identifiant |
| content | text | NOT NULL | Contenu |
| isHidden | boolean | NOT NULL, default false | Masqué par modération |
| createdAt | datetime | NOT NULL | Date |
| user_id | int | FK → User, NOT NULL | Auteur |
| article_id | int | FK → Article, NOT NULL | Article parent |
| parent_id | int | FK → ArticleComment, nullable | Réponse (niveau 2 max) |

---

## 10. FORUM_CATEGORY

Catégorie du forum. Gère aussi les suggestions des membres.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| id | int | PK, auto | Identifiant |
| name | string(100) | NOT NULL | Nom de la catégorie |
| description | text | nullable | Description |
| position | int | NOT NULL, default 0 | Ordre d'affichage |
| status | string(20) | NOT NULL | `active` ou `suggested` |
| createdAt | datetime | NOT NULL | Date |
| suggestedBy_id | int | FK → User, nullable | Null si créée par Admin |

**Catégories initiales (status = active) :**
- Technique
- Matériel
- Mercato
- Compétitions
- Général

**Note :** La `position` est auto-incrémentée à la création (MAX(position) + 1) dans le Service pour éviter les collisions.

---

## 11. FORUM_THREAD

Sujet de discussion dans une catégorie.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| id | int | PK, auto | Identifiant |
| title | string(255) | NOT NULL | Titre du sujet |
| isLocked | boolean | NOT NULL, default false | Thread verrouillé (plus de réponses) |
| isPinned | boolean | NOT NULL, default false | Épinglé en haut de la catégorie |
| viewsCount | int | NOT NULL, default 0 | Nombre de vues |
| postsCount | int | NOT NULL, default 0 | Nombre de réponses (compteur dénormalisé) |
| lastPostAt | datetime | nullable | Date de la dernière réponse (tri par activité) |
| createdAt | datetime | NOT NULL | Date |
| updatedAt | datetime | NOT NULL | Dernière modification admin (lock, pin) |
| user_id | int | FK → User, NOT NULL | Auteur |
| category_id | int | FK → ForumCategory, NOT NULL | Catégorie parente |

**Méthodes encapsulées :**
```php
incrementPostsCount() / decrementPostsCount()
updateLastPostAt(datetime $date)
```

---

## 12. FORUM_POST

Message dans un thread de forum.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| id | int | PK, auto | Identifiant |
| content | text | NOT NULL | Contenu du message |
| isHidden | boolean | NOT NULL, default false | Masqué par modération |
| createdAt | datetime | NOT NULL | Date |
| updatedAt | datetime | NOT NULL | Dernière modification |
| user_id | int | FK → User, NOT NULL | Auteur |
| thread_id | int | FK → ForumThread, NOT NULL | Thread parent |

---

## 13. CHAT_MESSAGE

Message du chat live global. Persisté pour afficher l'historique.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| id | int | PK, auto | Identifiant |
| content | text | NOT NULL | Contenu |
| isHidden | boolean | NOT NULL, default false | Masqué par modération |
| createdAt | datetime | NOT NULL | Date |
| user_id | int | FK → User, NOT NULL | Auteur |

**Notes :**
- Seuls les X derniers messages sont chargés au démarrage (ex: 50). Les nouveaux messages arrivent via Mercure en temps réel.
- Le pipeline de modération (filtre mots interdits + API Perspective) s'applique aussi aux messages du chat.

---

## 14. YOUTUBE_CHANNEL

Chaîne YouTube pétanque référencée par l'Admin.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| id | int | PK, auto | Identifiant |
| channelId | string(100) | UK, NOT NULL | ID YouTube de la chaîne |
| name | string(255) | NOT NULL | Nom de la chaîne |
| thumbnailUrl | string | nullable | URL miniature |
| isLive | boolean | NOT NULL, default false | Statut live actuel |
| lastVideoId | string(100) | nullable | ID de la dernière vidéo |
| lastVideoTitle | string(255) | nullable | Titre de la dernière vidéo |
| lastCheckedAt | datetime | nullable | Dernière vérification API YouTube |
| addedAt | datetime | NOT NULL | Date d'ajout |

---

## 15. NOTIFICATION

Notification in-app d'un membre.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| id | int | PK, auto | Identifiant |
| type | string(30) | NOT NULL | `like`, `comment`, `repost`, `reply`, `live`, `article`, `broadcast` |
| data | json | NOT NULL | Contexte variable selon le type |
| isRead | boolean | NOT NULL, default false | Lue ou non |
| createdAt | datetime | NOT NULL | Date |
| user_id | int | FK → User, NOT NULL | Destinataire |

**Exemples de data JSON par type :**
```json
// like
{ "actorPseudo": "Marco13", "postId": 42 }

// live
{ "channelName": "Pétanque Pro TV", "channelId": "UC..." }

// article
{ "articleTitle": "Les secrets du pointeur", "articleSlug": "secrets-pointeur" }

// broadcast
{ "title": "Maintenance prévue", "message": "Boulio sera indisponible..." }
```

---

## 16. NOTIFICATION_PREFERENCE

Préférences de notifications par membre et par type.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| id | int | PK, auto | Identifiant |
| type | string(30) | NOT NULL | `like`, `comment`, `repost`, `reply`, `live`, `article`, `broadcast` |
| isEnabled | boolean | NOT NULL, default true | Activée ou non |
| user_id | int | FK → User, NOT NULL | Membre |

**Contrainte :** UNIQUE(user_id, type) — une préférence par type par membre.  
**Note :** 7 lignes créées automatiquement à l'inscription (une par type, toutes à true).

---

## 17. REPORT

Signalement d'un contenu. Une seule FK nullable renseignée selon le type.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| id | int | PK, auto | Identifiant |
| reason | text | nullable | Raison du signalement |
| status | string(20) | NOT NULL | `pending`, `resolved`, `dismissed` |
| createdAt | datetime | NOT NULL | Date du signalement |
| resolvedAt | datetime | nullable | Date de traitement |
| reporter_id | int | FK → User, NOT NULL | Membre qui signale |
| resolver_id | int | FK → User, nullable | Modérateur qui traite |
| post_id | int | FK → Post, nullable | Si signalement d'un post |
| comment_id | int | FK → Comment, nullable | Si signalement d'un commentaire |
| forumPost_id | int | FK → ForumPost, nullable | Si signalement d'un message forum |
| articleComment_id | int | FK → ArticleComment, nullable | Si signalement d'un commentaire d'article |

**Règle métier :** Exactement une des quatre FK (post_id, comment_id, forumPost_id, articleComment_id) doit être renseignée — validé en Service + contrainte CHECK PostgreSQL.

**Contrainte CHECK :**
```sql
ALTER TABLE report ADD CONSTRAINT chk_report_single_target
CHECK (
    (post_id IS NOT NULL)::int +
    (comment_id IS NOT NULL)::int +
    (forum_post_id IS NOT NULL)::int +
    (article_comment_id IS NOT NULL)::int
    = 1
);
```

---

## 18. BANNED_WORD

Mots interdits configurés par l'Admin pour la modération automatique.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| id | int | PK, auto | Identifiant |
| word | string(100) | UK, NOT NULL | Mot interdit |
| createdAt | datetime | NOT NULL | Date d'ajout |
| createdBy_id | int | FK → User, NOT NULL | Admin qui a ajouté |

**Note :** Les mots sont également chargés dans un Set Redis au démarrage pour des vérifications ultra-rapides sans requête SQL.

---

## 19. FOLLOW

Relation de follow asymétrique User → User. Logique métier implémentée en phase 13.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| follower_id | int | FK → User, PK | Membre qui suit |
| followed_id | int | FK → User, PK | Membre suivi |
| createdAt | datetime | NOT NULL | Date |

**Contrainte :** follower_id ≠ followed_id — on ne peut pas se suivre soi-même.

---

## 20. BLOCK

Relation de blocage asymétrique User → User. Implémentée en phase 13.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| blocker_id | int | FK → User, PK | Membre qui bloque |
| blocked_id | int | FK → User, PK | Membre bloqué |
| createdAt | datetime | NOT NULL | Date |

**Contrainte :** blocker_id ≠ blocked_id.
**Effets :** supprime le follow dans les deux sens, empêche les commentaires et DM, filtre les feeds.

---

## 21. DIRECT_MESSAGE

Messages privés entre deux membres. Temps réel via Mercure. Implémentée en phase 16.

| Colonne | Type | Contrainte | Description |
|---------|------|-----------|-------------|
| id | int | PK, auto | Identifiant |
| sender_id | int | FK → User, NOT NULL | Expéditeur |
| receiver_id | int | FK → User, NOT NULL | Destinataire |
| content | text | NOT NULL | Contenu du message |
| isRead | boolean | NOT NULL, default false | Lu par le destinataire |
| readAt | datetime | nullable | Date de lecture |
| createdAt | datetime | NOT NULL | Date d'envoi |

---

## 22. Récapitulatif des relations

```
USER (1) ──────────── (N) OAUTH_ACCOUNT
USER (1) ──────────── (N) POST
USER (1) ──────────── (N) COMMENT
USER (1) ──────────── (N) LIKE
USER (1) ──────────── (N) REPOST
USER (1) ──────────── (N) ARTICLE
USER (1) ──────────── (N) ARTICLE_COMMENT
USER (1) ──────────── (N) FORUM_THREAD
USER (1) ──────────── (N) FORUM_POST
USER (1) ──────────── (N) CHAT_MESSAGE
USER (1) ──────────── (N) NOTIFICATION
USER (1) ──────────── (N) NOTIFICATION_PREFERENCE
USER (1) ──────────── (N) REPORT (reporter)
USER (1) ──────────── (N) REPORT (resolver)
USER (1) ──────────── (N) BANNED_WORD (createdBy)
USER (1) ──────────── (N) FORUM_CATEGORY (suggestedBy)
USER (N) ──────────── (N) USER via FOLLOW
USER (N) ──────────── (N) USER via BLOCK
USER (1) ──────────── (N) DIRECT_MESSAGE (sender)
USER (1) ──────────── (N) DIRECT_MESSAGE (receiver)

POST (1) ──────────── (N) POST_MEDIA
POST (1) ──────────── (N) COMMENT
POST (1) ──────────── (N) LIKE
POST (1) ──────────── (N) REPOST

COMMENT (1) ────────── (N) COMMENT (parent → enfants, 2 niveaux max)

ARTICLE (1) ─────────── (N) ARTICLE_COMMENT
ARTICLE_COMMENT (1) ── (N) ARTICLE_COMMENT (parent → enfants, 2 niveaux max)

FORUM_CATEGORY (1) ── (N) FORUM_THREAD
FORUM_THREAD (1) ──── (N) FORUM_POST

REPORT (N) ──────────── (0,1) POST
REPORT (N) ──────────── (0,1) COMMENT
REPORT (N) ──────────── (0,1) FORUM_POST
REPORT (N) ──────────── (0,1) ARTICLE_COMMENT
```

---

## 21. Index recommandés

```sql
-- Feed posts (tri chronologique et tendances)
CREATE INDEX idx_post_created_at ON post(created_at DESC);
CREATE INDEX idx_post_user ON post(user_id);
CREATE INDEX idx_post_hidden ON post(is_hidden);

-- Commentaires
CREATE INDEX idx_comment_post ON comment(post_id);
CREATE INDEX idx_comment_parent ON comment(parent_id);

-- Likes par post
CREATE INDEX idx_like_post ON "like"(post_id);

-- Reposts par post
CREATE INDEX idx_repost_post ON repost(post_id);

-- Articles
CREATE INDEX idx_article_status ON article(status);
CREATE INDEX idx_article_pinned ON article(is_pinned) WHERE is_pinned = true;
CREATE INDEX idx_article_author ON article(author_id);

-- Commentaires articles
CREATE INDEX idx_article_comment_article ON article_comment(article_id);
CREATE INDEX idx_article_comment_parent ON article_comment(parent_id);

-- Forum
CREATE INDEX idx_forum_thread_category ON forum_thread(category_id);
CREATE INDEX idx_forum_thread_last_post ON forum_thread(last_post_at DESC);
CREATE INDEX idx_forum_thread_updated ON forum_thread(updated_at DESC);
CREATE INDEX idx_forum_post_thread ON forum_post(thread_id);

-- Notifications
CREATE INDEX idx_notification_user_read ON notification(user_id, is_read);
CREATE INDEX idx_notification_created ON notification(user_id, created_at DESC);

-- Reports
CREATE INDEX idx_report_status ON report(status);

-- Chat
CREATE INDEX idx_chat_message_created ON chat_message(created_at DESC);

-- OAuth
CREATE UNIQUE INDEX idx_oauth_provider ON oauth_account(provider, provider_id);

-- Follow
CREATE INDEX idx_follow_follower ON follow(follower_id);
CREATE INDEX idx_follow_followed ON follow(followed_id);

-- Block
CREATE INDEX idx_block_blocker ON block(blocker_id);
CREATE INDEX idx_block_blocked ON block(blocked_id);

-- Direct messages
CREATE INDEX idx_dm_conversation ON direct_message(sender_id, receiver_id, created_at DESC);
CREATE INDEX idx_dm_receiver_unread ON direct_message(receiver_id, is_read);
```
