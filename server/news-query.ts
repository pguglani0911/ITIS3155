import { interests, type Interest } from "../src/data.ts"

// Pure query parsing, kept apart from Express so it can be tested and reused.

export const DEFAULT_NEWS_LIMIT = 50
export const MAX_NEWS_LIMIT = 100

export type NewsQuery = {
  /** Empty means "every interest". */
  interests: Interest[]
  limit: number
}

/**
 * Newest first. A news ingestion job (RSS, a partner API, an admin form) does not
 * need to touch this router: it only has to upsert NewsPost rows, keyed by `url`.
 */
const interestNames = new Set<string>(interests)

function singleValue(value: unknown): string | undefined | null {
  if (value === undefined) return undefined

  return typeof value === "string" ? value : null
}

export type ParsedNewsQuery =
  | { ok: true; query: NewsQuery }
  | { ok: false; error: string }

export function parseNewsQuery(raw: {
  interests?: unknown
  limit?: unknown
}): ParsedNewsQuery {
  const interestsParam = singleValue(raw.interests)
  const limitParam = singleValue(raw.limit)

  if (interestsParam === null || limitParam === null) {
    return { ok: false, error: "Invalid news query." }
  }

  const requested =
    interestsParam === undefined || interestsParam === ""
      ? []
      : interestsParam.split(",")

  if (
    !requested.every((name) => interestNames.has(name)) ||
    new Set(requested).size !== requested.length
  ) {
    return {
      ok: false,
      error: "Choose unique valid fields of interest, separated by commas.",
    }
  }

  let limit = DEFAULT_NEWS_LIMIT

  if (limitParam !== undefined) {
    if (!/^\d+$/.test(limitParam)) {
      return { ok: false, error: "limit must be a whole number." }
    }

    limit = Number(limitParam)

    if (limit < 1 || limit > MAX_NEWS_LIMIT) {
      return {
        ok: false,
        error: `limit must be between 1 and ${MAX_NEWS_LIMIT}.`,
      }
    }
  }

  return { ok: true, query: { interests: requested as Interest[], limit } }
}
