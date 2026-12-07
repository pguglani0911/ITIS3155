import { useEffect, useMemo, useState } from "react"
import Icon from "./icons"
import { interests, type Interest } from "./data"
import {
  fetchNews,
  formatRelativeTime,
  newsSources,
  safeNewsUrl,
  type NewsItem,
  type NewsSource,
} from "./news"

const sources: Array<"All posts" | NewsSource> = ["All posts", ...newsSources]

/** Relative dates re-render every minute; the feed re-fetches every 5 minutes. */
const CLOCK_INTERVAL_MS = 60_000
const REFRESH_INTERVAL_MS = 5 * 60_000

type FeedKey = string

type Loaded = { key: FeedKey; items: NewsItem[]; refreshedAt: string }

type Failed = { key: FeedKey; message: string }

function SourceIcon({ source }: { source: NewsSource }) {
  const icon =
    source === "Company"
      ? "building"
      : source === "School"
        ? "book"
        : source === "Employee"
          ? "briefcase"
          : "user"
  return <Icon name={icon} size={13} />
}

type RollingFeedProps = {
  query: string
  /** The student's saved interests, or null when they could not be loaded. */
  profileInterests: readonly Interest[] | null
  /** True while the saved interests are still loading, so the feed does not fetch twice. */
  profileLoading: boolean
}

export default function RollingFeed({
  query,
  profileInterests,
  profileLoading,
}: RollingFeedProps) {
  const [source, setSource] = useState<(typeof sources)[number]>("All posts")
  const [interest, setInterest] = useState<"All interests" | Interest>(
    "All interests",
  )
  const [mineOnly, setMineOnly] = useState(true)
  const [saved, setSaved] = useState<string[]>([])
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [failed, setFailed] = useState<Failed | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [refreshTick, setRefreshTick] = useState(0)
  const [now, setNow] = useState(() => new Date())

  const feedInterests = mineOnly && profileInterests ? profileInterests : null
  const feedKey: FeedKey = feedInterests ? feedInterests.join(",") : "all"

  useEffect(() => {
    if (profileLoading) return

    const controller = new AbortController()

    setRefreshing(true)

    fetchNews(feedInterests, controller.signal)
      .then((result) => {
        setLoaded({
          key: feedKey,
          items: result.items,
          refreshedAt: result.refreshedAt,
        })
        setFailed(null)
        setNow(new Date())
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return

        setFailed({
          key: feedKey,
          message:
            error instanceof Error
              ? error.message
              : "Could not load the news feed.",
        })
      })
      .finally(() => {
        if (!controller.signal.aborted) setRefreshing(false)
      })

    return () => controller.abort()
    // feedInterests is derived from feedKey, which is the stable dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedKey, profileLoading, refreshTick])

  useEffect(() => {
    const clock = window.setInterval(
      () => setNow(new Date()),
      CLOCK_INTERVAL_MS,
    )
    const refresh = window.setInterval(
      () => setRefreshTick((tick) => tick + 1),
      REFRESH_INTERVAL_MS,
    )

    return () => {
      window.clearInterval(clock)
      window.clearInterval(refresh)
    }
  }, [])

  // Results from a different interest scope are never shown as if they were current.
  const current = loaded?.key === feedKey ? loaded : null
  const error = failed?.key === feedKey ? failed.message : ""
  const loading = profileLoading || (!current && !error)

  const visible = useMemo(() => {
    const search = query.trim().toLowerCase()
    return (current?.items ?? []).filter((post) => {
      if (source !== "All posts" && post.source !== source) return false
      if (
        interest !== "All interests" &&
        !post.interests.includes(interest)
      ) {
        return false
      }
      if (!search) return true
      return [
        post.author,
        post.byline,
        post.title,
        post.summary,
        post.source,
        ...post.interests,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search)
    })
  }, [current, interest, query, source])

  const filtersActive =
    source !== "All posts" || interest !== "All interests" || query.trim() !== ""

  const toggleSaved = (id: string) => {
    setSaved((existing) =>
      existing.includes(id)
        ? existing.filter((savedId) => savedId !== id)
        : [...existing, id],
    )
  }

  const refresh = () => setRefreshTick((tick) => tick + 1)

  return (
    <div className="rolling-feed-page">
      <section className="welcome rolling-welcome">
        <div>
          <p className="kicker">News Feed</p>
          <h1>Your career community, in one place.</h1>
          <p>
            Updates, honest perspectives, and projects from people and teams
            shaping your fields.
          </p>
        </div>
        <div className="news-refresh-group">
          <span className="live-feed-label" role="status">
            <span />
            {current
              ? `Updated ${formatRelativeTime(current.refreshedAt, now).toLowerCase()}`
              : loading
                ? "Loading updates…"
                : "Not updated"}
          </span>
          <button
            className="edit-path"
            onClick={refresh}
            disabled={refreshing || profileLoading}
          >
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </section>

      <section
        className="news-filter-panel card"
        aria-label="News feed filters"
      >
        <div className="news-filter-group">
          <span className="chip-label">Show</span>
          <div className="chip-row">
            <button
              className={mineOnly && profileInterests ? "chip active" : "chip"}
              aria-pressed={mineOnly && profileInterests !== null}
              disabled={!profileInterests}
              onClick={() => setMineOnly(true)}
            >
              My interests
            </button>
            <button
              className={!mineOnly || !profileInterests ? "chip active" : "chip"}
              aria-pressed={!mineOnly || profileInterests === null}
              onClick={() => setMineOnly(false)}
            >
              All news
            </button>
          </div>
        </div>
        <div className="news-filter-group">
          <span className="chip-label">Posted by</span>
          <div className="chip-row">
            {sources.map((item) => (
              <button
                key={item}
                className={source === item ? "chip active" : "chip"}
                aria-pressed={source === item}
                onClick={() => setSource(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        <div className="news-filter-group">
          <span className="chip-label">Interest</span>
          <div className="chip-row">
            {(["All interests", ...interests] as const).map((item) => (
              <button
                key={item}
                className={interest === item ? "chip active" : "chip"}
                aria-pressed={interest === item}
                onClick={() => setInterest(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        {(source !== "All posts" || interest !== "All interests") && (
          <button
            className="clear-filters news-clear"
            onClick={() => {
              setSource("All posts")
              setInterest("All interests")
            }}
          >
            Clear filters
          </button>
        )}
      </section>

      <div className="rolling-feed" aria-busy={loading || refreshing}>
        {loading && (
          <div role="status" aria-label="Loading news" className="news-loading">
            {[0, 1, 2].map((index) => (
              <div className="news-skeleton card" key={index} aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="feed-empty news-empty" role="alert">
            <Icon name="news" size={26} />
            <strong>
              {current ? "Could not refresh the feed" : "News is unavailable"}
            </strong>
            <p>{error}</p>
            <button className="edit-path" onClick={refresh}>
              Try again
            </button>
          </div>
        )}

        {!loading && current && (
          <p className="feed-count">
            {visible.length} {visible.length === 1 ? "update" : "updates"}
            {feedInterests ? " for your interests" : " in your feed"}
          </p>
        )}

        {!loading &&
          visible.map((post) => {
            const href = safeNewsUrl(post.url)

            return (
              <article className="news-story card" key={post.id}>
                <div
                  className={`news-avatar source-${post.source.toLowerCase()}`}
                >
                  {post.initials}
                </div>
                <div className="news-story-body">
                  <header className="news-story-head">
                    <div>
                      <strong>{post.author}</strong>
                      <span>{post.byline}</span>
                    </div>
                    <time
                      dateTime={post.publishedAt}
                      title={new Date(post.publishedAt).toLocaleString()}
                    >
                      {formatRelativeTime(post.publishedAt, now)}
                    </time>
                  </header>
                  <span
                    className={`source-label source-${post.source.toLowerCase()}`}
                  >
                    <SourceIcon source={post.source} /> {post.source}
                  </span>
                  <h2>
                    {href ? (
                      <a
                        className="news-title-link"
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {post.title}
                      </a>
                    ) : (
                      post.title
                    )}
                  </h2>
                  {post.rating !== null && (
                    <div
                      className="employee-rating"
                      aria-label={`${post.rating} out of 5 rating`}
                    >
                      <strong>{post.rating}.0</strong>
                      <span>out of 5 · Employee review</span>
                    </div>
                  )}
                  <p>{post.summary}</p>
                  {post.callout && (
                    <div className="news-callout">
                      <Icon name="sparkles" size={15} />
                      {post.callout}
                    </div>
                  )}
                  <div className="news-interest-row">
                    {post.interests.map((item) => (
                      <button key={item} onClick={() => setInterest(item)}>
                        {item}
                      </button>
                    ))}
                  </div>
                  <footer className="news-story-foot">
                    <span>
                      <Icon name="users" size={15} /> {post.reactions} found
                      this useful
                    </span>
                    {href && (
                      <a
                        className="news-read-more"
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Read full article <Icon name="arrow" size={14} />
                      </a>
                    )}
                    <button
                      className={saved.includes(post.id) ? "saved" : ""}
                      onClick={() => toggleSaved(post.id)}
                      aria-pressed={saved.includes(post.id)}
                    >
                      <Icon name="bookmark" size={15} />
                      {saved.includes(post.id) ? "Saved" : "Save"}
                    </button>
                  </footer>
                </div>
              </article>
            )
          })}

        {!loading && current && visible.length === 0 && (
          <div className="feed-empty news-empty">
            <Icon name="news" size={26} />
            {current.items.length === 0 ? (
              <>
                <strong>No news yet</strong>
                <p>
                  {feedInterests
                    ? "Nothing has been posted for your interests yet."
                    : "Nothing has been posted yet. Check back soon."}
                </p>
                {feedInterests && (
                  <button
                    className="edit-path"
                    onClick={() => setMineOnly(false)}
                  >
                    Show all news
                  </button>
                )}
              </>
            ) : (
              <>
                <strong>No updates match these filters</strong>
                <p>Try another interest, source, or search term.</p>
                {filtersActive && (
                  <button
                    className="edit-path"
                    onClick={() => {
                      setSource("All posts")
                      setInterest("All interests")
                    }}
                  >
                    Clear feed filters
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
