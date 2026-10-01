export type OfferSnapshot = {
  productId: string;
  variantId: string;
  sellerId: string;
  locationId: string;
  price: number;
  previousPrice: number | null;
  shippingPrice: number | null;
  currency: 'TRY';
  channel: 'online' | 'store' | 'marketplace';
  inStock: boolean | null;
  warrantyText: string | null;
  campaignText: string | null;
  campaignStartsAt: string | null;
  campaignEndsAt: string | null;
  productUrl: string;
  sourceCheckedAt: string;
  sourceUpdatedAt: string | null;
};

export interface RedisPort {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, options: { ex?: number; px?: number; nx?: boolean }): Promise<boolean>;
  compareAndDelete(key: string, expectedValue: string): Promise<boolean>;
}

export interface OfferRepository {
  find(productId: string, variantId: string, sellerId: string, locationId: string): Promise<OfferSnapshot | null>;
  upsertIfChanged(next: OfferSnapshot): Promise<{ changed: boolean; value: OfferSnapshot }>;
}

export interface SellerProvider {
  fetchOffer(productId: string, variantId: string, sellerId: string, locationId: string): Promise<OfferSnapshot>;
}

export class OfferCacheService {
  constructor(
    private readonly redis: RedisPort,
    private readonly repository: OfferRepository,
    private readonly provider: SellerProvider,
    private readonly ttlSeconds = 300,
    private readonly maxSourceAgeMs = 15 * 60 * 1000,
  ) {}

  private key(productId: string, variantId: string, sellerId: string, locationId: string) {
    return `offer:v2:${locationId}:${sellerId}:${productId}:${variantId}`;
  }

  private isFresh(value: OfferSnapshot) {
    const checkedAt = Date.parse(value.sourceCheckedAt);
    return Number.isFinite(checkedAt) && Date.now() - checkedAt <= this.maxSourceAgeMs;
  }

  async get(productId: string, variantId: string, sellerId: string, locationId: string): Promise<OfferSnapshot | null> {
    const key = this.key(productId, variantId, sellerId, locationId);
    const cached = await this.redis.get(key);
    if (cached) {
      const parsed = JSON.parse(cached) as OfferSnapshot;
      if (this.isFresh(parsed)) return parsed;
    }

    const persisted = await this.repository.find(productId, variantId, sellerId, locationId);
    if (!persisted || !this.isFresh(persisted)) {
      return this.refresh(productId, variantId, sellerId, locationId);
    }

    const jitter = Math.floor(Math.random() * 45);
    await this.redis.set(key, JSON.stringify(persisted), { ex: this.ttlSeconds + jitter });
    return persisted;
  }

  async refresh(productId: string, variantId: string, sellerId: string, locationId: string): Promise<OfferSnapshot> {
    const key = this.key(productId, variantId, sellerId, locationId);
    const lockKey = `lock:${key}`;
    const lockToken = crypto.randomUUID();
    const locked = await this.redis.set(lockKey, lockToken, { nx: true, px: 15_000 });

    if (!locked) {
      // API katmanı bunu 503 + Retry-After olarak map eder; süresi geçmiş fiyatı güncelmiş gibi dönmez.
      throw new Error('Price refresh is already in progress');
    }

    try {
      const incoming = await this.provider.fetchOffer(productId, variantId, sellerId, locationId);
      const result = await this.repository.upsertIfChanged(incoming);

      // Değişiklik yoksa DB yazılmaz; doğrulanmış teklif doğrudan cache'e alınır.
      // Değişiklik varsa repository atomik upsert + fiyat geçmişi kaydı yapar.
      await this.redis.set(key, JSON.stringify(result.value), { ex: this.ttlSeconds });
      return result.value;
    } finally {
      // Kilit süresi dolup başka bir worker kilidi aldıysa onun kilidini silmez.
      await this.redis.compareAndDelete(lockKey, lockToken);
    }
  }
}
