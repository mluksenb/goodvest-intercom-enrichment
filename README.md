# goodvest-intercom-enrichment

Brique réutilisable d'enrichissement des conversations Intercom : à partir d'une
conversation brute (réponse de l'API Intercom), elle produit un enregistrement
**normalisé, résumé et classé** selon la taxonomie support Goodvest (8 catégories,
33 sous-catégories).

Pensée pour deux usages :

- **Live** : enrichir chaque conversation au fil de la synchronisation (faible latence).
- **Backfill** : enrichir un lot via l'API Batch de Gemini (50% moins chère).

Les règles (spam, prospection, incident de sécurité, recrutement) court-circuitent
Gemini quand elles s'appliquent, pour maîtriser le coût.

## Pipeline d'enrichissement

```
conversation Intercom brute
  -> normalisation         (transcript texte brut, anonymisation, mapping medium/résolution)
  -> règles                (spam / sécurité / recrutement : pas d'appel LLM si match)
  -> résumé une phrase      (Gemini, sauté pour le non-support)
  -> classification         (Gemini selon la taxonomie, si aucune règle ne tranche)
  -> dérivation catégorie   (catégorie parente à partir de la sous-catégorie)
= enregistrement enrichi (StoredConversation)
```

## Installation

```bash
npm install
cp .env.example .env   # renseigner GEMINI_API_KEY
```

Node >= 20 requis (utilise `fetch` natif). Aucune dépendance runtime.

## Configuration

| Variable | Requise pour | Source |
|---|---|---|
| `GEMINI_API_KEY` | résumé et classification | Google AI Studio |
| `INTERCOM_ACCESS_TOKEN` | client Intercom (fetch / search) uniquement | Intercom Developer Hub > Authentication |

`enrichConversation()` en live ne nécessite que `GEMINI_API_KEY` : la conversation
brute est fournie par l'appelant (la synchronisation Goodoffice).

## API

```ts
import { enrichConversation, enrichConversations } from 'goodvest-intercom-enrichment'

// Live : une conversation
const enriched = await enrichConversation(rawIntercomConversation, {
  apiKey: process.env.GEMINI_API_KEY!,
})

// Backfill : un lot (API Batch Gemini)
const all = await enrichConversations(rawConversations, {
  apiKey: process.env.GEMINI_API_KEY!,
})
```

`enriched` est un `StoredConversation` :

```ts
{
  id, medium, initiatedBy, state, createdAt, firstReplyAt, lastMessageAt,
  resolution, transcript, subject?, aiTitle?, language?,
  issueSummary?,            // résumé une phrase (sauté pour le non-support)
  topic?, topicCategory?,   // sous-catégorie + catégorie parente
  secondaryTopics?, secondaryTopicCategories?,
  topicConfidence?,         // 'high' | 'medium' | 'low'
  isSupportTicket?,         // false pour spam / prospection
}
```

### Autres exports

- Étapes unitaires : `normalizeConversation`, `summarizeConversation`,
  `classifyConversationTopics`, `classifyByRules`, `applyClassification`,
  `applyTopicCategories`, `shouldSkipSummarization`.
- Taxonomie : `TOPIC_LABELS`, `TOPIC_CATEGORIES`, `TOPIC_TO_CATEGORY`,
  `topicCategoryFor`, `isValidTopicLabel` (voir aussi `taxonomy/taxonomy.md`).
- Client Intercom (backfill) : `fetchConversation`, `searchRecentConversationIds`,
  `searchOlderConversationIds`.
- Types : `RawIntercomConversation`, `StoredConversation`, `TopicClassification`, etc.

## Démo

```bash
GEMINI_API_KEY=... npm run enrich:one examples/sample-raw.json
```

## Structure

```
src/            modules d'enrichissement + client Intercom (+ tests co-localisés)
  enrich.ts     API enrichConversation / enrichConversations
  index.ts      point d'entrée public
taxonomy/       taxonomy.md (définitions) + taxonomy-prompt.md (chargé au runtime)
examples/       démo CLI + conversation brute d'exemple
```

## Hors périmètre (volontairement absent)

- **Aucune donnée client** : les transcripts et conversations réels ne sont jamais
  versionnés ici. Le jeu de ~3 500 conversations déjà traitées est fourni séparément
  pour le backfill.
- Pas de stockage / manifeste, pas de dashboard chiffré, pas de scripts d'export
  de masse : ces parties restent dans le prototype interne.

## Tests

```bash
npm test        # vitest (hors-ligne, aucune clé requise)
npm run lint
npm run typecheck
```

Les tests utilisent des fixtures synthétiques ; aucun appel réseau ni clé API.

## Licence

MIT.
