/**
 * Converts the initial sequence of uppercase letters in a string to lowercase, except for the last uppercase letter in the sequence.
 *
 * @param {string} str - The string to be transformed.
 * @returns {string} - The transformed string with the initial sequence of uppercase letters lowercased except the last one.
 *
 * @example
 * // returns 'kundenkontoService'
 * decapitalizeAcronymPrefix('KundenkontoService');
 *
 * @example
 * // returns 'vaKundenkontoService'
 * decapitalizeAcronymPrefix('VAKundenkontoService');
 */
export function decapitalizeAcronymPrefix(str: string): string {
  if (!str) return str;

  let index = 0;
  while (index < str.length - 1 && str.charAt(index).toUpperCase() === str.charAt(index)) {
    index++;
  }

  if (index <= 1) {
    return str.charAt(0).toLowerCase() + str.slice(1);
  }

  if (index === str.length - 1) {
    return str.charAt(0).toLowerCase() + str.slice(1);
  }

  return str.substring(0, index - 1).toLowerCase() + str.substring(index - 1);
}
