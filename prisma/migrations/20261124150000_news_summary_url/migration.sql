-- News feed: card summary text and a link to the full article/source.
ALTER TABLE "news_posts" ADD COLUMN "summary" TEXT;
ALTER TABLE "news_posts" ADD COLUMN "url" TEXT;

CREATE UNIQUE INDEX "news_posts_url_key" ON "news_posts"("url");
