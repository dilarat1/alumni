/**
 * FrankfurterProvider (Provider Layer: Controller -> Service -> Provider)
 *
 * External Service #2: Frankfurter Exchange Rate API (European Central Bank)
 * Base URL: https://api.frankfurter.app (Free, open-source, no API key required)
 */
class FrankfurterProvider {
  constructor() {
    this.name = 'Frankfurter API (ECB)';
    this.baseUrl = (process.env.CURRENCY_API_URL || 'https://api.frankfurter.app').replace(/\/$/, '');
  }

  /**
   * Fetches latest exchange rates from Frankfurter API
   */
  async fetchLatestRates(base = 'TRY', symbols = ['USD', 'EUR']) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);

    try {
      const toParam = Array.isArray(symbols) ? symbols.join(',') : String(symbols);
      const url = `${this.baseUrl}/latest?from=${encodeURIComponent(base)}&to=${encodeURIComponent(toParam)}`;
      const response = await fetch(url, { signal: controller.signal });

      if (!response.ok) {
        throw new Error(`Frankfurter API responded with HTTP ${response.status}`);
      }

      const data = await response.json();
      return {
        provider: this.name,
        source_url: url,
        live: true,
        base: data.base || base,
        date: data.date,
        rates: data.rates || {}
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}

module.exports = new FrankfurterProvider();
