<img src="docs/portfolio-cover.webp" alt="Concept illustration for Alıyoo" width="180" align="right" />

# Alıyoo

Compare offers across groceries, electronics and home appliances, then continue to the retailer that fits your needs.

**TypeScript · HTML · esbuild · Worker runtime**

<br clear="all" />

## Product

Alıyoo brings product and seller offers into a single comparison experience. Its model distinguishes product variants, sales channels and locations so comparisons can carry the context behind a price.

- A Turkish-language catalogue and comparison interface.
- Seller links that take shoppers to the source offer.
- A TypeScript service for offer caching and refresh coordination.
- A bundled Worker entry point with an artifact validation script.

## Repository guide

| Path | Responsibility |
| --- | --- |
| [site/](site/) | Web interface, brand assets and app manifest |
| [worker/index.ts](worker/index.ts) | Worker entry point |
| [backend/price-cache-service.ts](backend/price-cache-service.ts) | Offer cache service |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Product, variant, offer and price-history design |
| [docs/BRAND.md](docs/BRAND.md) | Brand guidelines |

## Local development

Install a current Node.js LTS release and npm, then run from the repository root.

```sh
git clone https://github.com/cgtygrss/aliyoo.git
cd aliyoo
npm ci
npm run build
npm run validate
```

The build bundles `worker/index.ts` into `dist/server/index.js` and copies the hosting descriptor. To inspect the static interface independently, serve `site/` with a local HTTP server.

```sh
python3 -m http.server 8080 --directory site
```

Open `http://localhost:8080`. The architecture document describes the wider data platform, while the repository contains the website, Worker entry point and cache service.
