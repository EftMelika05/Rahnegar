-- DANGER: This removes EVERYTHING inside the public schema of the currently
-- selected database: tables, views, sequences, functions, types and other objects.
-- It does NOT drop the database itself or objects in other schemas.
-- Run only after selecting rahnegar_db in pgAdmin and confirming you have a backup.

BEGIN;

DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public AUTHORIZATION postgres;

GRANT ALL ON SCHEMA public TO postgres;
GRANT USAGE ON SCHEMA public TO PUBLIC;

COMMIT;
