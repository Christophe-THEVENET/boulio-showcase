# Boulio — Design System

> Ce fichier est la référence unique pour implémenter l'UI en React + Tailwind CSS.
> Les maquettes et les composants cités hors du flux Post restent dans le dépôt privé.

---

## Résumé rapide

Palette : dark teal (#13272C bg), bleu ciel (#57A9BD primary), doré (#E8B036 accent), quasi-blanc (#F9F8FE text).
Typos : Comfortaa (titres), Lato (corps).
Logo : "boulio" — le "io" toujours en #E8B036.
Layout desktop : 3 colonnes (sidebar nav 210px | contenu central | chat 260px).
Layout mobile : bottom bar 5 onglets, contenu pleine largeur.
Pages auth : centrées, sans navigation.
Pages admin/modération : sidebar dédiée, pas de chat.

---

## 1. Couleurs

### Palette principale

| Token | Hex | Tailwind Custom | Usage |
|-------|-----|-----------------|-------|
| `bg-base` | `#13272C` | `bg-boulio-base` | Fond principal, inputs, éléments enfoncés |
| `bg-card` | `#17303A` | `bg-boulio-card` | Cards, sidebars, bottom nav, modales |
| `bg-surface` | `#162D35` | `bg-boulio-surface` | Thumbnails, zones imbriquées dans les cards |
| `bg-hover` | `#1E3D4A` | `bg-boulio-hover` | Hover sur les cards, zones secondaires |
| `primary` | `#57A9BD` | `text-boulio-primary` | Boutons, liens, icônes actives, accents UI |
| `primary-muted` | `#468D9E` | `text-boulio-primary-muted` | Hover sur primary, accents secondaires |
| `accent` | `#E8B036` | `text-boulio-accent` | Logo "io", CTA forts, badges dorés, broadcast |
| `accent-edge` | `#A97D1C` | `fill-boulio-accent-edge` | Tranche d'une pièce ou d'une touche dorée en relief |
| `accent-dim` | `#5B5F45` | `bg-boulio-accent-dim` | Doré éteint : zone comprise dans « National » |
| `text` | `#F9F8FE` | `text-boulio-text` | Texte principal (quasi-blanc) |
| `text-muted` | `#8AACB8` | `text-boulio-muted` | Texte secondaire, timestamps. Jamais en transparence pour un texte (`/60`) : illisible |
| `placeholder` | `#7A9AA6` | — | Indication d'un champ vide, posée une fois dans `index.css` : rien à écrire sur le champ |
| `danger` | `#B74E43` | `bg-boulio-danger` | Fonds, bords et pastilles : LIVE, suppressions, bandeau d'erreur |
| `danger-light` | `#F88077` | `text-boulio-danger-light` | Texte et icônes rouges |
| `success` | `#27AE60` | `text-boulio-success` | Statut en ligne, validation, email vérifié |

### Couleurs contextuelles

| Usage | Couleur |
|-------|---------|
| Live badge | `LiveBadge` : point rouge qui respire et « En direct », sans pastille. Sur une image (`on="image"`) : étiquette rouge pleine, point blanc. Onglet « En direct » fermé : `chip-live`, fond rouge très doux. Ni ruban, ni halo, ni lueur |
| Rôle Membre | `#57A9BD` opacity 0.1 bg + texte |
| Rôle Contributeur | `#E8B036` opacity 0.1 bg + texte |
| Rôle Modérateur | `#9B59B6` opacity 0.1 bg + texte |
| Rôle Admin | `#E8B036` opacity 0.1 bg + texte |
| Rôle Banni | `#E74C3C` opacity 0.1 bg + texte |
| Catégorie Technique | `#57A9BD` |
| Catégorie Matériel | `#E8B036` |
| Catégorie Compétitions | `#27AE60` |
| Catégorie Général | `#8AACB8` |
| Google OAuth | `#EA4335` |
| Or (podium) | `#E8B036` |
| Argent (podium) | `#C0C0C0` |
| Bronze (podium) | `#CD7F32` |

### Règles de style (contrôlées par ESLint, bloquantes en CI)

Tous les jetons sont dans `frontend/src/styles/theme.css` (Tailwind 4, sans `tailwind.config.js`). En cas d'écart avec
les tableaux de ce document, **ce fichier fait foi**.

- **Rien entre crochets** : ni `text-[10px]`, ni `bg-[#…]`, ni `z-[9999]`. Un multiple de 4 px a déjà sa classe, au quart
  près (`px-4.5` = 18 px, `min-h-3.5` = 14 px). Sinon, il manque un jeton : l'ajouter dans `theme.css`, nommé par son rôle.
- **Un nouveau jeton de taille, rayon, ombre, interligne ou interlettrage s'ajoute aussi à `THEME_TOKENS`**
  (`lib/utils.ts`) : sinon `cn()` prend `text-caption` pour une couleur et efface celle d'à côté. Un test le vérifie.
- **Couches et tailles calées sur l'écran** : variables de `:root`, employées par `z-(--z-popover)`, `max-h-(--h-overlay)`.
- **`style={{…}}`** seulement pour une valeur calculée à l'exécution (position, teinte d'une catégorie).
- **Classes écrites en entier**, jamais fabriquées (`bg-${couleur}-600`) : Tailwind ne les verrait pas.
- **Balisage vu deux fois → composant**, variantes par CVA ; le `className` reçu ne sert qu'au placement.
- **Contraste** : 4,5:1 pour tout texte. ESLint refuse `text-boulio-danger`, `placeholder:text-…` et les gris transparents ;
  `theme.test.ts` recalcule les contrastes à partir de `theme.css`. `/30` et `/40` : séparateurs et décor seulement.
- **Rien ne bouge à l'arrivée du contenu** : un bloc d'attente a la hauteur de ce qu'il remplace, et c'est un composant à
  part (`MessagesSkeleton`, `ChannelsSkeleton`) : écrit dans le même composant, il est compté comme un saut.
- Admis entre crochets : `has-[:checked]` (un état) et `transition-[width]` (une liste de propriétés).
- Une classe écrite dans une feuille CSS maison se déclare dans la liste `ignore` d'`eslint.config.js`.

| Composant | Pour |
|---|---|
| `Logo`, `LogoMark` | Le nom « boulio », cinq tailles (`xs` à `hero`) |
| `AuthHeading` | Titre et phrase d'un écran de connexion ou d'accueil d'un membre |
| `FieldMessage` | Erreur ou aide sous un champ, place réservée |
| `HueChip` | Onglet coloré des rubriques de la page Résultats (Concours, Palmarès) |
| `Tile` | Pavé d'une grille ou d'un fil : une partie, un championnat du palmarès, un message du forum |
| `ListSeparator` | Intertitre d'une longue liste, prolongé par un filet (jour, « Épinglés ») |
| `OutcomeLine` | Qui a gagné (jamais de trophée devant : le gras et la première place suffisent), et le club sur sa propre ligne ; `md` au palmarès |
| `TeamNames` | Noms d'une équipe : tous sur une ligne, sinon un par ligne, jamais un nom seul à la ligne |
| `ScrollRow` | Rangée de boutons : une ligne qui défile sur téléphone, ouverte sur le choix en cours ; elle passe à la ligne au-delà |
| `RadioCard` | Un choix parmi deux ou trois, en grand (type de message de Contact) ; choisi : fond éclairci et petite coche jaune, jamais de cadre jaune |
| `Pager` | « Précédent, 2 / 5, Suivant » sous une liste |
| `GradientText` | Mots en dégradé dans un grand titre |
| `SearchField` | Champ de recherche : loupe et croix pour effacer |
| `Foldable` | Section repliable sous un titre de niveau 2, au contenu construit seulement une fois ouverte |
| `HeroSection` avec `isCompactOnPhone` | Page dont le contenu doit se voir dès le premier écran d'un téléphone |
| `TeamCard`, `TeamCardList` | Équipe d'un concours : joueurs, numéro, club, où elle en est |
| `CompetitionCard` | Un concours dans une liste ; `outcome` dit qui a gagné, ou jusqu'où un joueur est allé. Titre toujours en majuscules (`uppercase`), quelle que soit la source |
| `EmptyState` | Rien à montrer : le dire, expliquer pourquoi, proposer une suite |
| `ContentImage` | Toute photo, miniature ou bannière. `isFirstScreen` si elle se voit dès l'arrivée, `small` pour sa version téléphone (`smallImage` pour une photo d'un membre) ; toujours sa taille (`width`, `height`) ou un cadre à la bonne forme |
| `AdminTag` | Étiquette d'une ligne dense du back-office |

### Transparences

Un voile coloré s'écrit `couleur/pourcentage` : `/10` pour un fond d'étiquette, `/15` pour un bouton secondaire, `/8` à
`/12` pour un filet. Réservé aux fonds et aux bordures, jamais au texte.

---

## 2. Typographie

### Fonts

| Rôle | Font | Poids | Import |
|------|------|-------|--------|
| Titres, logo, nombres stats | **Comfortaa** | 400, 600, 700 | `@fontsource`, servie par le site |
| Corps, UI, labels, boutons | **Lato** | 400, 700 | `@fontsource`, servie par le site |

### Échelle

| Élément | Font | Taille | Poids | Tailwind |
|---------|------|--------|-------|----------|
| Logo "boulio" | Comfortaa | 22px (mobile) / 42px (desktop) | 700 | composant `Logo`, `size="sm"` / `size="lg"` |
| H1 (titre de page) | Comfortaa | 18px (mobile) / 22px (desktop) | 700 | `text-lg md:text-title font-bold font-comfortaa` |
| H2 (titre de section) | Comfortaa | 14px (mobile) / 18px (desktop) | 600 | `text-sm md:text-lg font-semibold font-comfortaa` |
| H3 (sous-titre) | Comfortaa | 14px | 600 | `text-sm font-semibold font-comfortaa` |
| Body | Lato | 14px | 400 | `text-sm font-lato` |
| Body small | Lato | 11px (mobile) / 12px (desktop) | 400 | `text-note md:text-xs font-lato` |
| Label / caption | Lato | 10px | 400/700 | `text-caption font-lato` |
| Badge text | Lato | 8-9px | 700 | `text-nano md:text-micro font-bold font-lato` |
| Stat numbers | Comfortaa | 22px (mobile) / 28px (desktop) | 700 | `text-title md:text-figure font-bold font-comfortaa` |

---

## 3. Logo

```
boulio
└─ "boul" en #F9F8FE
└─ "io" en #E8B036 (invariable, jamais d'autre couleur)
```

- Font : Comfortaa bold
- Pas de point, pas de majuscule
- Toujours en minuscules
- Taille : 22px (en-tête mobile) / 42px (en-tête ordinateur), composant `Logo`

---

## 4. Spacing & Radius

### Spacing

| Token | Valeur | Usage |
|-------|--------|-------|
| `gap-xs` | 4px | Espacement entre badge et texte |
| `gap-sm` | 8px | Espacement entre éléments d'une même ligne |
| `gap-md` | 12px | Padding interne cards mobile, gap entre cards |
| `gap-lg` | 16px | Padding interne cards desktop |
| `gap-xl` | 24px | Marge entre sections |
| `gap-2xl` | 32px | Marge entre blocs majeurs |
| `page-padding-mobile` | 12px | Padding horizontal pages mobile |
| `page-padding-desktop` | 28px | Padding horizontal contenu central desktop |

### Border radius

| Élément | Radius |
|---------|--------|
| Cards, modales | `12px` → `rounded-xl` |
| Cards petites, inputs | `8px` → `rounded-lg` |
| Boutons | `8px` → `rounded-lg` |
| Badges, pills, tags | pill → `rounded-full` |
| Images, thumbnails | `6px` → `rounded-md` |
| Avatars | `50%` → `rounded-full` |

---

## 5. Composants UI

### Boutons

```
Primaire    → bg-boulio-primary text-boulio-base font-bold rounded-lg px-6 py-2.5
Secondaire  → bg-transparent border border-boulio-primary/20 text-boulio-primary rounded-lg px-6 py-2.5
Danger      → bg-boulio-danger text-white font-bold rounded-lg px-6 py-2.5
Accent/CTA  → bg-boulio-accent text-boulio-base font-bold rounded-lg px-6 py-2.5
Ghost       → bg-transparent text-boulio-muted hover:text-boulio-text
Disabled    → opacity-50 cursor-not-allowed
```

Taille standard : `height: 40-44px` desktop, `36-40px` mobile.

### Inputs

```
Base        → bg-boulio-base border border-boulio-primary/12 rounded-lg px-4 py-2.5
             text-boulio-text
Focus       → border-boulio-primary/40 ring-1 ring-boulio-primary/20
Error       → border-boulio-danger/40
Disabled    → opacity-40
```

Hauteur standard : `40px`.

### Cards

```
Standard    → bg-boulio-card rounded-xl p-4 md:p-6
Imbriquée   → bg-boulio-base rounded-lg (à l'intérieur d'une card)
Urgente     → bg-boulio-card border-l-3 border-boulio-danger (signalements auto)
Active      → bg-boulio-primary/6 border border-boulio-primary/10 (chaîne LIVE, sélection)
```

### Badges / Tags

```
Rôle        → bg-{color}/10 text-{color} text-micro font-bold px-2.5 py-0.5 rounded-full
Live        → bg-boulio-danger text-white text-nano font-bold px-2 py-0.5 rounded-full
               + cercle blanc animé (pulse) à gauche
Catégorie   → bg-{color}/10 text-{color} text-caption px-3 py-0.5 rounded-full
Compteur    → bg-boulio-danger text-white min-w-4.5 h-4.5 text-caption font-bold
               rounded-full flex items-center justify-center
Épinglé     → bg-boulio-accent text-boulio-base "📌 Épinglé"
Hot         → bg-boulio-danger/10 text-boulio-danger-light "🔥 Hot"
Fermé       → bg-boulio-muted/10 text-boulio-muted "🔒 Fermé"
```

### Avatars

```
Small (24px)  → w-6 h-6 rounded-full bg-boulio-primary-muted
Medium (32px) → w-8 h-8 rounded-full bg-boulio-primary-muted
Large (72px)  → size-18 rounded-full bg-boulio-primary-muted border-2 border-boulio-primary
XL (84px)     → Profil page — size-21 rounded-full border-3 border-boulio-primary
```

Couleur par défaut (sans image) : `#468D9E` avec initiale en Comfortaa bold blanc.

### Notification bell

```
Icône 🔔 + badge compteur → position: absolute top-0 right-0
Badge = cercle rouge avec nombre blanc
```

### Divider

```
Horizontal  → border-t border-boulio-primary/8
Avec texte  → flex items-center gap-4 : <line> "ou" <line>
```

---

## 6. Layouts

### Desktop — 3 colonnes (pages principales)

```
┌──────────────────────────────────────────────────────┐
│ 1280px total                                         │
│                                                      │
│ ┌─────────┬──────────────────────────┬──────────┐   │
│ │ Sidebar │      Contenu central      │   Chat   │   │
│ │  Nav    │                            │   Live   │   │
│ │ 210px   │       810px                │  260px   │   │
│ │         │                            │          │   │
│ │ fixed   │       scrollable           │  fixed   │   │
│ └─────────┴──────────────────────────┴──────────┘   │
└──────────────────────────────────────────────────────┘
```

**Pages avec ce layout** : Accueil, Actualités, YouTube, Forum, Résultats, Notifications

### Desktop — 2 colonnes (profil)

```
┌─────────┬─────────────────────────────────────────┐
│ Sidebar │           Contenu (1070px)               │
│  Nav    │           Pas de chat                    │
│ 210px   │                                          │
└─────────┴─────────────────────────────────────────┘
```

**Page** : Profil membre

### Desktop — Sidebar Admin/Modération

```
┌──────────────┬────────────────────────────────────┐
│ Sidebar      │        Contenu (1060px)             │
│ Admin/Modé   │        Pas de chat                  │
│ 220px        │                                     │
└──────────────┴────────────────────────────────────┘
```

**Pages** : Back-office Admin, Espace modération

### Desktop — Centré sans navigation (auth)

```
┌──────────────────────────────────────────────────────┐
│                                                      │
│              Logo centré                             │
│              Card centrée (440px)                    │
│              Formulaire                              │
│                                                      │
└──────────────────────────────────────────────────────┘
```

**Pages** : Inscription, Connexion, Onboarding 2/3, Onboarding 3/3

### Mobile — Bottom navigation

```
┌──────────────────┐
│ Header (56px)    │
│ Logo + icons     │
├──────────────────┤
│                  │
│  Contenu         │
│  pleine largeur  │
│  padding 12px    │
│                  │
│                  │
├──────────────────┤
│ Bottom nav (60px)│
│ 5 onglets        │
└──────────────────┘
```

---

## 7. Sidebar navigation (desktop)

### Structure

```
┌─────────────────────┐
│ boulio (logo)        │ ← Comfortaa 32px
│                      │
│ ⌂  Accueil           │ ← item actif = bg-primary/12 + text blanc
│ 📰 Actualités        │
│ ▶  YouTube           │
│ ◎  Forum             │
│ ◉  Résultats         │
│ 🔔 Notifications (5) │ ← badge rouge si non-lues
│ 👤 Mon profil        │
│                      │
│ [  Poster  ]         │ ← bouton primary pleine largeur
│                      │
│ ● LIVE               │ ← badge LIVE si chaîne en direct
│ Pétanque Pro TV...   │
└─────────────────────┘
```

- Largeur : `210px`
- Background : `#1A3540`
- Items : padding `12px 16px`, icône + texte
- Item actif : `bg-boulio-primary/12` + texte `#F9F8FE` bold
- Item inactif : texte `#8AACB8`
- Hover : `bg-boulio-primary/6`
- Séparateur entre nav et bouton : `border-boulio-primary/8`

---

## 8. Chat sidebar (desktop)

Noms des membres en `text-boulio-primary`, comme les liens : une seule couleur, plus de teinte tirée au sort par membre. En blanc, ils tranchaient trop.

### Structure

```
┌─────────────────────┐
│ CHAT LIVE  ● 24     │ ← header avec compteur en ligne
├─────────────────────┤
│ Loulou       14:32  │
│ Qui joue ce w-e?    │
│                     │
│ Marco13      14:28  │
│ Belle partie !      │
│                     │
│ Patrick      14:25  │
│ Résultats du 63     │
│ sont là             │
│                     │
│ ...                 │
├─────────────────────┤
│ [Message...]   [→]  │ ← input + bouton envoi
└─────────────────────┘
```

- Largeur : `260px`
- Background : `#1A3540`
- Messages : pseudo (bold) + heure + contenu
- Input : `bg-boulio-base`, rounded-full
- Bouton envoi : cercle `bg-boulio-primary`
- Visiteur : input masqué, lecture seule
- Scroll : messages récents en bas

---

## 9. Bottom navigation (mobile)

### Pages principales

```
⌂ Accueil  |  📰 Actus  |  ▶ YouTube  |  ◎ Forum  |  ◉ Résultats
```

- Hauteur : `60px`
- Background : `#1A3540`
- Border top : `border-boulio-primary/8`
- Actif : icône + texte en `#57A9BD` (bold)
- Inactif : icône + texte en `#8AACB8`
- Texte : `9px` Lato sous l'icône

### Pages admin/modération

```
📊 Admin  |  🚩 Modération  |  ⌂ Retour site
```

### Pages auth (inscription, connexion, onboarding)

Pas de bottom nav.

---

## 10. Header mobile

```
┌─────────────────────────────────────┐
│ boulio    💬  🔔(5)  ☰              │
└─────────────────────────────────────┘
```

- Hauteur : `56px`
- Logo à gauche
- Icônes à droite : chat (💬 avec point vert si connecté), notifications (🔔 avec badge rouge), hamburger (☰)
- Border bottom : `border-boulio-primary/12`

---

## 11. Écrans

| Écran | Route |
|-------|-------|
| Accueil | `/` |
| YouTube | `/youtube` |
| Forum | `/forum` |
| Fil du forum | `/forum/:slug` |
| Résultats carte | `/resultats` |
| Résultats concours | `/resultats/departement/:code` |
| Notifications | `/notifications` |
| Profil | `/profil` |
| Profil public | `/membres/:pseudo` |
| Inscription | `/auth/register` |
| Connexion | `/auth/login` |
| Onboarding 2/3 | `/auth/onboarding` |
| Onboarding 3/3 | `/auth/onboarding/profile` |
| Admin | `/admin` |
| Modération | `/moderation` |

---

## 12. Breakpoints

| Breakpoint | Valeur | Layout |
|------------|--------|--------|
| Mobile | `< 768px` | Bottom nav, 1 colonne, header mobile |
| Tablet | `768px - 1023px` | Sidebar nav rétractable, pas de chat sidebar, contenu élargi |
| Desktop | `≥ 1024px` | Layout 3 colonnes complet |
| Large | `≥ 1280px` | Layout natif des maquettes |

**Breakpoint principal** : `md: 768px` (mobile → desktop switch).
Le layout 3 colonnes s'active à `lg: 1024px`.
Le chat sidebar apparaît à `lg: 1024px`, sur l'accueil seulement (`lib/chat-pages.ts`).

---

## 13. Interactions et animations

| Interaction | Animation |
|-------------|-----------|
| Hover sur card | `transition-colors duration-150` → bg légèrement plus clair |
| Hover sur bouton | `transition-colors duration-150` |
| Like/Unlike | Toggle couleur rouge, scale légère `scale-110` pendant 150ms |
| Point « en direct » (`LiveDot`) | `animate-breathe`, arrêté si `prefers-reduced-motion` |
| Notification arrivée | Slide-in depuis la droite |
| Chat message | Append en bas avec fade-in |
| Toggle feed (chrono/tendances) | Pas d'animation, switch instantané |
| Sidebar nav item | `transition-colors duration-100` |
| FAB mobile | `shadow-lg`, scale sur press |
| Modal/overlay | Fade-in backdrop + slide-up contenu |
| Carte de France (filtre du fil) | Survol : le département monte, en bleu. Choix : il reste en relief, doré, avec une onde. Mobile : premier appui = zoom sur la région. « National » : toute la carte en doré éteint, outre-mer compris. Bulle après un court délai (`Tooltip`, `delay="short"`). La même carte sert à ranger une publication (`FranceMap`, `dept-map.css`) |
| Panneau du filtre du fil | Overlay sur toute la colonne : le fil ne bouge pas derrière. En-tête de hauteur constante, carte centrée dans la place libre, pour que rien ne saute sous la souris au moment d'un choix (`DepartmentFilter`) |
| Bandeau du fil filtré | À même la page, entre deux filets, sans carte ni pastille : la pièce du département en relief doré, son nom, le nombre de publications et le retour au fil national (`FeedScopeBanner`, `DepartmentOutline`) |

---

## 14. Icônes

L'application utilise des **emojis Unicode** comme icônes dans les maquettes. En implémentation, remplacer par des icônes **Lucide React** (inclus avec shadcn/ui) pour plus de cohérence :

| Emoji maquette | Lucide équivalent | Usage |
|----------------|-------------------|-------|
| ⌂ | `Home` | Accueil |
| 📰 | `Newspaper` | Actualités |
| ▶ | `Play` | YouTube |
| ◎ | `MessageCircle` | Forum |
| ◉ | `MapPin` / `Map` | Résultats |
| 🔔 | `Bell` | Notifications |
| 👤 | `User` | Profil |
| ♥ | `Heart` | Like |
| 💬 | `MessageSquare` | Commentaire |
| ↻ | `Repeat` | Repost |
| 🔍 | `Search` | Recherche |
| ⚙ | `Settings` | Admin |
| 🚩 | `Flag` | Signalement/Modération |
| ✏ | `Pencil` | Modifier |
| 🗑 | `Trash2` | Supprimer |
| ⛔ | `Ban` | Bannir |
| ✓ | `Check` | Valider |
| 📌 | `Pin` | Épinglé |
| 🔒 | `Lock` | Fermé |
| 📷 | `Camera` | Upload photo |
| 📍 | `MapPin` | Ville |
| 🏅 | `Award` | Licence FFPJP |
| 📢 | `Megaphone` | Broadcast |
| 🤖 | `Bot` | Auto-modéré |
| ☰ | `Menu` | Hamburger mobile |

---

## 15. Patterns récurrents

### Post card

```tsx
<Card>
  <div className="flex items-start gap-3">
    <Avatar />
    <div>
      <span className="font-bold">{pseudo}</span>
      <span className="text-boulio-muted text-xs">il y a {time}</span>
    </div>
  </div>
  <p className="mt-3">{content}</p>
  {media && <MediaGrid images={images} />}
  <div className="flex items-center gap-6 mt-3">
    <LikeButton count={likesCount} />
    <CommentButton count={commentsCount} />
    <RepostButton count={repostsCount} />
  </div>
  <CommentInput placeholder="Ecrivez un commentaire" />
</Card>
```

### Forum

- Même présentation que les concours : filtres en `Button` (`accent` pour le choix), listes coupées par `ListSeparator`.
- `ForumThreadRow` : un fil dans une liste, avatar, catégorie et auteur, titre jamais coupé, puis messages et dernière activité ; toute la ligne ouvre le fil. Les fils épinglés sont en tête, sous leur intertitre.
- `ForumThreadPage` : le fil est une page, son titre en `h1`, sans bandeau ni catégories.
- Dates par `formatPostDate` : « il y a 3 h », « hier », puis « 7 avril » ; jamais « il y a 261 j ».

### Palmarès

Même barre de filtres et mêmes pavés que les concours. `PalmaresEntryCard` : année et ville en retrait (gris, à gauche quand le pavé est large), champions en gras au-dessus des finalistes en gris, ou à leur gauche quand le pavé est large. Un championnat par ligne, jamais deux de front. Département écrit par `palmaresZone` (« Var (83) »), quelle que soit la saisie en base.

### Signalement card (modération)

```tsx
<Card className={isAuto ? "border-l-3 border-boulio-danger" : ""}>
  <div className="flex gap-2">
    <Badge variant="type">{type}</Badge>
    {isAuto && <Badge variant="auto">🤖 Auto</Badge>}
    {toxicityScore && <Badge variant="toxicity">Toxicité: {score}</Badge>}
  </div>
  <UserInfo pseudo={pseudo} reportCount={count} />
  <ContentPreview content={content} isCensored={isAuto} />
  <ReportReason reason={reason} reporter={reporter} />
  <ActionButtons onValidate onDelete onBan />
</Card>
```

### Page layout wrapper

```tsx
// Pages principales (3 colonnes)
<div className="flex min-h-screen bg-boulio-base">
  <SidebarNav className="hidden lg:flex w-52.5 flex-shrink-0" />
  <main className="flex-1 overflow-y-auto p-3 md:p-7">
    {children}
  </main>
  <ChatSidebar className="hidden lg:flex w-65 flex-shrink-0" />
  <BottomNav className="lg:hidden" />
</div>

// Pages auth (centrées)
<div className="min-h-screen bg-boulio-base flex flex-col items-center justify-center p-4">
  <Logo />
  <Card className="w-full max-w-110">
    {children}
  </Card>
</div>

// Pages admin (sidebar dédiée)
<div className="flex min-h-screen bg-boulio-base">
  <AdminSidebar className="hidden lg:flex w-55" />
  <main className="flex-1 overflow-y-auto p-3 md:p-7">
    {children}
  </main>
  <AdminBottomNav className="lg:hidden" />
</div>
```

---

## 16. États et feedback

| État | Traitement visuel |
|------|-------------------|
| Loading | Skeleton avec `bg-boulio-surface animate-pulse` |
| Empty state | Icône muted centrée + texte d'invitation |
| Erreur | Bandeau `bg-boulio-danger/6 border border-boulio-danger/12` + icône ⚠ |
| Succès | Bandeau `bg-boulio-success/6 border border-boulio-success/12` + icône ✓ |
| Élément banni/masqué | `opacity-50` + badge "Banni" ou "Masqué" |
| Contenu censuré | Texte remplacé par "⚠ Contenu masqué automatiquement — ███..." |
| Post modifié | Petit indicateur "✏" à côté du timestamp |

---

## 17. Responsive — Adaptations clés

| Élément | Desktop | Mobile |
|---------|---------|--------|
| Navigation | Sidebar gauche fixe | Bottom bar 5 onglets |
| Chat | Sidebar droite fixe | Accessible via icône 💬 header → overlay/page |
| Poster | Bouton dans sidebar | FAB (floating action button) cercle primary |
| Feature cards (accueil) | Grille 4 colonnes | Scroll horizontal |
| Résultats | Carte France grande + table | Carte France compacte + cards résultats |
| Admin | Sidebar admin + sections | Tabs scrollables horizontaux |
| Modération | File de signalements large | Cards empilées pleine largeur |
| Profil | Banner + avatar côté + stats en ligne | Banner + avatar centré + stats grille 4 |
| Auth forms | Card centrée 440px | Card pleine largeur padding 16px |

---

## 18. Checklist avant de coder un écran

1. ☐ Lire ce design system
2. ☐ Ouvrir la maquette de l'écran, téléphone et ordinateur
3. ☐ Identifier le layout (3 colonnes / 2 colonnes / centré / admin)
4. ☐ Utiliser les tokens Tailwind custom (`bg-boulio-*`, `text-boulio-*`)
5. ☐ Responsive : commencer par mobile, puis desktop (`md:` / `lg:`)
6. ☐ Icônes Lucide React (pas d'emojis en prod)
7. ☐ TanStack Query pour tout fetch API
8. ☐ Zod + React Hook Form pour les formulaires
9. ☐ Vérifier les autorisations (quel rôle voit quoi)
