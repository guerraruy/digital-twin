/** Standard paid rates and the internal review deadline. */
export const mvpPricing = Object.freeze({
  version: "gemini-3.5-flash-lite-voyage-context-4-2026-12-01",
  validUntil: Date.UTC(2027, 2, 1),
  inputMicrousdPerMillion: 300000,
  outputMicrousdPerMillion: 2500000,
  embeddingMicrousdPerMillion: 120000,
});

// Owner-supplied Global standard short-context rates, USD micros per million.
// Count requests are provisioned at the full default cache-write rate.
export const terraPricing = Object.freeze({
  version: "gpt-6.1-terra-global-voyage-context-4-2026-12-26",
  validUntil: mvpPricing.validUntil,
  inputMicrousdPerMillion: 1000000,
  outputMicrousdPerMillion: 5000000,
  readMicrousdPerMillion: 50000,
  writeMicrousdPerMillion: 1250000,
  embeddingMicrousdPerMillion: mvpPricing.embeddingMicrousdPerMillion,
});
