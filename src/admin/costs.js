// Shared by the cost screens (Kosten, Leveranciers): the kinds of costs, the
// VAT rates and what a cost comes to, as the backend counts them.

/**
 * The kinds of costs (labels under "costs.categories"), each with its usual
 * percentages: what's for the work, and of the VAT what may be deducted.
 */
export const COST_CATEGORIES = {
  goods: { professionalUse: 100, vatDeduction: 100 },
  small_purchases: { professionalUse: 100, vatDeduction: 100 },
  equipment: { professionalUse: 100, vatDeduction: 100 },
  equipment_rental: { professionalUse: 100, vatDeduction: 100 },
  software: { professionalUse: 100, vatDeduction: 100 },
  subcontracting: { professionalUse: 100, vatDeduction: 100 },
  travel: { professionalUse: 100, vatDeduction: 100 },
  // A car's VAT is deductible up to half
  car: { professionalUse: 100, vatDeduction: 50 },
  // Restaurants: 69% counts, the VAT doesn't come back
  restaurant: { professionalUse: 69, vatDeduction: 0 },
  phone_internet: { professionalUse: 100, vatDeduction: 100 },
  office: { professionalUse: 100, vatDeduction: 100 },
  marketing: { professionalUse: 100, vatDeduction: 100 },
  training: { professionalUse: 100, vatDeduction: 100 },
  insurance: { professionalUse: 100, vatDeduction: 0 },
  bank: { professionalUse: 100, vatDeduction: 0 },
  other: { professionalUse: 100, vatDeduction: 100 },
};

export const VAT_RATES = [21, 12, 6, 0];

/** A percentage: a whole number from 0 to 100. */
export const isPercentage = (value) => /^\d{1,3}$/.test(String(value).trim()) && Number(value) <= 100;

const cents = (value) => Math.round(value * 100) / 100;

/**
 * What a cost comes to: without and with VAT, the VAT that comes back, and
 * what counts as the work's cost (its share, plus the VAT that doesn't come
 * back). The same sums as the backend's.
 */
export function costFigures({ amount, amountIncludesVat, vatRate, professionalUse, vatDeduction, validVatInvoice }) {
  const rate = vatRate / 100;
  const excl = amountIncludesVat ? amount / (1 + rate) : amount;
  const vat = amountIncludesVat ? amount - excl : excl * rate;
  const deductibleVat = validVatInvoice ? vat * (vatDeduction / 100) : 0;
  return {
    amountExclVat: cents(excl),
    vat: cents(vat),
    amountInclVat: cents(excl + vat),
    deductibleVat: cents(deductibleVat),
    businessCost: cents((excl + vat - deductibleVat) * (professionalUse / 100)),
  };
}
