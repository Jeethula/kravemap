-- KraveMap PostgreSQL Extensions & Geographic/Search Indexes
-- Safe to run on both PostGIS-enabled hosts (Neon, Supabase) and standard PostgreSQL 14+.

-- 1. Enable pg_trgm for typo-tolerant dish, spot, and username search
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_trgm;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pg_trgm extension not available, skipping trigram indexes';
END $$;

-- 2. Enable PostGIS when available (Neon / Supabase / RDS)
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS postgis;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'postgis extension not available, using bounding-box + Haversine fallback';
END $$;

-- 3. Add PostGIS geography column + GIST index if PostGIS is installed
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'postgis') THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'FoodSpot' AND column_name = 'geog'
    ) THEN
      ALTER TABLE "FoodSpot"
        ADD COLUMN "geog" geography(Point, 4326)
        GENERATED ALWAYS AS (
          ST_SetSRID(ST_MakePoint("longitude", "latitude"), 4326)::geography
        ) STORED;
      CREATE INDEX IF NOT EXISTS "FoodSpot_geog_gist_idx" ON "FoodSpot" USING GIST ("geog");
    END IF;
  END IF;
END $$;

-- 4. Trigram GIN indexes for partial & spelling-variation search
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm') THEN
    CREATE INDEX IF NOT EXISTS "FoodSpot_normalizedName_trgm_idx"
      ON "FoodSpot" USING GIN ("normalizedName" gin_trgm_ops);
    CREATE INDEX IF NOT EXISTS "Dish_normalizedName_trgm_idx"
      ON "Dish" USING GIN ("normalizedName" gin_trgm_ops);
    CREATE INDEX IF NOT EXISTS "UserProfile_username_trgm_idx"
      ON "UserProfile" USING GIN ("username" gin_trgm_ops);
  END IF;
END $$;
