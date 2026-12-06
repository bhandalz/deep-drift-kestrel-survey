// The Captain's Log: every discovery, warning and milestone, newest last.
// The log is half the fiction of the game — it is what the survey is *for*.

export function createLog() {
  return { entries: [], maxEntries: 40 };
}

export function logEvent(log, text, kind = 'info') {
  log.entries.push({ text, kind });
  if (log.entries.length > log.maxEntries) log.entries.splice(0, log.entries.length - log.maxEntries);
}

export function logLines(log, count) {
  return log.entries.slice(-count);
}
