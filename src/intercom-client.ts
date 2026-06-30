/**
 * Client Intercom minimal : récupération d'une conversation par ID et recherche
 * d'IDs. Utile pour le backfill (tirer des conversations historiques au-delà du
 * jeu déjà traité). Le flux « live » n'en a pas besoin : la conversation brute
 * est fournie par la synchronisation Goodoffice.
 */
import {
  searchOlderConversationHits,
  searchOlderConversationIds,
  searchRecentConversationIds,
} from './search-ids.ts'
import type { RawIntercomConversation } from './types.ts'

const INTERCOM_HEADERS = {
  Accept: 'application/json',
  'Content-Type': 'application/json',
  'Intercom-Version': '2.11',
} as const

export function intercomAuthHeaders(token: string): Record<string, string> {
  return { ...INTERCOM_HEADERS, Authorization: `Bearer ${token}` }
}

/** Récupère une conversation Intercom brute par ID via l'API REST v2.11. */
export async function fetchConversation(
  token: string,
  id: string,
): Promise<RawIntercomConversation> {
  const response = await fetch(`https://api.intercom.io/conversations/${id}`, {
    headers: intercomAuthHeaders(token),
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch ${id}: ${response.status} ${response.statusText}`)
  }

  return (await response.json()) as RawIntercomConversation
}

export {
  searchRecentConversationIds,
  searchOlderConversationIds,
  searchOlderConversationHits,
}
