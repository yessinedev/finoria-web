import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format currency values consistently across the application
 * @param amount - The amount to format
 * @param currency - The currency code (default: DNT)
 * @returns Formatted currency string
 */
export function formatCurrency(amount: number, currency: string = "DNT"): string {
  // Handle undefined, null, or NaN values
  if (amount === undefined || amount === null || isNaN(amount)) {
    amount = 0;
  }
  
  // Format to 3 decimal places and add currency symbol
  // Using a space as thousands separator and a dot as decimal separator for clarity
  const formattedAmount = amount.toFixed(3).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${formattedAmount} ${currency}`;
}

/**
 * Format quantity values consistently across the application
 * @param quantity - The quantity to format
 * @returns Formatted quantity string without unnecessary decimal places
 */
export function formatQuantity(quantity: number): string {
  // Handle undefined, null, or NaN values
  if (quantity === undefined || quantity === null || isNaN(quantity)) {
    quantity = 0;
  }
  
  // If it's a whole number, don't show decimal places
  if (Number.isInteger(quantity)) {
    // Format with space as thousands separator
    return quantity.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  }
  
  // For non-whole numbers, show 3 decimal places with space as thousands separator
  return quantity.toFixed(3).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

/**
 * Convert a number to French words
 * @param amount - The amount to convert (e.g., 1234.567)
 * @returns French words representation (e.g., "Mille deux cent trente-quatre dinars et cinq cent soixante-sept millimes")
 */
export function numberToFrenchWords(amount: number): string {
  if (amount === 0) {
    return "Zéro dinars";
  }

  const parts = amount.toFixed(3).split('.');
  const integerPart = parseInt(parts[0], 10);
  const decimalPart = parseInt(parts[1] || '0', 10);

  let result = convertIntegerToFrench(integerPart);
  
  if (integerPart === 1) {
    result += " dinar";
  } else {
    result += " dinars";
  }

  if (decimalPart > 0) {
    result += " et " + convertIntegerToFrench(decimalPart);
    if (decimalPart === 1) {
      result += " millime";
    } else {
      result += " millimes";
    }
  }

  // Capitalize first letter
  return result.charAt(0).toUpperCase() + result.slice(1);
}

/**
 * Convert an integer to French words
 * @param n - The integer to convert
 * @returns French words representation
 */
function convertIntegerToFrench(n: number): string {
  if (n === 0) return "zéro";
  
  const units = [
    "", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf",
    "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"
  ];
  
  if (n < 20) {
    return units[n];
  }

  if (n < 100) {
    const tensDigit = Math.floor(n / 10);
    const unitsDigit = n % 10;
    
    // Special cases: 70-79 and 90-99
    if (tensDigit === 7) {
      // 70-79: soixante-dix, soixante-onze, etc.
      const remainder = n - 60;
      if (remainder === 0) {
        return "soixante";
      }
      if (remainder < 20) {
        return "soixante-" + units[remainder];
      }
      // This shouldn't happen for 70-79, but handle it
      return "soixante-" + convertIntegerToFrench(remainder);
    }
    
    if (tensDigit === 9) {
      // 90-99: quatre-vingt-dix, quatre-vingt-onze, etc.
      const remainder = n - 80;
      if (remainder === 0) {
        return "quatre-vingts";
      }
      if (remainder < 20) {
        return "quatre-vingt-" + units[remainder];
      }
      // This shouldn't happen for 90-99, but handle it
      return "quatre-vingt-" + convertIntegerToFrench(remainder);
    }
    
    // Regular tens: 20, 30, 40, 50, 60, 80
    const tensNames: Record<number, string> = {
      2: "vingt",
      3: "trente",
      4: "quarante",
      5: "cinquante",
      6: "soixante",
      8: "quatre-vingt"
    };
    
    const tensName = tensNames[tensDigit];
    
    if (unitsDigit === 0) {
      return tensName + (tensDigit === 8 ? "s" : "");
    }
    
    if (unitsDigit === 1 && tensDigit !== 8) {
      return tensName + "-et-un";
    }
    
    return tensName + "-" + units[unitsDigit];
  }

  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const remainder = n % 100;
    
    let result = "";
    if (hundreds === 1) {
      result = "cent";
    } else {
      result = units[hundreds] + " cent";
    }
    
    if (remainder === 0) {
      return result + (hundreds > 1 ? "s" : "");
    }
    
    return result + " " + convertIntegerToFrench(remainder);
  }

  if (n < 1000000) {
    const thousands = Math.floor(n / 1000);
    const remainder = n % 1000;
    
    let result = "";
    if (thousands === 1) {
      result = "mille";
    } else {
      result = convertIntegerToFrench(thousands) + " mille";
    }
    
    if (remainder === 0) {
      return result;
    }
    
    return result + " " + convertIntegerToFrench(remainder);
  }

  // For larger numbers (millions+)
  const millions = Math.floor(n / 1000000);
  const remainder = n % 1000000;
  
  let result = "";
  if (millions === 1) {
    result = "un million";
  } else {
    result = convertIntegerToFrench(millions) + " millions";
  }
  
  if (remainder === 0) {
    return result;
  }
  
  return result + " " + convertIntegerToFrench(remainder);
}