// log.js — the mission log: every discovery, warning and decision, in order.
// The log is the game's memory; the pilot reads it to know what is left.

export function makeLog() {
  return { entries: [], count: 0 };
}

export function logEntry(log, kind, text) {
  log.count += 1;
  log.entries.push({ n: log.count, kind, text });
  // Keep the panel readable: the last 40 entries are the whole story.
  if (log.entries.length > 40) log.entries.shift();
  return log.entries[log.entries.length - 1];
}

export function logDiscovery(log, discovery) {
  const { planet, resource, value } = discovery;
  return logEntry(
    log,
    'find',
    `SURVEYED ${planet.name} — ${resource.label} (${planet.kind}, richness x${planet.richness}) +${value} cr. ${resource.blurb}`,
  );
}

export function logRefuel(log) {
  return logEntry(log, 'good', 'Docked at Derelict K-7 — tanks refilled from its reserve (+40 fuel).');
}

export function logWarning(log, text) {
  return logEntry(log, 'warn', text);
}

export function logInfo(log, text) {
  return logEntry(log, 'info', text);
}
