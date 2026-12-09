import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";

const DEFAULT_SEED_PHOTOS = {
  "https://meli.la/2kzJoLd": ["/products/tenis-rixxon.jpg"],
  "https://s.shopee.com.br/AUwBzVHjH2": ["/products/carteira-carbono.jpg"],
  "https://s.shopee.com.br/3VmRe5eVso": ["/products/caixa-som-basike.jpg"],
  "https://s.shopee.com.br/4B28IyvhGh": ["/products/kit-cozinha-12.jpg"],
  "https://meli.la/2GFXan9": ["/products/tenis-olimp.jpg"],
  "https://s.shopee.com.br/BVxxYGClU": ["/products/kit-cozinha-19.jpg"],
};

function createPool() {
  const ssl =
    process.env.PGSSLMODE === "require"
      ? { rejectUnauthorized: false }
      : false;

  if (process.env.DATABASE_URL) {
    return new Pool({ connectionString: process.env.DATABASE_URL, ssl });
  }

  return new Pool({
    host: process.env.PGHOST || "127.0.0.1",
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || "ofertasbrasil",
    user: process.env.PGUSER || "postgres",
    password: process.env.PGPASSWORD || "",
    ssl,
  });
}

async function run() {
  const pool = createPool();
  const client = await pool.connect();

  try {
    console.log("Conectado ao PostgreSQL. Verificando tabela schema_migrations...");

    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const migrationsDir = path.join(process.cwd(), "migrations");
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    const { rows: appliedRows } = await client.query(
      "SELECT version FROM schema_migrations"
    );
    const applied = new Set(appliedRows.map((r) => r.version));

    for (const file of files) {
      if (applied.has(file)) {
        console.log(`  [skip] ${file} já aplicada`);
        continue;
      }

      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      console.log(`  [run]  Aplicando ${file}...`);
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query(
          "INSERT INTO schema_migrations (version) VALUES ($1)",
          [file]
        );
        await client.query("COMMIT");
        console.log(`  [ok]   ${file} aplicada com sucesso`);
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      }
    }

    // Seed initial Mestre API key from env if api_keys is empty
    const { rows: keyCountRows } = await client.query(
      "SELECT COUNT(*)::int AS count FROM api_keys"
    );
    if (keyCountRows[0].count === 0 && process.env.MESTRE_API_KEY) {
      const rawKey = process.env.MESTRE_API_KEY.trim();
      if (rawKey.length >= 8) {
        const hash = crypto.createHash("sha256").update(rawKey).digest("hex");
        const prefix = `${rawKey.slice(0, 10)}...${rawKey.slice(-4)}`;
        await client.query(
          `INSERT INTO api_keys (name, key_hash, key_prefix, active)
           VALUES ($1, $2, $3, TRUE)
           ON CONFLICT (key_hash) DO NOTHING`,
          ["Mestre (Chave inicial .env)", hash, prefix]
        );
        console.log("  [seed] Chave inicial do Mestre registrada em api_keys.");
      }
    }

    // Seed 6 offers from EspecificacaoTecnica/Ofertas para importar.json if offers is empty
    const { rows: offerCountRows } = await client.query(
      "SELECT COUNT(*)::int AS count FROM offers"
    );
    if (offerCountRows[0].count === 0) {
      const seedPath = path.join(
        process.cwd(),
        "EspecificacaoTecnica",
        "Ofertas para importar.json"
      );
      if (fs.existsSync(seedPath)) {
        const parsed = JSON.parse(fs.readFileSync(seedPath, "utf8"));
        const offers = Array.isArray(parsed.offers) ? parsed.offers : [];

        for (const item of offers) {
          const { rows: storeRows } = await client.query(
            "SELECT id FROM stores WHERE name = $1",
            [item.store]
          );
          const { rows: catRows } = await client.query(
            "SELECT id FROM categories WHERE slug = $1",
            [item.category || "extra"]
          );
          if (!storeRows[0] || !catRows[0]) continue;

          const { rows: inserted } = await client.query(
            `INSERT INTO offers (
              name, store_id, category_id, price, old_price, price_note,
              affiliate_link, instagram_post, product_url, video,
              posted_at, seller, rating, reviews, active
            ) VALUES (
              $1, $2, $3, $4, $5, $6,
              $7, $8, $9, $10,
              $11, $12, $13, $14, TRUE
            )
            ON CONFLICT (affiliate_link) DO NOTHING
            RETURNING id`,
            [
              item.name,
              storeRows[0].id,
              catRows[0].id,
              item.price,
              item.old_price ?? null,
              item.price_note ?? null,
              item.affiliate_link,
              item.instagram_post,
              item.product_url ?? null,
              item.video ?? null,
              item.posted_at,
              item.seller ?? null,
              item.rating ?? null,
              item.reviews ?? null,
            ]
          );

          if (inserted[0]) {
            const offerId = inserted[0].id;
            const photos =
              Array.isArray(item.photos) && item.photos.length > 0
                ? item.photos
                : DEFAULT_SEED_PHOTOS[item.affiliate_link] || [];

            for (let i = 0; i < photos.length; i++) {
              await client.query(
                `INSERT INTO offer_photos (offer_id, url, position)
                 VALUES ($1, $2, $3)`,
                [offerId, photos[i], i]
              );
            }
          }
        }
        console.log(`  [seed] ${offers.length} ofertas iniciais importadas.`);
      }
    }

    console.log("Migrações concluídas com sucesso!");
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch((err) => {
  console.error("Erro ao executar migrações:", err);
  process.exit(1);
});
