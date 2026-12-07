const empty = { get: () => undefined, set: () => undefined, delete: () => undefined, has: () => false, getAll: () => [] };
export async function cookies() {
  return empty;
}
export async function headers() {
  return new Headers();
}
