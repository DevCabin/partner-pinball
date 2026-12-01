export function normalizeRoomCode(input) {
  if (typeof input !== 'string') return null;
  const code = input.trim();
  return /^[a-z]{4}$/i.test(code) ? code.toUpperCase() : null;
}
