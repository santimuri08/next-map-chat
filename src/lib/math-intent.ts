export type MathOperation =
  | "add"
  | "subtract"
  | "multiply"
  | "divide"
  | "power"
  | "sqrt"
  | "modulo"
  | "percentage"
  | "factorial";

export type MathIntent = {
  operation: MathOperation;
  firstNumber: number;
  secondNumber?: number;
};

const arithmeticExpressionPattern =
  /(-?\d+(?:\.\d+)?)\s*([+\-*/x%^])\s*(-?\d+(?:\.\d+)?)/i;

function normalizeInput(input: string): string {
  return input.toLowerCase().replace(/[?,]/g, " ").replace(/\s+/g, " ").trim();
}

function parseNumber(value: string): number | null {
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

export function detectMathIntent(input: string): MathIntent | null {
  const text = normalizeInput(input);

  // --- Single-number operations ---

  // factorial: "factorial of 5", "factorial 5"
  let match = text.match(
    /(?:factorial\s+(?:of\s+)?)(-?\d+(?:\.\d+)?)/
  );
  if (match) {
    const num = parseNumber(match[1]);
    if (num !== null) {
      return { operation: "factorial", firstNumber: num };
    }
  }

  // factorial: "5!"
  match = text.match(/(-?\d+(?:\.\d+)?)\s*!/);
  if (match) {
    const num = parseNumber(match[1]);
    if (num !== null) {
      return { operation: "factorial", firstNumber: num };
    }
  }

  // square root: "square root of 144", "sqrt of 144", "sqrt 144"
  match = text.match(
    /(?:square\s+root|sqrt)\s+(?:of\s+)?(-?\d+(?:\.\d+)?)/
  );
  if (match) {
    const num = parseNumber(match[1]);
    if (num !== null) {
      return { operation: "sqrt", firstNumber: num };
    }
  }

  // --- Two-number operations ---

  // percentage: "15% of 200"
  match = text.match(
    /(-?\d+(?:\.\d+)?)\s*%\s*(?:of\s+)(-?\d+(?:\.\d+)?)/
  );
  if (match) {
    const percent = parseNumber(match[1]);
    const base = parseNumber(match[2]);
    if (percent !== null && base !== null) {
      return { operation: "percentage", firstNumber: percent, secondNumber: base };
    }
  }

  // percentage: "15 percent of 200"
  match = text.match(
    /(-?\d+(?:\.\d+)?)\s+percent\s+of\s+(-?\d+(?:\.\d+)?)/
  );
  if (match) {
    const percent = parseNumber(match[1]);
    const base = parseNumber(match[2]);
    if (percent !== null && base !== null) {
      return { operation: "percentage", firstNumber: percent, secondNumber: base };
    }
  }

  // power: "2 ^ 8", "2 ** 8"
  match = text.match(
    /(-?\d+(?:\.\d+)?)\s*(?:\^|\*\*)\s*(-?\d+(?:\.\d+)?)/
  );
  if (match) {
    const base = parseNumber(match[1]);
    const exponent = parseNumber(match[2]);
    if (base !== null && exponent !== null) {
      return { operation: "power", firstNumber: base, secondNumber: exponent };
    }
  }

  // power: "2 to the power of 8"
  match = text.match(
    /(-?\d+(?:\.\d+)?)\s+to\s+the\s+power\s+(?:of\s+)?(-?\d+(?:\.\d+)?)/
  );
  if (match) {
    const base = parseNumber(match[1]);
    const exponent = parseNumber(match[2]);
    if (base !== null && exponent !== null) {
      return { operation: "power", firstNumber: base, secondNumber: exponent };
    }
  }

  // power: "power 2 to 8"
  match = text.match(
    /power\s+(-?\d+(?:\.\d+)?)\s+(?:to\s+|by\s+)?(-?\d+(?:\.\d+)?)/
  );
  if (match) {
    const base = parseNumber(match[1]);
    const exponent = parseNumber(match[2]);
    if (base !== null && exponent !== null) {
      return { operation: "power", firstNumber: base, secondNumber: exponent };
    }
  }

  // modulo: "17 mod 5", "17 modulo 5"
  match = text.match(
    /(-?\d+(?:\.\d+)?)\s+(?:mod|modulo)\s+(-?\d+(?:\.\d+)?)/
  );
  if (match) {
    const first = parseNumber(match[1]);
    const second = parseNumber(match[2]);
    if (first !== null && second !== null) {
      return { operation: "modulo", firstNumber: first, secondNumber: second };
    }
  }

  // modulo: "remainder of 17 by 5"
  match = text.match(
    /remainder\s+(?:of\s+)?(-?\d+(?:\.\d+)?)\s+(?:divided\s+by|by)\s+(-?\d+(?:\.\d+)?)/
  );
  if (match) {
    const first = parseNumber(match[1]);
    const second = parseNumber(match[2]);
    if (first !== null && second !== null) {
      return { operation: "modulo", firstNumber: first, secondNumber: second };
    }
  }

  // --- Original arithmetic expression pattern ---
  match = text.match(arithmeticExpressionPattern);
  if (match) {
    const firstNumber = parseNumber(match[1]);
    const secondNumber = parseNumber(match[3]);
    const operator = match[2];

    if (firstNumber !== null && secondNumber !== null) {
      if (operator === "+") {
        return { operation: "add", firstNumber, secondNumber };
      }

      if (operator === "-") {
        return { operation: "subtract", firstNumber, secondNumber };
      }

      if (operator === "*" || operator === "x") {
        return { operation: "multiply", firstNumber, secondNumber };
      }

      if (operator === "/") {
        return { operation: "divide", firstNumber, secondNumber };
      }

      if (operator === "^") {
        return { operation: "power", firstNumber, secondNumber };
      }

      if (operator === "%") {
        return { operation: "modulo", firstNumber, secondNumber };
      }
    }
  }

  // --- Original word-based patterns ---
  match = text.match(
    /(?:add|sum|plus)\s+(-?\d+(?:\.\d+)?)\s+(?:and|to)\s+(-?\d+(?:\.\d+)?)/
  );
  if (match) {
    const firstNumber = parseNumber(match[1]);
    const secondNumber = parseNumber(match[2]);
    if (firstNumber !== null && secondNumber !== null) {
      return { operation: "add", firstNumber, secondNumber };
    }
  }

  match = text.match(
    /(?:subtract|minus)\s+(-?\d+(?:\.\d+)?)\s+from\s+(-?\d+(?:\.\d+)?)/
  );
  if (match) {
    const secondNumber = parseNumber(match[1]);
    const firstNumber = parseNumber(match[2]);
    if (firstNumber !== null && secondNumber !== null) {
      return { operation: "subtract", firstNumber, secondNumber };
    }
  }

  match = text.match(
    /(?:multiply|times)\s+(-?\d+(?:\.\d+)?)\s+(?:by|and)\s+(-?\d+(?:\.\d+)?)/
  );
  if (match) {
    const firstNumber = parseNumber(match[1]);
    const secondNumber = parseNumber(match[2]);
    if (firstNumber !== null && secondNumber !== null) {
      return { operation: "multiply", firstNumber, secondNumber };
    }
  }

  match = text.match(
    /(?:divide|divided\s+by)\s+(-?\d+(?:\.\d+)?)\s+by\s+(-?\d+(?:\.\d+)?)/
  );
  if (match) {
    const firstNumber = parseNumber(match[1]);
    const secondNumber = parseNumber(match[2]);
    if (firstNumber !== null && secondNumber !== null) {
      return { operation: "divide", firstNumber, secondNumber };
    }
  }

  return null;
}

export function detectMathRelated(input: string): boolean {
  const text = normalizeInput(input);

  if (detectMathIntent(text)) {
    return true;
  }

  if (arithmeticExpressionPattern.test(text)) {
    return true;
  }

  return /(\badd\b|\bsum\b|\bplus\b|\bsubtract\b|\bminus\b|\bmultiply\b|\btimes\b|\bdivide\b|\bdivided\b|\bmath\b|\barithmetic\b|\bcalculate\b|\bpower\b|\bsquare root\b|\bsqrt\b|\bmodulo\b|\bmod\b|\bremainder\b|\bpercent\b|\bfactorial\b)/i.test(
    text
  );
}