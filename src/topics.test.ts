import { describe, expect, it } from 'vitest'
import { isSecurityIncidentResponse } from './topics.ts'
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
// détectés par isSecurityIncidentResponse.
function convo(overrides: Partial<StoredConversation>): StoredConversation {
  return { ...base, ...overrides }
}

describe('isSecurityIncidentResponse', () => {
  it('matches replies to the incident notification subject', () => {
    expect(
      isSecurityIncidentResponse({
        ...base,
        subject: 'Re: Information importante : incident de sécurité sur vos données personnelles',
      }),
    ).toBe(true)
  })

  it('matches customer messages referencing the incident communication', () => {
    expect(
      isSecurityIncidentResponse({
        ...base,
        subject: 'Changement email et mot de passe',
        transcript:
          "Customer: Suite à votre communication sur l'incident de sécurité, je souhaiterais mettre à jour mon email.",
      }),
    ).toBe(true)
  })

  it('matches prospect worried about breach email without account', () => {
    const fixture = convo({
      subject: 'Mail reçu',
      transcript:
        "Customer: J'ai reçu un mail m'indiquant une fuite de données vous concernant. Je n'ai pas de compte mais je m'inquiète.",
    })
    expect(isSecurityIncidentResponse(fixture)).toBe(true)
  })

  it('matches password change triggered by breach announcement', () => {
    const fixture = convo({
      subject: 'Mot de passe',
      transcript: 'Customer: Suite à la fuite de données, je veux changer mon mot de passe.',
    })
    expect(isSecurityIncidentResponse(fixture)).toBe(true)
  })

  it('matches email change triggered by breach announcement', () => {
    const fixture = convo({
      subject: 'Adresse mail',
      transcript: "Customer: Suite à l'incident, je souhaite modifier mon adresse mail.",
    })
    expect(isSecurityIncidentResponse(fixture)).toBe(true)
  })

  it('matches customer inquiry via bonjourlafuite listing', () => {
    const fixture = convo({
      transcript:
        'Customer: J’ai vu mon adresse listée sur bonjourlafuite, suis-je concerné par la fuite ?',
    })
    expect(isSecurityIncidentResponse(fixture)).toBe(true)
  })

  it('matches combined password and email change after breach', () => {
    const fixture = convo({
      transcript:
        'Customer: Suite à la cyberattaque, je veux changer mon mot de passe et mon email.',
    })
    expect(isSecurityIncidentResponse(fixture)).toBe(true)
  })

  it('matches exposure questions after breach even with other topics', () => {
    const fixture = convo({
      transcript:
        'Customer: Suite à la fuite de données, quelles informations me concernant ont été exposées ? Par ailleurs, une question sur mon versement.',
    })
    expect(isSecurityIncidentResponse(fixture)).toBe(true)
  })

  it('matches agent reply referencing the breach during email change', () => {
    const fixture = convo({
      subject: 'Changement email',
      transcript:
        "Customer: Je veux changer mon email.\nAgent: Suite à votre communication sur l'incident de sécurité, voici la procédure.",
    })
    expect(isSecurityIncidentResponse(fixture)).toBe(true)
  })

  it('does not match unrelated support topics', () => {
    expect(
      isSecurityIncidentResponse({
        ...base,
        subject: 'rachat livret goodvest',
        issueSummary:
          'La cliente souhaite connaître la procédure pour récupérer les fonds de son livret Goodvest.',
      }),
    ).toBe(false)
  })

  it('does not match unrelated marketing spam mentioning workplace safety', () => {
    const fixture = convo({
      subject: 'Formation sécurité au travail',
      transcript:
        'Customer: Profitez de notre formation sécurité au travail, inscrivez-vous dès maintenant !',
    })
    expect(isSecurityIncidentResponse(fixture)).toBe(false)
  })

  it('does not match unrelated vendor auto-replies with a Sécurité product category', () => {
    const fixture = convo({
      subject: 'Accusé de réception',
      transcript: 'Customer: Accusé de réception automatique de votre message. Service Sécurité produit.',
    })
    expect(isSecurityIncidentResponse(fixture)).toBe(false)
  })
})
