# Boulio — Design System

> Ce fichier est la référence unique pour implémenter l'UI en React + Tailwind CSS.
> Les maquettes SVG dans `docs/mockups/` sont la source de vérité visuelle.

---

## 1. Couleurs

### Palette principale

| Token | Hex | Tailwind Custom | Usage |
|-------|-----|-----------------|-------|
| `bg-base` | `#13272C` | `bg-boulio-base` | Fond principal, inputs, éléments enfoncés |
| `bg-card` | `#1A3540` | `bg-boulio-card` | Cards, sidebars, bottom nav, modales |
| `bg-surface` | `#162D35` | `bg-boulio-surface` | Thumbnails, zones imbriquées dans les cards |
| `bg-hover` | `#1E3D4A` | `bg-boulio-hover` | Hover sur les cards, zones secondaires |
| `primary` | `#57A9BD` | `text-boulio-primary` | Boutons, liens, icônes actives, accents UI |
| `primary-muted` | `#468D9E` | `text-boulio-primary-muted` | Hover sur primary, accents secondaires |
| `accent` | `#E8B036` | `text-boulio-accent` | Logo "io", CTA forts, badges dorés, broadcast |
| `text` | `#F9F8FE` | `text-boulio-text` | Texte principal (quasi-blanc) |
| `text-muted` | `#8AACB8` | `text-boulio-muted` | Texte secondaire, placeholders, timestamps |
| `danger` | `#E74C3C` | `text-boulio-danger` | Erreurs, bannissement, LIVE badge, suppressions |
| `success` | `#27AE60` | `text-boulio-success` | Statut en ligne, validation, email vérifié |

### Couleurs contextuelles

| Usage | Couleur |
|-------|---------|
| Live badge | `#E74C3C` fond plein, texte blanc |
| Rôle Membre | `#57A9BD` opacity 0.1 bg + texte |
| Rôle Contributeur | `#E8B036` opacity 0.1 bg + texte |
| Rôle Modérateur | `#9B59B6` opacity 0.1 bg + texte |
| Rôle Admin | `#E8B036` opacity 0.1 bg + texte |
| Rôle Banni | `#E74C3C` opacity 0.1 bg + texte |
| Catégorie Technique | `#57A9BD` |
| Catégorie Matériel | `#E8B036` |
| Catégorie Mercato | `#468D9E` |
| Catégorie Compétitions | `#27AE60` |
| Catégorie Général | `#8AACB8` |
| Google OAuth | `#EA4335` |
| Or (podium) | `#E8B036` |
| Argent (podium) | `#C0C0C0` |
| Bronze (podium) | `#CD7F32` |

### Configuration Tailwind

```js
// tailwind.config.js
export default {
  theme: {
    extend: {
      colors: {
        boulio: {
          base: '#13272C',
          card: '#1A3540',
          surface: '#162D35',
          hover: '#1E3D4A',
          primary: '#57A9BD',
          'primary-muted': '#468D9E',
          accent: '#E8B036',
          text: '#F9F8FE',
          muted: '#8AACB8',
          danger: '#E74C3C',
          success: '#27AE60',
        }
      }
    }
  }
}
```

### Opacités récurrentes

| Pattern | Usage |
|---------|-------|
| `bg-opacity-4` (0.04) | Fond léger pour les zones survolées, états actifs subtils |
| `bg-opacity-6` (0.06) | Fond léger pour les catégories, rôles |
| `bg-opacity-8` (0.08) | Borders de séparation, tags |
| `bg-opacity-10` (0.10) | Badges, filtres actifs |
| `bg-opacity-12` (0.12) | Item actif dans la sidebar, focus states |
| `bg-opacity-15` (0.15) | Bouton secondaire, toggle actif |
| `border-opacity-8` | Séparateurs subtils |
| `border-opacity-12` | Borders par défaut des inputs |
| `border-opacity-15` | Borders renforcés (boutons secondaires) |

---

## 2. Typographie

### Fonts

| Rôle | Font | Poids | Import |
|------|------|-------|--------|
| Titres, logo, nombres stats | **Comfortaa** | 400, 600, 700 | Google Fonts |
| Corps, UI, labels, boutons | **Lato** | 400, 700 | Google Fonts |

### Échelle

| Élément | Font | Taille | Poids | Tailwind |
|---------|------|--------|-------|----------|
| Logo "boulio" | Comfortaa | 28px (mobile) / 32px (desktop) | 700 | `text-[28px] md:text-[32px] font-bold font-comfortaa` |
| H1 (titre de page) | Comfortaa | 18px (mobile) / 22px (desktop) | 700 | `text-lg md:text-[22px] font-bold font-comfortaa` |
| H2 (titre de section) | Comfortaa | 15px (mobile) / 18px (desktop) | 600 | `text-[15px] md:text-lg font-semibold font-comfortaa` |
| H3 (sous-titre) | Comfortaa | 14px | 600 | `text-sm font-semibold font-comfortaa` |
| Body | Lato | 13px (mobile) / 14px (desktop) | 400 | `text-[13px] md:text-sm font-lato` |
| Body small | Lato | 11px (mobile) / 12px (desktop) | 400 | `text-[11px] md:text-xs font-lato` |
| Label / caption | Lato | 10px | 400/700 | `text-[10px] font-lato` |
| Badge text | Lato | 8-9px | 700 | `text-[8px] md:text-[9px] font-bold font-lato` |
| Stat numbers | Comfortaa | 22px (mobile) / 28px (desktop) | 700 | `text-[22px] md:text-[28px] font-bold font-comfortaa` |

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
- Taille : 28px (mobile header) / 32px (desktop sidebar)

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
             text-boulio-text placeholder:text-boulio-muted/40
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
Rôle        → bg-{color}/10 text-{color} text-[9px] font-bold px-2.5 py-0.5 rounded-full
Live        → bg-boulio-danger text-white text-[8px] font-bold px-2 py-0.5 rounded-full
               + cercle blanc animé (pulse) à gauche
Catégorie   → bg-{color}/10 text-{color} text-[10px] px-3 py-0.5 rounded-full
Compteur    → bg-boulio-danger text-white min-w-[18px] h-[18px] text-[10px] font-bold
               rounded-full flex items-center justify-center
Épinglé     → bg-boulio-accent text-boulio-base "📌 Épinglé"
Hot         → bg-boulio-danger/10 text-boulio-danger "🔥 Hot"
Fermé       → bg-boulio-muted/10 text-boulio-muted "🔒 Fermé"
```

### Avatars

```
Small (24px)  → w-6 h-6 rounded-full bg-boulio-primary-muted
Medium (32px) → w-8 h-8 rounded-full bg-boulio-primary-muted
Large (72px)  → w-[72px] h-[72px] rounded-full bg-boulio-primary-muted border-2 border-boulio-primary
XL (84px)     → Profil page — w-[84px] h-[84px] rounded-full border-3 border-boulio-primary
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

## 11. Écrans et correspondance maquettes

| Écran | Route | Desktop SVG | Mobile SVG |
|-------|-------|-------------|------------|
| Accueil | `/` | `boulio-accueil.svg` | `boulio-m-accueil.svg` |
| Actualités (blog) | `/articles` | `boulio-articles.svg` | `boulio-m-articles.svg` |
| YouTube | `/youtube` | `boulio-youtube.svg` | `boulio-m-youtube.svg` |
| Forum | `/forum` | `boulio-forum.svg` | `boulio-m-forum.svg` |
| Forum catégorie | `/forum/:categoryId` | (même SVG, vue threads) | (même SVG) |
| Résultats carte | `/resultats` | `boulio-resultats.svg` | `boulio-m-resultats.svg` |
| Résultats concours | `/resultats/:dept` | `boulio-resultats-concours.svg` | (même SVG, section basse) |
| Notifications | `/notifications` | `boulio-notifications.svg` | `boulio-m-notifications.svg` |
| Profil | `/profil` | `boulio-profil.svg` | `boulio-m-profil.svg` |
| Profil public | `/users/:id` | (même structure) | (même structure) |
| Inscription | `/auth/register` | `boulio-inscription.svg` | `boulio-m-inscription.svg` |
| Connexion | `/auth/login` | `boulio-connexion.svg` | `boulio-m-connexion.svg` |
| Onboarding 2/3 | `/auth/onboarding` | `boulio-onboarding.svg` | `boulio-m-onboarding.svg` |
| Onboarding 3/3 | `/auth/onboarding/profile` | `boulio-onboarding-3.svg` | `boulio-m-onboarding-3.svg` |
| Admin | `/admin` | `boulio-admin.svg` | `boulio-m-admin.svg` |
| Modération | `/moderation` | `boulio-moderation.svg` | `boulio-m-moderation.svg` |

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
Le chat sidebar apparaît à `lg: 1024px`.

---

## 13. Interactions et animations

| Interaction | Animation |
|-------------|-----------|
| Hover sur card | `transition-colors duration-150` → bg légèrement plus clair |
| Hover sur bouton | `transition-colors duration-150` |
| Like/Unlike | Toggle couleur rouge, scale légère `scale-110` pendant 150ms |
| Badge LIVE | Cercle blanc avec `animate-pulse` |
| Notification arrivée | Slide-in depuis la droite |
| Chat message | Append en bas avec fade-in |
| Toggle feed (chrono/tendances) | Pas d'animation, switch instantané |
| Sidebar nav item | `transition-colors duration-100` |
| FAB mobile | `shadow-lg`, scale sur press |
| Modal/overlay | Fade-in backdrop + slide-up contenu |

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

### Thread card (forum)

```tsx
<Card className={isPinned ? "border-l-3 border-boulio-accent" : ""}>
  {isPinned && <Badge variant="pinned">📌 Épinglé</Badge>}
  {isHot && <Badge variant="hot">🔥 Hot</Badge>}
  {isLocked && <Badge variant="locked">🔒 Fermé</Badge>}
  <h3 className="font-bold">{title}</h3>
  <span className="text-boulio-muted text-xs">
    {author} · {postsCount} réponses · {lastActivity}
  </span>
</Card>
```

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
  <SidebarNav className="hidden lg:flex w-[210px] flex-shrink-0" />
  <main className="flex-1 overflow-y-auto p-3 md:p-7">
    {children}
  </main>
  <ChatSidebar className="hidden lg:flex w-[260px] flex-shrink-0" />
  <BottomNav className="lg:hidden" />
</div>

// Pages auth (centrées)
<div className="min-h-screen bg-boulio-base flex flex-col items-center justify-center p-4">
  <Logo />
  <Card className="w-full max-w-[440px]">
    {children}
  </Card>
</div>

// Pages admin (sidebar dédiée)
<div className="flex min-h-screen bg-boulio-base">
  <AdminSidebar className="hidden lg:flex w-[220px]" />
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
| Articles | Card épinglée + grille | Card épinglée + liste avec thumbnails |
| Résultats | Carte France grande + table | Carte France compacte + cards résultats |
| Admin | Sidebar admin + sections | Tabs scrollables horizontaux |
| Modération | File de signalements large | Cards empilées pleine largeur |
| Profil | Banner + avatar côté + stats en ligne | Banner + avatar centré + stats grille 4 |
| Auth forms | Card centrée 440px | Card pleine largeur padding 16px |

---

## 18. Checklist avant de coder un écran

1. ☐ Lire ce design system
2. ☐ Ouvrir le SVG desktop correspondant (`docs/mockups/desktop/`)
3. ☐ Ouvrir le SVG mobile correspondant (`docs/mockups/mobile/`)
4. ☐ Identifier le layout (3 colonnes / 2 colonnes / centré / admin)
5. ☐ Utiliser les tokens Tailwind custom (`bg-boulio-*`, `text-boulio-*`)
6. ☐ Responsive : commencer par mobile, puis desktop (`md:` / `lg:`)
7. ☐ Icônes Lucide React (pas d'emojis en prod)
8. ☐ TanStack Query pour tout fetch API
9. ☐ Zod + React Hook Form pour les formulaires
10. ☐ Vérifier les autorisations (quel rôle voit quoi)
