// Shared by the browser (RollingFeed) and the API (server/news.ts).
// Keep this module free of DOM, Express and Prisma imports.

import { interests, type Interest } from "./data.ts"

export const newsSources = ["Company", "Employee", "Student", "School"] as const

export type NewsSource = (typeof newsSources)[number]

export type NewsItem = {
  id: string
  source: NewsSource
  author: string
  byline: string
  initials: string
  /** ISO 8601 timestamp. */
  publishedAt: string
  title: string
  summary: string
  /** Full article or source page; null when the post has no external link. */
  url: string | null
  interests: Interest[]
  reactions: number
  rating: number | null
  callout: string | null
}

export type NewsResponse = {
  items: NewsItem[]
  /** ISO 8601 timestamp of when the server built this response. */
  refreshedAt: string
}

const interestNames = new Set<string>(interests)

const sourceNames = new Set<string>(newsSources)

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function isNewsItem(value: unknown): value is NewsItem {
  if (!isRecord(value)) return false

  return (
    typeof value.id === "string" &&
    typeof value.source === "string" &&
    sourceNames.has(value.source) &&
    typeof value.author === "string" &&
    typeof value.byline === "string" &&
    typeof value.initials === "string" &&
    typeof value.publishedAt === "string" &&
    !Number.isNaN(Date.parse(value.publishedAt)) &&
    typeof value.title === "string" &&
    typeof value.summary === "string" &&
    (value.url === null || typeof value.url === "string") &&
    Array.isArray(value.interests) &&
    value.interests.every(
      (name: unknown) => typeof name === "string" && interestNames.has(name),
    ) &&
    typeof value.reactions === "number" &&
    (value.rating === null || typeof value.rating === "number") &&
    (value.callout === null || typeof value.callout === "string")
  )
}

export function isNewsResponse(value: unknown): value is NewsResponse {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    value.items.every(isNewsItem) &&
    typeof value.refreshedAt === "string"
  )
}

/** Only http(s) links are rendered, so a bad row can never inject a javascript: URL. */
export function safeNewsUrl(url: string | null): string | null {
  if (!url) return null

  try {
    const parsed = new URL(url)

    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : null
  } catch {
    return null
  }
}

/** "38 min ago", "2 hrs ago", "Yesterday", "3 days ago", then a calendar date. */
export function formatRelativeTime(
  publishedAt: string,
  now: Date = new Date(),
): string {
  const published = new Date(publishedAt)

  if (Number.isNaN(published.getTime())) return ""

  const minutes = Math.floor((now.getTime() - published.getTime()) / 60_000)

  if (minutes < 1) return "Just now"
  if (minutes < 60) return `${minutes} min ago`

  const hours = Math.floor(minutes / 60)

  if (hours < 24) return `${hours} ${hours === 1 ? "hr" : "hrs"} ago`

  const days = Math.floor(hours / 24)

  if (days === 1) return "Yesterday"
  if (days < 7) return `${days} days ago`
  if (days < 14) return "1 week ago"
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`

  return published.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

export class NewsRequestError extends Error {}

/**
 * Loads the feed. Every failure (network, non-2xx, non-JSON body such as a proxy
 * error page, wrong shape) becomes a NewsRequestError with a readable message.
 * Pass `selectedInterests` to limit results to a student's fields of interest.
 */
export async function fetchNews(
  selectedInterests: readonly Interest[] | null,
  signal?: AbortSignal,
  fetchImpl: typeof fetch = fetch,
): Promise<NewsResponse> {
  const query =
    selectedInterests && selectedInterests.length > 0
      ? `?${new URLSearchParams({ interests: selectedInterests.join(",") })}`
      : ""

  let response: Response

  try {
    response = await fetchImpl(`/api/news${query}`, { signal })
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error

    throw new NewsRequestError(
      "Could not reach the news service. Check that the API is running.",
    )
  }

  let body: unknown

  try {
    body = JSON.parse(await response.text())
  } catch {
    throw new NewsRequestError(
      response.ok
        ? "The news service sent an unreadable response."
        : "The news service is unavailable. Make sure the API is running and the database is set up.",
    )
  }

  if (!response.ok) {
    const message =
      isRecord(body) && typeof body.error === "string"
        ? body.error
        : "Could not load the news feed."

    throw new NewsRequestError(message)
  }

  if (!isNewsResponse(body)) {
    throw new NewsRequestError("The news service sent an invalid response.")
  }

  return body
}
