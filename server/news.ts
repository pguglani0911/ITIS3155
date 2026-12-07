import express from "express"

import type { NewsItem, NewsResponse } from "../src/news.ts"
import { parseNewsQuery, type NewsQuery } from "./news-query.ts"

export type NewsStore = {
  listNews: (query: NewsQuery) => Promise<NewsItem[]>
}

export function createNewsRouter(store: NewsStore, now: () => Date = () => new Date()) {
  const router = express.Router()

  router.get("/", async (request, response, next) => {
    try {
      const parsed = parseNewsQuery(request.query)

      if (!parsed.ok) {
        response.status(400).json({ error: parsed.error })

        return
      }

      const items = await store.listNews(parsed.query)

      const body: NewsResponse = {
        items,
        refreshedAt: now().toISOString(),
      }

      response.setHeader("Cache-Control", "no-store")
      response.json(body)
    } catch (error) {
      next(error)
    }
  })

  return router
}
