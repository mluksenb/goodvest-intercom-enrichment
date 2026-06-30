import { describe, expect, it } from 'vitest'
import {
  classifyByRules,
  extractCustomerText,
  isMarketingNewsletter,
  isProspectionSpam,
  isRecruitmentInquiry,
  shouldSkipSummarization,
} from './topic-rules.ts'
import { TOPIC_PROSPECTION } from './taxonomy-labels.ts'
import { TOPIC_SECURITY } from './topics.ts'
import type { StoredConversation } from './types.ts'

const base: StoredConversation = {
  id: '1',
  medium: 'email',
  initiatedBy: 'customer',
  state: 'closed',
  createdAt: '2026-01-01T00:00:00.000Z',
  firstReplyAt: null,
  lastMessageAt: '2026-01-01T00:00:00.000Z',
  resolution: 'human_only',
  transcript: 'Customer: Hello',
}

// Fixtures synthétiques (aucune donnée client réelle) reproduisant les motifs
// détectés par les règles de classification.
function convo(overrides: Partial<StoredConversation>): StoredConversation {
  return { ...base, ...overrides }
}

const securityIncident = convo({
  subject: 'Incident de sécurité',
  transcript:
    "Customer: Suite à votre communication sur l'incident de sécurité, je m'inquiète pour mes données personnelles.",
})

const metaPhishing = convo({
  subject: 'Fwd: Publicité Meta pour votre entreprise',
  transcript:
    'Customer: Je vous transfère ce mail suspect, on me propose de la publicité Meta pour optimiser mes campagnes.',
})

const newsletter = convo({
  subject: 'Notre newsletter du mois',
  transcript:
    'Customer: Découvrez notre newsletter mensuelle. Se désinscrire. Tous droits réservés.',
})

const b2bTraining = convo({
  subject: 'Formation B2B',
  transcript:
    'Customer: Inscription : notre formation early bird vous attend. Se désinscrire à tout moment.',
})

const genuineSupport = convo({
  subject: 'Question PER',
  transcript: 'Customer: Bonjour, comment puis-je transférer mon PER vers Goodvest ?',
})

const opcvmInAgentReply = convo({
  subject: 'Composition du portefeuille',
  transcript:
    'Customer: Quels fonds composent le portefeuille ?\nAgent: Le portefeuille contient des OPCVM diversifiés.',
})

const etfQuestion = convo({
  subject: 'Différence ETF / OPCVM',
  transcript: 'Customer: Quelle est la différence entre un ETF et un OPCVM dans vos portefeuilles ?',
})

describe('classifyByRules', () => {
  it('tags security incident conversations', () => {
    const result = classifyByRules(securityIncident)

    expect(result?.topic).toBe(TOPIC_SECURITY)
    expect(result?.topicConfidence).toBe('high')
    expect(result?.isSupportTicket).toBe(true)
    expect(result?.classifiedBy).toBe('rule')
  })

  it('tags forwarded Meta phishing as prospection', () => {
    const result = classifyByRules(metaPhishing)

    expect(result?.topic).toBe(TOPIC_PROSPECTION)
    expect(result?.isSupportTicket).toBe(false)
  })

  it('tags inbound marketing newsletters as prospection', () => {
    const result = classifyByRules(newsletter)

    expect(isMarketingNewsletter(newsletter)).toBe(true)
    expect(result?.topic).toBe(TOPIC_PROSPECTION)
    expect(result?.isSupportTicket).toBe(false)
    expect(result?.classifiedBy).toBe('rule')
  })

  it('returns null for genuine support threads', () => {
    expect(classifyByRules(genuineSupport)).toBeNull()
  })
})

describe('isProspectionSpam', () => {
  it('returns false for genuine support threads', () => {
    expect(isProspectionSpam(genuineSupport)).toBe(false)
  })
})

describe('isRecruitmentInquiry', () => {
  it('does not match OPCVM in agent replies', () => {
    expect(isRecruitmentInquiry(opcvmInAgentReply)).toBe(false)
    expect(classifyByRules(opcvmInAgentReply)).toBeNull()
  })

  it('does not match ETF/OPCVM product questions', () => {
    expect(extractCustomerText(etfQuestion)).toContain('ETF')
    expect(isRecruitmentInquiry(etfQuestion)).toBe(false)
    expect(classifyByRules(etfQuestion)).toBeNull()
  })

  it('matches genuine job applications to Goodvest', () => {
    const application = convo({
      subject: 'Candidature alternance',
      transcript:
        'Customer: Bonjour, je souhaite postuler pour une alternance chez Goodvest, voici mon CV.',
    })
    expect(isRecruitmentInquiry(application)).toBe(true)
    expect(classifyByRules(application)?.topic).toBe('Recrutement')
  })
})

describe('isMarketingNewsletter', () => {
  it('tags B2B training newsletters as prospection', () => {
    const result = classifyByRules(b2bTraining)

    expect(isMarketingNewsletter(b2bTraining)).toBe(true)
    expect(result?.topic).toBe(TOPIC_PROSPECTION)
    expect(result?.isSupportTicket).toBe(false)
  })
})

describe('shouldSkipSummarization', () => {
  it('skips marketing newsletters and prospection', () => {
    expect(shouldSkipSummarization(newsletter)).toBe(true)
    expect(shouldSkipSummarization(genuineSupport)).toBe(false)
  })

  it('still summarizes security incident threads', () => {
    expect(shouldSkipSummarization(securityIncident)).toBe(false)
  })

  it('does not skip genuine unsubscribe requests', () => {
    const conversation: StoredConversation = {
      id: 'test-unsubscribe',
      medium: 'email',
      initiatedBy: 'customer',
      state: 'closed',
      createdAt: '2026-01-01T00:00:00.000Z',
      firstReplyAt: null,
      lastMessageAt: '2026-01-01T00:00:00.000Z',
      resolution: 'human_only',
      transcript:
        'Customer: Bonjour, je souhaite me désabonner de vos emails marketing et ne plus recevoir de newsletters. Merci.',
      subject: 'Désabonnement',
    }

    expect(isMarketingNewsletter(conversation)).toBe(false)
    expect(shouldSkipSummarization(conversation)).toBe(false)
  })
})
