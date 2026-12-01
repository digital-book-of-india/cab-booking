/**
 * Currency utility conforming to Platform Architecture Principle #1:
 * "Paise-to-Rupee Currency Rule: All backend API inputs/outputs operate in integer paise
 * (25360 paise = ₹253.60). The customer app converts to formatted Rupees only at the
 * presentation layer (src/utils/currency.ts)."
 */

export function paiseToRupees(paise: number): number {
  if (typeof paise !== 'number' || isNaN(paise)) return 0;
  return paise / 100;
}

export function formatPaiseToRupees(paise: number, includeSymbol: boolean = true): string {
  const rupees = paiseToRupees(paise);
  const formatted = rupees.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return includeSymbol ? `₹${formatted}` : formatted;
}
