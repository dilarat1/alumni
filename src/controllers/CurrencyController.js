const CurrencyService = require('../services/CurrencyService');

/**
 * CurrencyController (Controller -> CurrencyService -> FrankfurterProvider)
 * Exposes External Service #2 (Live ECB Currency Exchange Rates) as REST API endpoints.
 */
class CurrencyController {
  // GET /api/services/currency?base=TRY&to=USD,EUR
  static async getRates(req, res, next) {
    try {
      const base = (req.query.base || 'TRY').toUpperCase();
      const symbols = req.query.to
        ? String(req.query.to).split(',').map(s => s.trim().toUpperCase()).filter(Boolean)
        : ['USD', 'EUR'];

      const result = await CurrencyService.getRates(base, symbols);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  // GET /api/services/currency/convert?amount=100000&from=TRY&to=USD
  static async convert(req, res, next) {
    try {
      const { amount = 100000, from = 'TRY', to = 'USD' } = req.query;
      const result = await CurrencyService.convert(amount, from, to);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: 'Currency conversion failed', reason: err.message });
    }
  }
}

module.exports = CurrencyController;
