#!/usr/bin/env node
/**
 * Démo : lit une conversation Intercom brute (fichier en argument, sinon stdin)
 * et affiche l'enregistrement enrichi en JSON.
 *
 * Usage :
 *   GEMINI_API_KEY=... npx tsx examples/enrich-one.ts examples/sample-raw.json
 *   cat raw.json | GEMINI_API_KEY=... npx tsx examples/enrich-one.ts
 */
import { readFile } from 'node:fs/promises'
import { enrichConversation, type RawIntercomConversation } from '../src/index.ts'

async function readInput(): Promise<string> {
  const fileArg = process.argv[2]
  if (fileArg) return readFile(fileArg, 'utf8')

  const chunks: Buffer[] = []
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer)
  return Buffer.concat(chunks).toString('utf8')
}

async function main(): Promise<void> {
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey) {
    console.error('GEMINI_API_KEY requis (voir .env.example).')
    process.exit(1)
  }

  const raw = JSON.parse(await readInput()) as RawIntercomConversation
  const enriched = await enrichConversation(raw, { apiKey })
  console.log(JSON.stringify(enriched, null, 2))
}

main().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
