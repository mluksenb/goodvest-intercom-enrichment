/**
 * Point d'entrée public de la brique d'enrichissement Intercom.
 */

// API d'enrichissement
export { enrichConversation, enrichConversations } from './enrich.ts'
export type { EnrichOptions, EnrichBatchOptions } from './enrich.ts'

// Étapes unitaires (pour composer ou tester finement)
export { normalizeConversation } from './normalize.ts'
export { summarizeConversation } from './summarize.ts'
export { classifyConversationTopics, applyClassification } from './topic-classify.ts'
export { applyTopicCategories } from './topic-categories.ts'
export {
  classifyByRules,
  shouldSkipSummarization,
  isProspectionSpam,
  isMarketingNewsletter,
  isRecruitmentInquiry,
} from './topic-rules.ts'
export { isSecurityIncidentResponse, TOPIC_SECURITY } from './topics.ts'

// Taxonomie (source de vérité des libellés)
export {
  TOPIC_LABELS,
  TOPIC_CATEGORIES,
  TOPIC_TO_CATEGORY,
  TOPIC_PROSPECTION,
  topicCategoryFor,
  isValidTopicLabel,
  resolveTopicLabel,
} from './taxonomy-labels.ts'
export type { TopicLabel, TopicCategory } from './taxonomy-labels.ts'

// Client Intercom (récupération / recherche, pour le backfill)
export {
  fetchConversation,
  searchRecentConversationIds,
  searchOlderConversationIds,
  searchOlderConversationHits,
} from './intercom-client.ts'

// Types de référence (modèle de données enrichi)
export type {
  RawIntercomConversation,
  StoredConversation,
  TopicClassification,
  TopicConfidence,
  ConversationMedium,
  InitiatedBy,
  ConversationState,
  Resolution,
  ManifestEntry,
} from './types.ts'
