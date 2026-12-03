-- DB 관리자에게만 필요한 1회 권한 설정입니다. Prisma migration 역할과 앱 역할을 분리합니다.
-- board_runtime은 비밀번호 없는 권한 그룹입니다. 실제 로그인 역할은 별도로 생성하고
-- GRANT board_runtime TO <실제_앱_로그인_역할>; 을 실행합니다.
-- 기존 public/auth/storage 및 프로젝트 전체 Data API 설정은 변경하지 않습니다.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'board_runtime') THEN
    CREATE ROLE board_runtime NOLOGIN NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END $$;

GRANT USAGE ON SCHEMA board TO board_runtime;
REVOKE ALL ON SCHEMA board FROM PUBLIC;

DO $$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['Member', 'MemberSession', 'AdminIdentity', 'AdminSession', 'Post', 'ModerationEvent', 'ImportBatch', 'RequestLimit']
  LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON board.%I TO board_runtime', table_name);
    EXECUTE format('ALTER TABLE board.%I ENABLE ROW LEVEL SECURITY', table_name);
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'board' AND tablename = table_name AND policyname = 'board_server_access') THEN
      EXECUTE format('CREATE POLICY board_server_access ON board.%I TO board_runtime USING (true) WITH CHECK (true)', table_name);
    END IF;
  END LOOP;
END $$;

-- Prisma CLI 이력은 앱·공개 API에서 접근할 수 없습니다.
DO $$
BEGIN
  IF to_regclass('board._prisma_migrations') IS NOT NULL THEN
    REVOKE ALL ON board._prisma_migrations FROM PUBLIC, board_runtime;
    ALTER TABLE board._prisma_migrations ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;
