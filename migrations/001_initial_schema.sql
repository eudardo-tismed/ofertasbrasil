-- 001_initial_schema.sql
-- Estrutura relacional completa do @ofertasBrasil25 no PostgreSQL

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Lojas parceiras (Shopee, Mercado Livre, Amazon)
CREATE TABLE IF NOT EXISTS stores (
  id SMALLSERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Categorias de produtos
CREATE TABLE IF NOT EXISTS categories (
  id SMALLSERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Ofertas publicadas
CREATE TABLE IF NOT EXISTS offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  store_id SMALLINT NOT NULL REFERENCES stores(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  category_id SMALLINT NOT NULL REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  price NUMERIC(10, 2) NOT NULL CHECK (price > 0),
  old_price NUMERIC(10, 2) CHECK (old_price IS NULL OR old_price > 0),
  price_note TEXT,
  affiliate_link TEXT NOT NULL UNIQUE,
  instagram_post TEXT NOT NULL,
  product_url TEXT,
  video TEXT,
  posted_at TIMESTAMPTZ NOT NULL,
  seller TEXT,
  rating NUMERIC(2, 1) CHECK (rating IS NULL OR (rating >= 0 AND rating <= 5)),
  reviews INTEGER CHECK (reviews IS NULL OR reviews >= 0),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_offers_posted_at ON offers (posted_at DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_offers_store_active ON offers (store_id, active);
CREATE INDEX IF NOT EXISTS idx_offers_category ON offers (category_id);

-- 4. Fotos das ofertas (1 a 4 por oferta, com suporte a URL externa ou chave no Amazon S3)
CREATE TABLE IF NOT EXISTS offer_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id UUID NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  s3_key TEXT,
  position SMALLINT NOT NULL DEFAULT 0 CHECK (position >= 0 AND position < 10),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_offer_photos_offer_pos ON offer_photos (offer_id, position ASC);

-- 5. Eventos de visualizações e cliques (Analytics)
CREATE TABLE IF NOT EXISTS events (
  id BIGSERIAL PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('view', 'click')),
  offer_id UUID REFERENCES offers(id) ON DELETE SET NULL,
  store_id SMALLINT REFERENCES stores(id) ON DELETE SET NULL,
  source TEXT NOT NULL DEFAULT 'instagram_bio',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_created_at ON events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_type_created ON events (type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_offer_id ON events (offer_id) WHERE offer_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_events_store_id ON events (store_id) WHERE store_id IS NOT NULL;

-- 6. Configurações do perfil público da bio
CREATE TABLE IF NOT EXISTS profile (
  id SMALLINT PRIMARY KEY CHECK (id = 1),
  handle TEXT NOT NULL,
  display_name TEXT NOT NULL,
  bio TEXT NOT NULL,
  badge_text TEXT NOT NULL,
  avatar_url TEXT NOT NULL,
  instagram_connected BOOLEAN NOT NULL DEFAULT TRUE,
  instagram_url TEXT NOT NULL,
  show_ratings BOOLEAN NOT NULL DEFAULT TRUE,
  show_instagram_link BOOLEAN NOT NULL DEFAULT TRUE,
  show_old_price BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Chaves Bearer da API (Mestre)
CREATE TABLE IF NOT EXISTS api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE,
  key_prefix TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_used_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_api_keys_active ON api_keys (active) WHERE active = TRUE;

-- Trigger para manter updated_at sempre atualizado em offers e profile
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_offers_updated_at ON offers;
CREATE TRIGGER trg_offers_updated_at
  BEFORE UPDATE ON offers
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_profile_updated_at ON profile;
CREATE TRIGGER trg_profile_updated_at
  BEFORE UPDATE ON profile
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
