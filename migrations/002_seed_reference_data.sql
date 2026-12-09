-- 002_seed_reference_data.sql
-- Popula lojas, categorias e perfil padrão @ofertasBrasil25

INSERT INTO stores (name, slug) VALUES
  ('Shopee', 'shopee'),
  ('Mercado Livre', 'mercado-livre'),
  ('Amazon', 'amazon')
ON CONFLICT (name) DO NOTHING;

INSERT INTO categories (slug, label) VALUES
  ('sapato_feminino', 'Calçados'),
  ('utensilios_cozinha', 'Cozinha'),
  ('extra', 'Achados')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO profile (
  id, handle, display_name, bio, badge_text, avatar_url,
  instagram_connected, instagram_url, show_ratings, show_instagram_link, show_old_price
) VALUES (
  1,
  '@ofertasBrasil25',
  'Ofertas Brasil 25',
  'Achados e ofertas diárias verificadas com entrega rápida para todo o Brasil.',
  'Catálogo atualizado hoje',
  '/logo-ofertasbrasil25.svg',
  TRUE,
  'https://www.instagram.com/ofertasbrasil25/',
  TRUE,
  TRUE,
  TRUE
)
ON CONFLICT (id) DO NOTHING;
