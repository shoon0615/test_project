CREATE TABLE board."RequestLimit" (
  key VARCHAR(128) NOT NULL PRIMARY KEY,
  attempts INTEGER NOT NULL,
  "expiresAt" TIMESTAMPTZ(3) NOT NULL
);
CREATE INDEX "RequestLimit_expiresAt_idx" ON board."RequestLimit"("expiresAt");
ALTER TABLE board."RequestLimit" ENABLE ROW LEVEL SECURITY;

-- 기존 운영 역할이 있으면 새 테이블만 허용합니다. 새 테스트 DB는 runtime-permissions.sql에서 설정합니다.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'board_runtime') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON board."RequestLimit" TO board_runtime;
    CREATE POLICY board_server_access ON board."RequestLimit" TO board_runtime USING (true) WITH CHECK (true);
  END IF;
END $$;
