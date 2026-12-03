/** Limite par visiteur (mémoire de l'instance) pour protéger les quotas gratuits des sources. */
const visits = new Map<string, number[]>();
export function visitorLimited(key: string, now = Date.now(), max = 60, windowMs = 60_000): boolean {
  const recent = (visits.get(key) ?? []).filter((t) => t > now - windowMs);
  recent.push(now);
  visits.set(key, recent);
  if (visits.size > 5000) visits.clear();
  return recent.length > max;
}

