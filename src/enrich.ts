/**
 * API d'enrichissement : une conversation Intercom brute en entrée, un
 * enregistrement enrichi en sortie (normalisation, règles, résumé une phrase,
 * classification selon la taxonomie, dérivation de la catégorie parente).
 *
 * Deux chemins :
 * - `enrichConversation` : en ligne, faible latence, pour le traitement « live ».
 * - `enrichConversations` : par lot via l'API Batch de Gemini (50% moins chère),
 *   recommandé pour le backfill de masse.
 *
 * Dans les deux cas, les règles (spam, sécurité, recrutement) court-circuitent
 * Gemini pour maîtriser le coût.
 */
import { normalizeConversation } from './normalize.ts'
import { classifyByRules, shouldSkipSummarization } from './topic-rules.ts'
import { summarizeConversation } from './summarize.ts'
import { applyClassification, classifyConversationTopics } from './topic-classify.ts'
import {
  batchClassifyConversations,
  batchSummarizeConversations,
  resolveRuleOrBatchClassification,
} from './batch-ai.ts'
import type { RawIntercomConversation, StoredConversation } from './types.ts'

export interface EnrichOptions {
  /** Clé API Gemini (Google AI Studio). */
  apiKey: string
}

export interface EnrichBatchOptions extends EnrichOptions {
  /** Préfixe des noms de jobs batch Gemini (utile pour l'observabilité). */
  jobPrefix?: string
}

/**
 * Enrichit une conversation unique en ligne. N'appelle Gemini que lorsque
 * aucune règle ne s'applique, et saute le résumé pour le non-support
 * (spam, prospection, recrutement).
 */
export async function enrichConversation(
  raw: RawIntercomConversation,
  options: EnrichOptions,
): Promise<StoredConversation> {
  const normalized = normalizeConversation(raw)
  const ruleResult = classifyByRules(normalized)

  if (!shouldSkipSummarization(normalized)) {
    const { summary } = await summarizeConversation(normalized, options.apiKey)
    normalized.issueSummary = summary
  }

  const classification =
    ruleResult ?? (await classifyConversationTopics(normalized, options.apiKey)).classification

  return applyClassification(normalized, classification)
}

/**
 * Enrichit un lot de conversations via l'API Batch de Gemini. Les règles
 * court-circuitent Gemini conversation par conversation.
 */
export async function enrichConversations(
  raws: RawIntercomConversation[],
  options: EnrichBatchOptions,
): Promise<StoredConversation[]> {
  const conversations = raws.map(normalizeConversation)
  if (conversations.length === 0) return []

  const suffix = new Date().toISOString().replace(/[:.]/g, '-')
  const prefix = options.jobPrefix ?? 'intercom-enrich'

  const summaries = await batchSummarizeConversations(
    conversations,
    options.apiKey,
    `${prefix}-summarize-${suffix}`,
  )
  for (const conversation of conversations) {
    const summary = summaries.get(conversation.id)
    if (summary) conversation.issueSummary = summary
  }

  const classifications = await batchClassifyConversations(
    conversations,
    options.apiKey,
    `${prefix}-classify-${suffix}`,
  )

  return conversations.map((conversation) =>
    applyClassification(
      conversation,
      resolveRuleOrBatchClassification(conversation, classifications),
    ),
  )
}
