// Same rules as isName and isAge in backend/utils/bookingRules.js.
// npm run test:dates fails if the two sides disagree.
export const isName = (value) => value.trim().length >= 2

export const isAge = (value) => Number.isInteger(value) && value >= 1 && value <= 120
