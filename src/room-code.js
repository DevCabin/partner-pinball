const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const length = 6;
const pattern = new RegExp(`^[${alphabet}]{${length}}$`);

export function normalizeRoomCode(input) {
  if (typeof input !== 'string') return null;
  const code = input.toUpperCase().replace(/[\s-]/g, '');
  return pattern.test(code) ? code : null;
}

export function makeRoomCode(random = globalThis.crypto) {
  const bytes = random.getRandomValues(new Uint8Array(length));
  // There are 32 symbols and 256 possible byte values, so each symbol is equally likely.
  return Array.from(bytes, byte => alphabet[byte % alphabet.length]).join('');
}
