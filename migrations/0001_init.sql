-- 思念计数：每个浏览器凭匿名 Cookie 记一次，与原 Docker 版的 remembrances 表结构一致。
CREATE TABLE IF NOT EXISTS remembrances (
  visitor TEXT PRIMARY KEY
) WITHOUT ROWID;

-- 写信审计：原 Docker 版把记录追加到 submissions.jsonl，这里改为 D1 表。
-- 只保存时间、来源 IP、浏览器标识和检查结果，不保存信件正文。
CREATE TABLE IF NOT EXISTS submissions (
  id         TEXT PRIMARY KEY,
  time       TEXT NOT NULL,
  ip         TEXT,
  user_agent TEXT,
  result     TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS submissions_time ON submissions (time DESC);
