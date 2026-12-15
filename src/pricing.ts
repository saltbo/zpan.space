export interface LicenseOffer {
	sku: string;
	edition: string;
	currency: string;
	billingPeriod: string;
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
	],
};

export function isUsdProLicense(offer: LicenseOffer): boolean {
	return offer.edition === 'pro' && offer.currency === 'USD' && offer.billingPeriod === 'one_time';
}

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
			|| typeof offer.edition !== 'string'
			|| typeof offer.currency !== 'string'
			|| typeof offer.billingPeriod !== 'string'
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
	if (!offers.some(isUsdProLicense)) {
		throw new Error('The ZPan Cloud pricing response is missing pro/USD/one_time.');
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
