const frankfurterProvider = require('../providers/FrankfurterProvider');

/**
 * CurrencyService (Service Layer: Controller -> Service -> Provider)
 *
 * External Service #2: Live Currency Exchange & Job Salary Converter.
 * Fetches TRY -> USD / EUR reference rates from FrankfurterProvider (ECB)
 * with in-memory TTL caching and automatic fallback if the network is unreachable.
 */
class CurrencyService {
  constructor(provider = frankfurterProvider) {
    this.provider = provider;
    this.cache = new Map();
    this.CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
  }

  async getRates(base = 'TRY', symbols = ['USD', 'EUR']) {
    const key = `${base.toUpperCase()}_${symbols.map(s => s.toUpperCase()).sort().join(',')}`;
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.fetchedAt < this.CACHE_TTL_MS) {
      return { ...cached.data, cached: true };
    }

    try {
      const data = await this.provider.fetchLatestRates(base.toUpperCase(), symbols);
      this.cache.set(key, { data, fetchedAt: Date.now() });
      return { ...data, cached: false };
    } catch (err) {
      // Safe fallback rates so UI/API never crashes if offline
      return {
        provider: this.provider.name,
        live: false,
        cached: false,
        fallback_reason: err.message,
        base: base.toUpperCase(),
        date: new Date().toISOString().slice(0, 10),
        rates: base.toUpperCase() === 'TRY' ? { USD: 0.02, EUR: 0.018 } : { TRY: 50.0 }
      };
    }
  }

  async convert(amount, from = 'TRY', to = 'USD') {
    const numericAmount = Number(amount);
    if (Number.isNaN(numericAmount) || numericAmount < 0) {
      throw new Error('amount must be a valid non-negative number');
    }

    const fromCode = String(from || 'TRY').toUpperCase();
    const toCode = String(to || 'USD').toUpperCase();

    if (fromCode === toCode) {
      return {
        provider: this.provider.name,
        live: true,
        from: fromCode,
        to: toCode,
        amount: numericAmount,
        rate: 1,
        converted: numericAmount
      };
    }

    const rateData = await this.getRates(fromCode, [toCode]);
    const rate = rateData.rates[toCode];
    if (!rate) {
      throw new Error(`Unsupported currency conversion: ${fromCode} -> ${toCode}`);
    }

    return {
      provider: rateData.provider,
      live: rateData.live,
      date: rateData.date,
      from: fromCode,
      to: toCode,
      amount: numericAmount,
      rate,
      converted: Number((numericAmount * rate).toFixed(2))
    };
  }

  /**
   * Parses Turkish Lira salary strings (e.g. "₺110,000 - ₺145,000 / month")
   * and returns live USD and EUR equivalents using current ECB rates.
   */
  formatSalaryConversion(salaryText, tryRates) {
    if (!salaryText || typeof salaryText !== 'string' || !tryRates || !tryRates.rates) {
      return null;
    }

    // Only convert strings containing ₺ or TRY
    if (!salaryText.includes('₺') && !/\bTRY\b/i.test(salaryText)) {
      return null;
    }

    const matches = salaryText.match(/\d[\d,.]*/g);
    if (!matches || matches.length === 0) return null;

    const nums = matches
      .map(m => parseFloat(m.replace(/,/g, '')))
      .filter(n => !Number.isNaN(n) && n > 0);
    if (nums.length === 0) return null;

    const usdRate = tryRates.rates.USD;
    const eurRate = tryRates.rates.EUR;
    if (!usdRate || !eurRate) return null;

    const fmt = (n, symbol) => `${symbol}${Math.round(n).toLocaleString('en-US')}`;

    if (nums.length >= 2) {
      return {
        usd: `${fmt(nums[0] * usdRate, '$')} – ${fmt(nums[1] * usdRate, '$')}`,
        eur: `${fmt(nums[0] * eurRate, '€')} – ${fmt(nums[1] * eurRate, '€')}`,
        date: tryRates.date
      };
    }

    return {
      usd: fmt(nums[0] * usdRate, '$'),
      eur: fmt(nums[0] * eurRate, '€'),
      date: tryRates.date
    };
  }
}

module.exports = new CurrencyService();
