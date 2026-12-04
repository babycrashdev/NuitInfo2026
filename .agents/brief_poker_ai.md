# Brief Agent — Implémentation de l'Adversaire IA Adaptatif au Poker 3D

## 1. Objectif
Remplacer le comportement passif actuel du croupier sur la table de **Poker Texas Hold'em 3D** (`/casino`) par une **vraie IA de Poker adaptative** qui :
1. Évalue la force de sa main en temps réel via une **simulation Monte-Carlo** légère.
2. **Profile le style de jeu du joueur** au fil des mains (`Prudent`, `Équilibré`, `Agressif`, `Bluffeur`).
3. Prend de vraies décisions tactiques : **`Parole` (`check`)**, **`Suivre` (`call`)**, **`Relancer` (`raise`)**, **`Bluffer`** ou **`Se coucher` (`fold`)**.
4. Réagit avec des **répliques courtes et piquantes** (ton casino nocturne / *Keep Gambling*) et révèle au *showdown* si elle a bluffé + son estimation de probabilité.

---

## 2. Fichiers existants à connaître
- [app/pages/defis/casino.vue](file:///c:/Users/luksi/Documents/GitHub/NuitInfo2026/app/pages/defis/casino.vue) : page principale du Casino 3D FPS. Contient la logique actuelle du Poker (`pkStart`, `pkAdvance`, `pkFold`, `pkReset`, `syncPokerCards3D`, `slidePokerChip3D`) et le dock UI `v-if="focusMode === 'poker'"`.
- [app/utils/casinoCards.ts](file:///c:/Users/luksi/Documents/GitHub/NuitInfo2026/app/utils/casinoCards.ts) : contient déjà `PlayingCard`, `createShuffledDeck`, `evaluateBestPokerHand(cards)` et `comparePokerEvaluations(a, b)`. **Réutiliser ces fonctions directement** sans réécrire l'évaluateur de mains.
- [app/utils/casino3d/worldBuilder.ts](file:///c:/Users/luksi/Documents/GitHub/NuitInfo2026/app/utils/casino3d/worldBuilder.ts) : contient `pokerCardsGroup`, `pokerPotGroup`, `pokerPlayerChipsGroup`, `pokerSlidingChipsGroup`.
- [app/utils/casino3d/sounds.ts](file:///c:/Users/luksi/Documents/GitHub/NuitInfo2026/app/utils/casino3d/sounds.ts) : `playChipSound()`, `playCardSound()`, `playWinFanfare()`.

---

## 3. Architecture à créer

### A. Nouveau module pur : `app/utils/casino3d/pokerAI.ts`
Module TypeScript 100 % pur (aucune dépendance DOM/window, SSR-safe pour Nuxt 4 / Cloudflare Workers).

#### 1) Types à exporter
```ts
export type PokerStyleLabel = 'Inconnu' | 'Prudent' | 'Équilibré' | 'Agressif' | 'Bluffeur'

export interface PlayerPokerProfile {
  handsPlayed: number
  playerRaises: number
  playerChecks: number
  playerFolds: number
  showdownBluffsCaught: number
}

export interface PokerAIDecision {
  action: 'check' | 'call' | 'raise' | 'fold'
  raiseAmount: number
  equity: number // 0..1 (probabilité de victoire estimée par Monte-Carlo)
  isBluff: boolean
  styleRead: PokerStyleLabel
  taunt: string // Réplique courte du Croupier IA en français
  debugSummary: string // Ex: "Équité 68 % · Pot odds 25 % · Relance de valeur"
}
```

#### 2) Simulation Monte-Carlo (`estimatePokerEquity`)
- Signature : `estimatePokerEquity(aiHole: PlayingCard[], board: PlayingCard[], iterations = 260): number`
- Construit le paquet restant en excluant `aiHole` et `board`.
- Sur `iterations` tirages rapides (Fisher-Yates partiel pour tirer seulement les cartes manquantes : `2` cartes adverses + `5 - board.length` cartes du board) :
  - Compare `evaluateBestPokerHand([...aiHole, ...simBoard])` vs `evaluateBestPokerHand([...oppHole, ...simBoard])` via `comparePokerEvaluations`.
  - Compte `wins + 0.5 * ties`, retourne le ratio entre `0` et `1`.
- **Performance** : doit s'exécuter en `< 15 ms` pour ne jamais bloquer le rendu 3D (60 FPS).

#### 3) Profilage dynamique du joueur (`classifyPlayerStyle`)
- À partir de `PlayerPokerProfile` :
  - `< 2` mains jouées → `'Inconnu'`
  - Si `showdownBluffsCaught >= 2` ou ratio de relances très élevé avec faibles mains → `'Bluffeur'`
  - Si `playerRaises / max(1, playerRaises + playerChecks) >= 0.55` → `'Agressif'`
  - Si `playerFolds / max(1, handsPlayed) >= 0.4` ou très peu de relances → `'Prudent'`
  - Sinon → `'Équilibré'`

#### 4) Moteur de décision adaptatif (`decidePokerAIAction`)
Entrées :
- `aiHole: PlayingCard[]`
- `board: PlayingCard[]`
- `pot: number`
- `toCall: number` (montant que l'IA doit payer pour suivre la mise du joueur, `0` si le joueur a fait Parole)
- `blind: number`
- `street: 'preflop' | 'flop' | 'turn' | 'river'`
- `profile: PlayerPokerProfile`

Logique de décision :
- Calcule `equity = estimatePokerEquity(aiHole, board)`.
- Calcule `potOdds = toCall > 0 ? toCall / (pot + toCall) : 0`.
- Calcule un **seuil d'adaptation** selon `styleRead` :
  - Contre un joueur **`Prudent`** : augmente la fréquence de **bluff** (~22 % quand `equity < 0.35` et `toCall === 0` ou faible) pour le faire coucher.
  - Contre un joueur **`Agressif` / `Bluffeur`** : réduit le bluff de l'IA, mais baisse le seuil de `call` (hero-call plus souvent ses grosses mises).
- Décisions :
  - **Main forte (`equity >= 0.68`)** : `raise` (`blind` ou `blind * 2` selon la street) pour extraire de la valeur (ou `call` occasionnel en *slow-play*).
  - **Main moyenne (`equity >= potOdds + 0.06` ou `toCall === 0 && equity >= 0.44`)** : `call` (ou `check` si `toCall === 0`).
  - **Bluff opportuniste** : si conditions de bluff réunies (`Math.random() < bluffChance`), `raise` de `blind` avec `isBluff: true`.
  - **Main faible face à une mise (`toCall > 0 && equity < potOdds`)** : **`fold`** ! L'IA abandonne le pot au joueur.
- Génère une `taunt` variée et drôle adaptée à l'action et au `styleRead` (ex. *"Tu relances encore ? Je te vois venir..."*, *"Trop cher pour moi, je passe."*, *"Voyons si tu bluffes vraiment..."*).

---

## 4. Intégration dans `app/pages/defis/casino.vue`

### A. Nouveaux états réactifs Poker IA
- `pkProfile = ref<PlayerPokerProfile>({ handsPlayed: 0, playerRaises: 0, playerChecks: 0, playerFolds: 0, showdownBluffsCaught: 0 })`
- `pkAiThinking = ref(false)`
- `pkAiPendingRaise = ref(0)` (si `> 0`, l'IA vient de relancer et attend la réponse du joueur : `Suivre (+X C)` ou `Se coucher`)
- `pkAiTaunt = ref('')`
- `pkAiLastDecision = ref<PokerAIDecision | null>(null)`
- `pkAiRevealSummary = ref<string | null>(null)` (affiché au showdown : ex. *"🤖 IA : Bluff tenté (équité 29 %)"* ou *"🤖 IA : Relance de valeur (équité 74 %)"*)

### B. Flux de jeu mis à jour
1. Quand le joueur clique **`Parole`** ou **`Avancer +X C`** :
   - Met à jour `pkProfile` (`playerChecks++` ou `playerRaises++`).
   - Passe `pkAiThinking = true` pendant `480 ms` (effet naturel de réflexion).
   - Appelle `decidePokerAIAction(...)`.
   - Selon la réponse de l'IA :
     - **`fold`** : le croupier se couche, le joueur gagne immédiatement `pkPot` + `recordGameResult(true, ...)` + `triggerWinWow(pkPot, 'L\'IA SE COUCHE !')` !
     - **`raise`** : l'IA ajoute ses jetons au pot (animer un jeton qui glisse depuis le côté croupier vers le pot + `playChipSound()`), met `pkAiPendingRaise = decision.raiseAmount`, et bloque le passage à la street suivante tant que le joueur n'a pas cliqué **`Suivre (+X C)`** ou **`Se coucher`** !
     - **`check` / `call`** : si `call`, l'IA égale la mise dans le pot ; puis on passe à la street suivante (`flop` → `turn` → `river` → `showdown`).
2. Au **`showdown`** :
   - Met à jour `pkProfile.handsPlayed++`.
   - Si le joueur avait beaucoup relancé avec une main faible (`<= Paire`), incrémente `pkProfile.showdownBluffsCaught++`.
   - Affiche `pkAiRevealSummary` pour montrer la transparence IA (équité calculée + bluff ou non) — très apprécié par un jury !

### C. UI dans le dock Poker (`v-if="focusMode === 'poker'"`)
- Ajouter au-dessus de `.dock-scores` une petite barre **Croupier IA** compacte :
  - Badge : `🤖 IA · Profil détecté : {{ pkStyleLabel }}`
  - Bulle de réplique : `« {{ pkAiTaunt }} »` (ou `« L'IA réfléchit… »` pendant `pkAiThinking`).
  - Au showdown : petit tag doré `pkAiRevealSummary` (ex: `🎭 BLUFF IA · Équité 28 %`).
- Quand `pkAiPendingRaise > 0`, remplacer les boutons d'action par :
  - `Suivre la relance (+{{ pkAiPendingRaise }} C)` (bouton `primary`)
  - `Se coucher`

---

## 5. Contraintes & Vérification obligatoire
- **Zéro erreur SSR** : aucun accès à `window`/`document` au niveau module dans `pokerAI.ts`.
- **Aucune dépendance externe** requise (fonctionne 100 % hors-ligne sur Cloudflare Workers).
- **Préserver** l'esthétique *Keep Gambling*, les sons (`sounds.ts`), les défis (`pk_win`), le glissement 3D des jetons et les autres jeux.
- Après implémentation, exécuter obligatoirement :
  1. `npm run typecheck` (doit sortir avec code `0`)
  2. `npm run build` (doit sortir avec code `0`)
