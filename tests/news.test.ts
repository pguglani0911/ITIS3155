import assert from "node:assert/strict"

import { createServer, type Server } from "node:http"

import { test } from "node:test"

import express from "express"

import {
  createNewsRouter,
  type NewsStore,
} from "../server/news.ts"
import { parseNewsQuery } from "../server/news-query.ts"
import {
  fetchNews,
  formatRelativeTime,
  isNewsItem,
  isNewsResponse,
  NewsRequestError,
  safeNewsUrl,
  type NewsItem,
} from "../src/news.ts"

const fixedNow = new Date("2026-11-24T15:00:00.000Z")

function item(overrides: Partial<NewsItem> = {}): NewsItem {
  return {
    id: "news-1",
    source: "Company",
    author: "HelixNova",
    byline: "Pipeline Engineering",
    initials: "HN",
    publishedAt: "2026-11-24T14:22:00.000Z",
    title: "A new pipeline is entering development",
    summary: "Three paid student roles will open.",
    url: "https://example.com/skillsync/news/news-1",
    interests: ["Bioinformatics"],
    reactions: 3,
    rating: null,
    callout: null,
    ...overrides,
  }
}

type TestServer = {
  url: string
  lastQuery: () => unknown
  close: () => Promise<void>
}

async function startNewsServer(store: NewsStore): Promise<TestServer> {
  let lastQuery: unknown = null

  const app = express()

  app.use(
    "/api/news",
    createNewsRouter(
      {
        listNews: async (query) => {
          lastQuery = query

          return store.listNews(query)
        },
      },
      () => fixedNow,
    ),
  )

  // Mirrors server/index.ts so thrown store errors become a JSON 500.
  app.use(
    (
      _error: unknown,
      _request: express.Request,
      response: express.Response,
      _next: express.NextFunction,
    ) => {
      response.status(500).json({ error: "Internal server error" })
    },
  )

  const server: Server = createServer(app)

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject)

    server.listen(0, "127.0.0.1", resolve)
  })

  const address = server.address()

  if (!address || typeof address === "string") {
    throw new Error("Test server did not bind to a TCP port.")
  }

  return {
    url: `http://127.0.0.1:${address.port}/api/news`,
    lastQuery: () => lastQuery,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()))
      }),
  }
}

test("GET /api/news returns items with a refresh timestamp", async () => {
  const api = await startNewsServer({ listNews: async () => [item()] })

  try {
    const response = await fetch(api.url)
    const body: unknown = await response.json()

    assert.equal(response.status, 200)
    assert.equal(response.headers.get("cache-control"), "no-store")
    assert.ok(isNewsResponse(body))
    assert.equal(body.items.length, 1)
    assert.equal(body.refreshedAt, fixedNow.toISOString())
    assert.deepEqual(api.lastQuery(), { interests: [], limit: 50 })
  } finally {
    await api.close()
  }
})

test("GET /api/news passes interests and limit to the store", async () => {
  const api = await startNewsServer({ listNews: async () => [] })

  try {
    const params = new URLSearchParams({
      interests: "Bioinformatics,Cloud & Security",
      limit: "5",
    })
    const response = await fetch(`${api.url}?${params}`)

    assert.equal(response.status, 200)
    assert.deepEqual(api.lastQuery(), {
      interests: ["Bioinformatics", "Cloud & Security"],
      limit: 5,
    })
  } finally {
    await api.close()
  }
})

test("GET /api/news returns an empty list, not an error, when there is no news", async () => {
  const api = await startNewsServer({ listNews: async () => [] })

  try {
    const response = await fetch(api.url)
    const body = (await response.json()) as { items: unknown[] }

    assert.equal(response.status, 200)
    assert.deepEqual(body.items, [])
  } finally {
    await api.close()
  }
})

test("GET /api/news rejects invalid queries without calling the store", async () => {
  let calls = 0
  const api = await startNewsServer({
    listNews: async () => {
      calls += 1

      return []
    },
  })

  try {
    for (const query of [
      "interests=Basket%20Weaving",
      "interests=Bioinformatics,Bioinformatics",
      "limit=0",
      "limit=101",
      "limit=abc",
      "interests=Bioinformatics&interests=Health-tech",
    ]) {
      const response = await fetch(`${api.url}?${query}`)
      const body = (await response.json()) as { error: string }

      assert.equal(response.status, 400, query)
      assert.equal(typeof body.error, "string", query)
    }

    assert.equal(calls, 0)
  } finally {
    await api.close()
  }
})

test("GET /api/news reports store failures as JSON 500s", async () => {
  const api = await startNewsServer({
    listNews: async () => {
      throw new Error("database is down")
    },
  })

  try {
    const response = await fetch(api.url)
    const body = (await response.json()) as { error: string }

    assert.equal(response.status, 500)
    assert.equal(body.error, "Internal server error")
  } finally {
    await api.close()
  }
})

test("parseNewsQuery applies defaults and validates input", () => {
  assert.deepEqual(parseNewsQuery({}), {
    ok: true,
    query: { interests: [], limit: 50 },
  })
  assert.deepEqual(parseNewsQuery({ interests: "" }), {
    ok: true,
    query: { interests: [], limit: 50 },
  })
  assert.equal(parseNewsQuery({ interests: ["Bioinformatics"] }).ok, false)
  assert.equal(parseNewsQuery({ limit: "1.5" }).ok, false)
  assert.equal(parseNewsQuery({ limit: "100" }).ok, true)
})

test("formatRelativeTime matches the feed's display style", () => {
  const ago = (ms: number) => new Date(fixedNow.getTime() - ms).toISOString()
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour

  assert.equal(formatRelativeTime(ago(10_000), fixedNow), "Just now")
  assert.equal(formatRelativeTime(ago(38 * minute), fixedNow), "38 min ago")
  assert.equal(formatRelativeTime(ago(hour), fixedNow), "1 hr ago")
  assert.equal(formatRelativeTime(ago(2 * hour), fixedNow), "2 hrs ago")
  assert.equal(formatRelativeTime(ago(30 * hour), fixedNow), "Yesterday")
  assert.equal(formatRelativeTime(ago(3 * day), fixedNow), "3 days ago")
  assert.equal(formatRelativeTime(ago(8 * day), fixedNow), "1 week ago")
  assert.equal(formatRelativeTime(ago(21 * day), fixedNow), "3 weeks ago")
  assert.equal(formatRelativeTime("not a date", fixedNow), "")
  // A clock-skewed future timestamp must not render a negative duration.
  assert.equal(
    formatRelativeTime(new Date(fixedNow.getTime() + hour).toISOString(), fixedNow),
    "Just now",
  )
})

test("safeNewsUrl only allows http and https links", () => {
  assert.equal(safeNewsUrl(null), null)
  assert.equal(safeNewsUrl("javascript:alert(1)"), null)
  assert.equal(safeNewsUrl("not a url"), null)
  assert.equal(
    safeNewsUrl("https://example.com/a"),
    "https://example.com/a",
  )
})

test("isNewsItem rejects malformed items", () => {
  assert.ok(isNewsItem(item()))
  assert.ok(!isNewsItem({ ...item(), source: "Blog" }))
  assert.ok(!isNewsItem({ ...item(), interests: ["Basket Weaving"] }))
  assert.ok(!isNewsItem({ ...item(), publishedAt: "yesterday-ish" }))
  assert.ok(!isNewsItem({ ...item(), summary: undefined }))
  assert.ok(!isNewsItem(null))
})

function fakeFetch(
  handler: (url: string) => Response | Promise<Response>,
): typeof fetch {
  return (async (input: RequestInfo | URL) => handler(String(input))) as typeof fetch
}

test("fetchNews encodes the student's interests in the request", async () => {
  let requested = ""

  const result = await fetchNews(
    ["Cloud & Security", "Health-tech"],
    undefined,
    fakeFetch((url) => {
      requested = url

      return Response.json({
        items: [item()],
        refreshedAt: fixedNow.toISOString(),
      })
    }),
  )

  assert.equal(result.items.length, 1)

  const parsed = new URL(requested, "http://localhost")

  assert.equal(parsed.pathname, "/api/news")
  assert.equal(parsed.searchParams.get("interests"), "Cloud & Security,Health-tech")
})

test("fetchNews omits the interests parameter for the full feed", async () => {
  let requested = ""

  await fetchNews(
    null,
    undefined,
    fakeFetch((url) => {
      requested = url

      return Response.json({ items: [], refreshedAt: fixedNow.toISOString() })
    }),
  )

  assert.equal(requested, "/api/news")
})

test("fetchNews turns failures into readable errors", async () => {
  // Vite's proxy answers with an empty or HTML body when the API is down.
  await assert.rejects(
    fetchNews(null, undefined, fakeFetch(() => new Response("", { status: 500 }))),
    (error) =>
      error instanceof NewsRequestError &&
      /unavailable/.test(error.message) &&
      !/JSON/.test(error.message),
  )

  await assert.rejects(
    fetchNews(
      null,
      undefined,
      fakeFetch(() => Response.json({ error: "Invalid news query." }, { status: 400 })),
    ),
    (error) => error instanceof NewsRequestError && error.message === "Invalid news query.",
  )

  await assert.rejects(
    fetchNews(null, undefined, fakeFetch(() => Response.json({ items: "nope" }))),
    (error) => error instanceof NewsRequestError && /invalid response/.test(error.message),
  )

  await assert.rejects(
    fetchNews(
      null,
      undefined,
      fakeFetch(() => {
        throw new TypeError("fetch failed")
      }),
    ),
    (error) => error instanceof NewsRequestError && /Could not reach/.test(error.message),
  )
})
