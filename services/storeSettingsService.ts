import apiClient from './apiClient';
import publicApiClient from './publicApiClient';

export type SalesTaxSettings = {
  salesTaxRate: number;
  salesTaxPercent: number;
};

export type CurrencySettings = {
  enabledRegions: string[];
  defaultRegion: string;
  availableRegions: string[];
};

export type WhatsAppSettings = {
  enabled: boolean;
  provider: string;
  phoneNumberId: string;
  businessPhone: string;
  defaultCountry: string;
  verifyTokenSet: boolean;
  accessTokenSet: boolean;
  appSecretSet: boolean;
  webhookPath: string;
};

export type UpdateWhatsAppSettings = {
  enabled: boolean;
  phoneNumberId: string;
  businessPhone: string;
  defaultCountry: string;
  verifyToken?: string;
  accessToken?: string;
  appSecret?: string;
};

export type WhatsAppSimulateResult = {
  phone: string;
  state: string;
  replies: string[];
};

export type MetaMessagingSettings = {
  facebookEnabled: boolean;
  instagramEnabled: boolean;
  pageId: string;
  instagramAccountId: string;
  pageAccessTokenSet: boolean;
  verifyTokenSet: boolean;
  appSecretSet: boolean;
  webhookPath: string;
  pageUsername: string;
  instagramUsername: string;
};

export type UpdateMetaMessagingSettings = {
  facebookEnabled: boolean;
  instagramEnabled: boolean;
  pageId: string;
  instagramAccountId: string;
  pageAccessToken?: string;
  verifyToken?: string;
  appSecret?: string;
  pageUsername?: string;
  instagramUsername?: string;
};

export type ChatOrderChannelPublic = {
  enabled: boolean;
  label: string;
  href: string | null;
};

export type ChatOrderChannels = {
  greeting: string;
  whatsapp: ChatOrderChannelPublic;
  facebook: ChatOrderChannelPublic;
  instagram: ChatOrderChannelPublic;
};

export type MarketplaceShopLink = {
  id: string;
  label: string;
  href: string;
  customUrl: boolean;
};

export type MarketplaceShopLinks = {
  shops: MarketplaceShopLink[];
};

export type UpdateMarketplaceShopLinks = {
  amazonUrl: string;
  flipkartUrl: string;
  zeptoUrl: string;
  meeshoUrl: string;
};

export type ShippingSettings = {
  standardUsd: number;
  internationalUsd: number;
  freeShippingThresholdUsd?: number;
};

export type StorefrontSettings = {
  homeDiscoveryEnabled: boolean;
  helpComposerEnabled: boolean;
  helpComposerHeadline: string;
  helpComposerPlaceholder: string;
  helpComposerCamera: boolean;
  helpComposerMic: boolean;
  helpComposerOnHome: boolean;
  helpComposerOnHelp: boolean;
  helpComposerOnContact: boolean;
  helpComposerOnChatbot: boolean;
  codEnabled: boolean;
  cardEnabled: boolean;
  activePaymentProvider: string | null;
  paymentProviderDisplayName: string | null;
  onlineCheckoutLabel: string | null;
  onlineCheckoutDescription: string | null;
  acceptedPaymentInstruments: string[];
  freeShippingThresholdUsd?: number;
  homeHeadline: string;
  homeSubhead: string;
  homeShowCategories: boolean;
  homeShowDeals: boolean;
  homeShowFeatured: boolean;
  homeShowBundles: boolean;
  homeShowRecentlyViewed: boolean;
  footerCtaEnabled: boolean;
  footerCtaHeadline: string;
  footerCtaSubhead: string;
  footerCtaButtonLabel: string;
  footerCtaButtonHref: string;
  footerAbout: string;
  footerShowProducts: boolean;
  footerShowPricing: boolean;
  footerShowAbout: boolean;
  footerShowCart: boolean;
  footerShowHelp: boolean;
  footerShowContact: boolean;
  footerShowTerms: boolean;
  footerShowPrivacy: boolean;
  footerShowConnect: boolean;
};

export type UpdateStorefrontSettings = Omit<
  StorefrontSettings,
  | 'cardEnabled'
  | 'activePaymentProvider'
  | 'paymentProviderDisplayName'
  | 'onlineCheckoutLabel'
  | 'onlineCheckoutDescription'
  | 'acceptedPaymentInstruments'
> & {
  /** Kept for PUT body shape; server ignores and re-enriches from gateway. */
  cardEnabled?: boolean;
  activePaymentProvider?: string | null;
  paymentProviderDisplayName?: string | null;
  onlineCheckoutLabel?: string | null;
  onlineCheckoutDescription?: string | null;
  acceptedPaymentInstruments?: string[];
};

/** Unloaded / failed state — never invent enabled payment or layout flags. */
export const emptyStorefront: StorefrontSettings = {
  homeDiscoveryEnabled: false,
  helpComposerEnabled: false,
  helpComposerHeadline: '',
  helpComposerPlaceholder: '',
  helpComposerCamera: false,
  helpComposerMic: false,
  helpComposerOnHome: false,
  helpComposerOnHelp: false,
  helpComposerOnContact: false,
  helpComposerOnChatbot: false,
  codEnabled: false,
  cardEnabled: false,
  activePaymentProvider: null,
  paymentProviderDisplayName: null,
  onlineCheckoutLabel: null,
  onlineCheckoutDescription: null,
  acceptedPaymentInstruments: [],
  freeShippingThresholdUsd: 75,
  homeHeadline: '',
  homeSubhead: '',
  homeShowCategories: true,
  homeShowDeals: true,
  homeShowFeatured: true,
  homeShowBundles: true,
  homeShowRecentlyViewed: true,
  footerCtaEnabled: true,
  footerCtaHeadline: '',
  footerCtaSubhead: '',
  footerCtaButtonLabel: '',
  footerCtaButtonHref: '',
  footerAbout: '',
  footerShowProducts: true,
  footerShowPricing: false,
  footerShowAbout: true,
  footerShowCart: true,
  footerShowHelp: true,
  footerShowContact: true,
  footerShowTerms: true,
  footerShowPrivacy: true,
  footerShowConnect: true,
};

function requireBool(a: unknown, b: unknown, field: string): boolean {
  const v = a ?? b;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') {
    const lower = v.toLowerCase();
    if (lower === 'true' || lower === '1' || lower === 'yes') return true;
    if (lower === 'false' || lower === '0' || lower === 'no') return false;
  }
  throw new Error(`Storefront setting "${field}" missing from API response.`);
}

function requireString(a: unknown, b: unknown, field: string): string {
  const v = a ?? b;
  if (typeof v === 'string') return v.trim();
  throw new Error(`Storefront setting "${field}" missing from API response.`);
}

function optionalString(a: unknown, b: unknown): string | null {
  const v = a ?? b;
  if (v == null || v === '') return null;
  if (typeof v === 'string') return v.trim() || null;
  throw new Error('Invalid optional string in storefront settings.');
}

function requireStringList(a: unknown, b: unknown, field: string): string[] {
  const v = a ?? b;
  if (v == null) return [];
  if (!Array.isArray(v)) {
    throw new Error(`Storefront setting "${field}" must be an array.`);
  }
  return v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map((x) => x.trim());
}

/** Map API payload only — no client-side mock fallbacks. */
function normalizeStorefront(raw: unknown): StorefrontSettings {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Storefront settings response was empty.');
  }
  const r = raw as Record<string, unknown>;

  return {
    homeDiscoveryEnabled: requireBool(r.homeDiscoveryEnabled, r.HomeDiscoveryEnabled, 'homeDiscoveryEnabled'),
    helpComposerEnabled: requireBool(r.helpComposerEnabled, r.HelpComposerEnabled, 'helpComposerEnabled'),
    helpComposerHeadline: requireString(r.helpComposerHeadline, r.HelpComposerHeadline, 'helpComposerHeadline'),
    helpComposerPlaceholder: requireString(
      r.helpComposerPlaceholder,
      r.HelpComposerPlaceholder,
      'helpComposerPlaceholder'
    ),
    helpComposerCamera: requireBool(r.helpComposerCamera, r.HelpComposerCamera, 'helpComposerCamera'),
    helpComposerMic: requireBool(r.helpComposerMic, r.HelpComposerMic, 'helpComposerMic'),
    helpComposerOnHome: requireBool(r.helpComposerOnHome, r.HelpComposerOnHome, 'helpComposerOnHome'),
    helpComposerOnHelp: requireBool(r.helpComposerOnHelp, r.HelpComposerOnHelp, 'helpComposerOnHelp'),
    helpComposerOnContact: requireBool(r.helpComposerOnContact, r.HelpComposerOnContact, 'helpComposerOnContact'),
    helpComposerOnChatbot: requireBool(r.helpComposerOnChatbot, r.HelpComposerOnChatbot, 'helpComposerOnChatbot'),
    codEnabled: requireBool(r.codEnabled, r.CodEnabled, 'codEnabled'),
    cardEnabled: requireBool(r.cardEnabled, r.CardEnabled, 'cardEnabled'),
    activePaymentProvider: optionalString(r.activePaymentProvider, r.ActivePaymentProvider),
    paymentProviderDisplayName: optionalString(r.paymentProviderDisplayName, r.PaymentProviderDisplayName),
    onlineCheckoutLabel: optionalString(r.onlineCheckoutLabel, r.OnlineCheckoutLabel),
    onlineCheckoutDescription: optionalString(r.onlineCheckoutDescription, r.OnlineCheckoutDescription),
    acceptedPaymentInstruments: requireStringList(
      r.acceptedPaymentInstruments,
      r.AcceptedPaymentInstruments,
      'acceptedPaymentInstruments'
    ),
    freeShippingThresholdUsd:
      typeof (r.freeShippingThresholdUsd ?? r.FreeShippingThresholdUsd) === 'number'
        ? Number(r.freeShippingThresholdUsd ?? r.FreeShippingThresholdUsd)
        : 75,
    homeHeadline: typeof (r.homeHeadline ?? r.HomeHeadline) === 'string'
      ? String(r.homeHeadline ?? r.HomeHeadline).trim()
      : '',
    homeSubhead: typeof (r.homeSubhead ?? r.HomeSubhead) === 'string'
      ? String(r.homeSubhead ?? r.HomeSubhead).trim()
      : '',
    homeShowCategories: optionalBoolDefaultTrue(r.homeShowCategories, r.HomeShowCategories),
    homeShowDeals: optionalBoolDefaultTrue(r.homeShowDeals, r.HomeShowDeals),
    homeShowFeatured: optionalBoolDefaultTrue(r.homeShowFeatured, r.HomeShowFeatured),
    homeShowBundles: optionalBoolDefaultTrue(r.homeShowBundles, r.HomeShowBundles),
    homeShowRecentlyViewed: optionalBoolDefaultTrue(
      r.homeShowRecentlyViewed,
      r.HomeShowRecentlyViewed
    ),
    footerCtaEnabled: optionalBoolDefaultTrue(r.footerCtaEnabled, r.FooterCtaEnabled),
    footerCtaHeadline: optionalTrimmedString(r.footerCtaHeadline, r.FooterCtaHeadline),
    footerCtaSubhead: optionalTrimmedString(r.footerCtaSubhead, r.FooterCtaSubhead),
    footerCtaButtonLabel: optionalTrimmedString(r.footerCtaButtonLabel, r.FooterCtaButtonLabel),
    footerCtaButtonHref: optionalTrimmedString(r.footerCtaButtonHref, r.FooterCtaButtonHref),
    footerAbout: optionalTrimmedString(r.footerAbout, r.FooterAbout),
    footerShowProducts: optionalBoolDefaultTrue(r.footerShowProducts, r.FooterShowProducts),
    footerShowPricing: optionalBoolDefaultFalse(r.footerShowPricing, r.FooterShowPricing),
    footerShowAbout: optionalBoolDefaultTrue(r.footerShowAbout, r.FooterShowAbout),
    footerShowCart: optionalBoolDefaultTrue(r.footerShowCart, r.FooterShowCart),
    footerShowHelp: optionalBoolDefaultTrue(r.footerShowHelp, r.FooterShowHelp),
    footerShowContact: optionalBoolDefaultTrue(r.footerShowContact, r.FooterShowContact),
    footerShowTerms: optionalBoolDefaultTrue(r.footerShowTerms, r.FooterShowTerms),
    footerShowPrivacy: optionalBoolDefaultTrue(r.footerShowPrivacy, r.FooterShowPrivacy),
    footerShowConnect: optionalBoolDefaultTrue(r.footerShowConnect, r.FooterShowConnect),
  };
}

function optionalTrimmedString(a: unknown, b: unknown): string {
  const v = a ?? b;
  if (v == null) return '';
  if (typeof v === 'string') return v.trim();
  return '';
}

function optionalBoolDefaultTrue(a: unknown, b: unknown): boolean {
  const v = a ?? b;
  if (v == null) return true;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') {
    const lower = v.toLowerCase();
    if (lower === 'true' || lower === '1' || lower === 'yes') return true;
    if (lower === 'false' || lower === '0' || lower === 'no') return false;
  }
  return true;
}

function optionalBoolDefaultFalse(a: unknown, b: unknown): boolean {
  const v = a ?? b;
  if (v == null) return false;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') {
    const lower = v.toLowerCase();
    if (lower === 'true' || lower === '1' || lower === 'yes') return true;
    if (lower === 'false' || lower === '0' || lower === 'no') return false;
  }
  return false;
}

/** Dedupe concurrent GETs — product grids used to fire one request per PriceWithTaxNote. */
let salesTaxInFlight: Promise<SalesTaxSettings> | null = null;
let salesTaxCached: { value: SalesTaxSettings; at: number } | null = null;
const SALES_TAX_TTL_MS = 5 * 60 * 1000;

/** Keep last storefront settings across client navigations (Layout remounts per page). */
let storefrontCached: StorefrontSettings | null = null;
let storefrontInFlight: Promise<StorefrontSettings> | null = null;
const STOREFRONT_TTL_MS = 5 * 60 * 1000;
let storefrontCachedAt = 0;

export const storeSettingsService = {
  async getCurrency(): Promise<CurrencySettings> {
    const { data } = await publicApiClient.get<CurrencySettings>('/store-settings/currency');
    return data;
  },

  async updateCurrency(enabledRegions: string[], defaultRegion: string): Promise<CurrencySettings> {
    const { data } = await apiClient.put<CurrencySettings>('/store-settings/currency', {
      enabledRegions,
      defaultRegion,
    });
    return data;
  },

  async getSalesTax(): Promise<SalesTaxSettings> {
    if (salesTaxCached && Date.now() - salesTaxCached.at < SALES_TAX_TTL_MS) {
      return salesTaxCached.value;
    }
    if (salesTaxInFlight) {
      return salesTaxInFlight;
    }
    salesTaxInFlight = publicApiClient
      .get<SalesTaxSettings>('/store-settings/sales-tax')
      .then(({ data }) => {
        salesTaxCached = { value: data, at: Date.now() };
        salesTaxInFlight = null;
        return data;
      })
      .catch((err) => {
        salesTaxInFlight = null;
        throw err;
      });
    return salesTaxInFlight;
  },

  async updateSalesTax(salesTaxPercent: number): Promise<SalesTaxSettings> {
    const { data } = await apiClient.put<SalesTaxSettings>('/store-settings/sales-tax', {
      salesTaxPercent,
    });
    salesTaxCached = { value: data, at: Date.now() };
    salesTaxInFlight = null;
    return data;
  },

  async getShipping(): Promise<ShippingSettings> {
    const { data } = await publicApiClient.get<ShippingSettings>('/store-settings/shipping');
    return data;
  },

  async updateShipping(standardUsd: number, internationalUsd: number): Promise<ShippingSettings> {
    const { data } = await apiClient.put<ShippingSettings>('/store-settings/shipping', {
      standardUsd,
      internationalUsd,
    });
    return data;
  },

  async updateFreeShippingThreshold(freeShippingThresholdUsd: number): Promise<{ freeShippingThresholdUsd: number }> {
    const { data } = await apiClient.put<{ freeShippingThresholdUsd: number }>(
      '/store-settings/free-shipping-threshold',
      { freeShippingThresholdUsd }
    );
    return data;
  },

  /** Sync snapshot for initial React state — avoids classic-hero flash on client navigations. */
  peekStorefront(): StorefrontSettings | null {
    if (storefrontCached && Date.now() - storefrontCachedAt < STOREFRONT_TTL_MS) {
      return storefrontCached;
    }
    return null;
  },

  async getStorefront(): Promise<StorefrontSettings> {
    const peeked = storeSettingsService.peekStorefront();
    if (peeked) return peeked;
    if (storefrontInFlight) return storefrontInFlight;

    storefrontInFlight = publicApiClient
      .get('/store-settings/storefront')
      .then(({ data }) => {
        const normalized = normalizeStorefront(data);
        storefrontCached = normalized;
        storefrontCachedAt = Date.now();
        storefrontInFlight = null;
        return normalized;
      })
      .catch((err) => {
        storefrontInFlight = null;
        throw err;
      });

    return storefrontInFlight;
  },

  async updateStorefront(settings: UpdateStorefrontSettings): Promise<StorefrontSettings> {
    const { data } = await apiClient.put('/store-settings/storefront', settings);
    const normalized = normalizeStorefront(data);
    storefrontCached = normalized;
    storefrontCachedAt = Date.now();
    storefrontInFlight = null;
    return normalized;
  },

  async getMarketplaces(): Promise<MarketplaceShopLinks> {
    const { data } = await publicApiClient.get<MarketplaceShopLinks>('/store-settings/marketplaces');
    return {
      shops: Array.isArray(data?.shops) ? data.shops.filter((shop) => shop?.href && shop?.label) : [],
    };
  },

  async getMarketplaceSettings(): Promise<MarketplaceShopLinks> {
    const { data } = await apiClient.get<MarketplaceShopLinks>('/store-settings/marketplaces');
    return {
      shops: Array.isArray(data?.shops) ? data.shops : [],
    };
  },

  async updateMarketplaces(settings: UpdateMarketplaceShopLinks): Promise<MarketplaceShopLinks> {
    const { data } = await apiClient.put<MarketplaceShopLinks>('/store-settings/marketplaces', settings);
    return {
      shops: Array.isArray(data?.shops) ? data.shops : [],
    };
  },

  async getOrderChannels(): Promise<ChatOrderChannels> {
    const { data } = await publicApiClient.get<ChatOrderChannels & { whatsApp?: ChatOrderChannelPublic }>(
      '/whatsapp/order-channels'
    );
    return {
      greeting: data.greeting,
      whatsapp: data.whatsapp || data.whatsApp || { enabled: false, label: 'WhatsApp', href: null },
      facebook: data.facebook || { enabled: false, label: 'Facebook', href: null },
      instagram: data.instagram || { enabled: false, label: 'Instagram', href: null },
    };
  },

  async sendOrderChat(
    channel: 'whatsapp' | 'messenger' | 'instagram',
    from: string,
    text: string,
    name?: string
  ): Promise<WhatsAppSimulateResult> {
    const { data } = await publicApiClient.post<WhatsAppSimulateResult>('/whatsapp/order-chat', {
      channel,
      from,
      text,
      name,
    });
    return data;
  },

  async getWhatsApp(): Promise<WhatsAppSettings> {
    const { data } = await apiClient.get<WhatsAppSettings>('/whatsapp/settings');
    return data;
  },

  async updateWhatsApp(settings: UpdateWhatsAppSettings): Promise<WhatsAppSettings> {
    const { data } = await apiClient.put<WhatsAppSettings>('/whatsapp/settings', settings);
    return data;
  },

  async simulateWhatsApp(from: string, text: string, name?: string): Promise<WhatsAppSimulateResult> {
    const { data } = await apiClient.post<WhatsAppSimulateResult>('/whatsapp/simulate', {
      from,
      text,
      name,
    });
    return data;
  },

  async getMetaMessaging(): Promise<MetaMessagingSettings> {
    const { data } = await apiClient.get<MetaMessagingSettings>('/meta/settings');
    return data;
  },

  async updateMetaMessaging(settings: UpdateMetaMessagingSettings): Promise<MetaMessagingSettings> {
    const { data } = await apiClient.put<MetaMessagingSettings>('/meta/settings', settings);
    return data;
  },

  async simulateMeta(
    channel: 'messenger' | 'instagram',
    from: string,
    text: string,
    name?: string
  ): Promise<WhatsAppSimulateResult> {
    const { data } = await apiClient.post<WhatsAppSimulateResult>('/meta/simulate', {
      channel,
      from,
      text,
      name,
    });
    return data;
  },
};
