export const isPositiveInteger = (value) =>
  Number.isSafeInteger(value) && value > 0;

export const isNonNegativeInteger = (value) =>
  Number.isSafeInteger(value) && value >= 0;

export const isNonNegativeAmount = (value) =>
  Number.isFinite(value) && value >= 0;

export const isPositiveAmount = (value) => Number.isFinite(value) && value > 0;

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
