export type LicenseEdition = 'pro' | 'business';
export type BillingPeriod = 'one_time' | 'month';

export interface LicenseOffer {
	sku: string;
	edition: LicenseEdition;
	currency: string;
	billingPeriod: BillingPeriod;
	amountMinor: number;
}

export interface LicenseQuoteCatalog {
	version: string;
	updatedAt: string;
	offers: LicenseOffer[];
}

const mockCatalog: LicenseQuoteCatalog = {
	version: 'mock-1',
	updatedAt: '2026-07-22T00:00:00.000Z',
	offers: [
		{ sku: 'zpan_pro_license_usd', edition: 'pro', currency: 'USD', billingPeriod: 'one_time', amountMinor: 9900 },
		{ sku: 'zpan_business_license_monthly_usd', edition: 'business', currency: 'USD', billingPeriod: 'month', amountMinor: 2900 },
	],
};

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

function parseCatalog(value: unknown): LicenseQuoteCatalog {
	if (!isRecord(value) || typeof value.version !== 'string' || typeof value.updatedAt !== 'string' || !Array.isArray(value.offers)) {
		throw new Error('The ZPan Cloud pricing response has an invalid catalog shape.');
	}

	const offers = value.offers.map((offer, index): LicenseOffer => {
		if (!isRecord(offer)
			|| typeof offer.sku !== 'string'
			|| (offer.edition !== 'pro' && offer.edition !== 'business')
			|| typeof offer.currency !== 'string'
			|| (offer.billingPeriod !== 'one_time' && offer.billingPeriod !== 'month')
			|| typeof offer.amountMinor !== 'number'
			|| !Number.isInteger(offer.amountMinor)
			|| offer.amountMinor <= 0) {
			throw new Error(`The ZPan Cloud pricing response has an invalid offer at index ${index}.`);
		}

		return {
			sku: offer.sku,
			edition: offer.edition,
			currency: offer.currency.toUpperCase(),
			billingPeriod: offer.billingPeriod,
			amountMinor: offer.amountMinor,
		};
	});

	const uniqueSkus = new Set(offers.map((offer) => offer.sku));
	if (offers.length === 0) throw new Error('The ZPan Cloud pricing response contains no offers.');
	if (uniqueSkus.size !== offers.length) throw new Error('The ZPan Cloud pricing response contains duplicate SKUs.');
	const expectedOffers = [
		{ edition: 'pro', billingPeriod: 'one_time' },
		{ edition: 'business', billingPeriod: 'month' },
	] as const;
	for (const expected of expectedOffers) {
		if (!offers.some((offer) => offer.currency === 'USD'
			&& offer.edition === expected.edition
			&& offer.billingPeriod === expected.billingPeriod)) {
			throw new Error(`The ZPan Cloud pricing response is missing ${expected.edition}/USD/${expected.billingPeriod}.`);
		}
	}

	return { version: value.version, updatedAt: value.updatedAt, offers };
}

export async function getLicenseQuoteCatalog(): Promise<{ catalog: LicenseQuoteCatalog; isMock: boolean }> {
	const source = import.meta.env.PRICING_SOURCE ?? 'cloud';
	if (source === 'mock') return { catalog: parseCatalog(mockCatalog), isMock: true };
	if (source !== 'cloud') throw new Error(`Unsupported PRICING_SOURCE: ${source}`);

	const endpoint = import.meta.env.ZPAN_CLOUD_PRICING_URL ?? 'https://cloud.zpan.space/api/public/pricing/licenses';
	const response = await fetch(endpoint);
	if (!response.ok) throw new Error(`ZPan Cloud pricing request failed with HTTP ${response.status}.`);

	return { catalog: parseCatalog(await response.json()), isMock: false };
}
