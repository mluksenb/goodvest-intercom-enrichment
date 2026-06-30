import { describe, expect, it } from 'vitest'
import { enrichConversation } from './enrich.ts'
import { TOPIC_PROSPECTION } from './taxonomy-labels.ts'
import type { RawIntercomConversation } from './types.ts'

// Conversation brute synthétique (prospection / spam) : la classification par
// règles court-circuite Gemini, donc enrichConversation s'exécute hors-ligne
// sans clé API ni appel réseau.
const forwardedMetaSpam: RawIntercomConversation = {
  id: 'spam-1',
  created_at: 1781251068,
  updated_at: 1781251551,
  state: 'closed',
  title: 'Fwd: Publicité Meta pour votre entreprise',
  source: {
    type: 'email',
    delivered_as: 'customer_initiated',
    subject: 'Fwd: Publicité Meta',
    body: '<p>Je vous transfère ce mail, on me propose de la publicité Meta pour optimiser mes campagnes.</p>',
    author: { type: 'user', name: 'Jean Test' },
    attachments: [],
  },
  statistics: { first_contact_reply_at: 1781251068, first_admin_reply_at: null },
}

describe('enrichConversation (chemin règles, hors-ligne)', () => {
  it('normalise, classe par règle et dérive la catégorie sans appeler Gemini', async () => {
    const enriched = await enrichConversation(forwardedMetaSpam, { apiKey: 'unused' })

    expect(enriched.id).toBe('spam-1')
    expect(enriched.medium).toBe('email')
    expect(enriched.subject).toBe('Fwd: Publicité Meta pour votre entreprise')
    expect(enriched.transcript).toContain('publicité Meta')

    // Classification par règle : prospection, non-support.
    expect(enriched.topic).toBe(TOPIC_PROSPECTION)
    expect(enriched.topicCategory).toBe('Divers')
    expect(enriched.isSupportTicket).toBe(false)
    expect(enriched.topicConfidence).toBe('high')

    // Résumé sauté pour le non-support.
    expect(enriched.issueSummary).toBeUndefined()
  })
})
