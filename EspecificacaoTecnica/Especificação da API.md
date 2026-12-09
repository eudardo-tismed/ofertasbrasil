# API Ofertas Brasil — especificação para o app do Edu

**Projeto:** @ofertasbrasil25 — gerenciador de links "Ofertas de hoje"
**Data:** 8 de dezembro de 2026
**Quem consome:** Mestre (assistente do Edu). A cada post publicado no Instagram (feed + Story), o Mestre envia a oferta para a API e ela entra no topo da página. O link da bio aponta para o app e nunca mais muda.

## Visão geral

- A página pública lista as ofertas, da mais recente para a mais antiga, com filtro por loja (Shopee / Mercado Livre / Amazon).
- Cada card tem: foto(s) original(is) do anúncio, nome, preço, preço antigo (quando confirmado), loja, avaliação, botão com o link de afiliado exato e link "Ver o post no Instagram".
- O Mestre nunca inventa preço, desconto, avaliação ou quantidade vendida — só envia o que foi verificado no anúncio antes de publicar.
- Vídeo do anúncio: quando existir e for baixável, vai no carrossel do post no Instagram. Na API, o campo `video` é a URL do mp4 (ou `null` quando não há vídeo baixável).

## Autenticação

- `Authorization: Bearer <chave>` em todas as chamadas de escrita (`POST`, `DELETE`).
- `GET /api/offers` é público (a página precisa ler sem chave).
- A chave é combinada fora do chat, por formulário seguro. Nunca vai no chat, na URL nem no código do front-end.
- Sugestão: uma chave só para o Mestre, com possibilidade de revogar e gerar outra sem derrubar a página.

## Endpoints

### `POST /api/offers` — cadastrar uma oferta

Cria a oferta e a coloca no topo da lista (ordenação por `posted_at`, decrescente).

**Headers**

```
Authorization: Bearer <chave>
Content-Type: application/json
```

**Body**

| Campo | Tipo | Obrigatório | Regras |
|---|---|---|---|
| `name` | string | sim | Nome exato do produto, como no anúncio |
| `store` | string | sim | `Shopee`, `Mercado Livre` ou `Amazon` |
| `price` | number | sim | Preço verificado, em reais. Ex.: `56.61` (nunca string com "R$") |
| `old_price` | number \| null | não | Preço riscado, só quando exibido no anúncio. `null` quando não houver (ex.: Basike) |
| `price_note` | string \| null | não | Observação curta do preço, ex.: `"no Pix"` |
| `affiliate_link` | string (URL) | sim | Link de afiliado exato enviado pelo Edu. **Chave de deduplicação:** se já existir uma oferta com o mesmo `affiliate_link`, responder `409` (ou atualizar a existente — escolher um comportamento e manter) |
| `instagram_post` | string (URL) | sim | URL do post no feed, ex.: `https://www.instagram.com/p/Dgs6LUEFQT8/` |
| `product_url` | string (URL) | não | URL do anúncio original (Shopee/ML). Útil para conferir e baixar as fotos de novo |
| `photos` | string[] (URLs) | sim | 1 a 4 URLs de fotos originais do anúncio, na ordem do carrossel. Sem imagem gerada |
| `video` | string (URL) \| null | não | URL do mp4 do vídeo do anúncio, quando houver. `null` quando não houver vídeo baixável |
| `posted_at` | string (ISO 8601 com fuso) | sim | Data/hora da publicação. Ex.: `"2026-12-08T15:00:00-03:00"` |
| `category` | string | não | `sapato_feminino`, `utensilios_cozinha` ou `extra` |
| `seller` | string \| null | não | Nome do vendedor/loja no marketplace |
| `rating` | number \| null | não | Avaliação verificada, ex.: `4.7`. `null` se não houver |
| `reviews` | integer \| null | não | Quantidade de avaliações, ex.: `746`. `null` se não exibida |

**Exemplo — o post da tarde de hoje (Rixxon)**

```json
{
  "name": "Tênis Feminino Rixxon",
  "store": "Mercado Livre",
  "price": 56.61,
  "old_price": 69.90,
  "price_note": null,
  "affiliate_link": "https://meli.la/2kzJoLd",
  "instagram_post": "https://www.instagram.com/p/Dgs6LUEFQT8/",
  "product_url": "https://www.mercadolivre.com.br/router/pv/fb/i/MLB3261318653",
  "photos": ["https://...foto1...", "https://...foto2...", "https://...foto3..."],
  "video": null,
  "posted_at": "2026-12-08T17:54:00-03:00",
  "category": "sapato_feminino",
  "seller": null,
  "rating": 4.7,
  "reviews": 746
}
```

**Respostas**

- `201` — criada. Retorna a oferta com `id` gerado pelo servidor.
- `400` — campo obrigatório faltando, preço inválido ou URL malformada. Retornar qual campo falhou.
- `401` — chave ausente ou inválida.
- `409` — `affiliate_link` já cadastrado (se optar por bloquear duplicata).

### `GET /api/offers` — listar ofertas

Público, sem chave. Retorna as ofertas ordenadas por `posted_at` decrescente (a mais recente primeiro).

- Query opcional: `?store=Shopee` ou `?store=Mercado Livre` (o filtro da página).
- Query opcional: `?limit=20` (sugestão de padrão: 20 por página).
- Resposta: `{ "offers": [ ... ] }` com os mesmos campos do `POST`, mais `id`.

### `DELETE /api/offers/:id` — remover uma oferta

Com chave. Usar quando uma oferta sair do ar ou o link quebrar. Sugestão: em vez de apagar, marcar como inativa — mas apagar também atende.

## Sobre as fotos (decisão a tomar)

As fotos originais dos anúncios hoje estão guardadas com o Mestre, em arquivos locais (ver `offers-seed.json`, campo `photos_local`). Na hora de ligar a API, há duas opções — me diz qual você prefere:

1. **Mestre envia as URLs das fotos originais do anúncio** — o app só exibe. Simples, mas Shopee/ML às vezes trocam essas URLs.
2. **Mestre envia os arquivos** — o app faz upload e hospeda. Mais trabalho agora, mas o link nunca quebra.

Enquanto isso, o `offers-seed.json` que acompanha este documento já traz as 6 ofertas publicadas até hoje (7 e 8/12), com todos os campos verificados, para você importar de uma vez e a página já nascer completa.

## Fluxo combinado (Mestre + app)

1. Edu envia o link de afiliado → Mestre verifica o produto, preço e fotos no anúncio.
2. Mestre publica feed + Story no @ofertasbrasil25 e confere os dois de volta.
3. Mestre chama `POST /api/offers` com os dados da oferta publicada.
4. A oferta aparece no topo da página. O link da bio não muda nunca.

## Checklist para colocar no ar

- [ ] App publicado com página pública (a que vai na bio).
- [ ] `POST /api/offers` e `GET /api/offers` funcionando.
- [ ] Importar o `offers-seed.json` (6 ofertas).
- [ ] Me passar: URL pública da página, URL base da API e a chave (por formulário seguro).
- [ ] Mestre testa: cadastra uma oferta de teste, confere na página, apaga a de teste.
- [ ] Mestre troca o link da bio do @ofertasbrasil25 para a página nova e confere no perfil.
- [ ] Cancelar a tentativa de publicar a página estática antiga ("Ofertas de hoje"), que vira desnecessária.

## As 6 ofertas já publicadas (resumo)

| Produto | Loja | Preço | Post |
|---|---|---|---|
| Tênis Feminino Rixxon | Mercado Livre | R$ 56,61 (de R$ 69,90) | https://www.instagram.com/p/Dgs6LUEFQT8/ |
| Carteira Masculina Fibra de Carbono | Shopee | R$ 14,99 (de R$ 26,88) | https://www.instagram.com/p/DgsiNpsD5u0/ |
| Caixa de Som Bluetooth Basike 200W | Shopee | R$ 643,08 no Pix | https://www.instagram.com/p/DgshQ3cj1au/ |
| Kit Cozinha 12 Peças Silicone | Shopee | R$ 36,98 (de R$ 67,96) | https://www.instagram.com/p/DgsSkGgDvon/ |
| Tênis Feminino Olimp | Mercado Livre | R$ 97,00 (de R$ 294,90) | https://www.instagram.com/p/Dgp7fykD2pR/ |
| Kit Utensílios 19 Peças Silicone | Shopee | R$ 65,69 (de R$ 189,00) | https://www.instagram.com/p/Dgpu-eljh3x/ |

Detalhes completos, links de afiliado e fotos locais no `offers-seed.json`.
