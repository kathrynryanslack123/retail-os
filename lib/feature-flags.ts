const TRUE_VALUES = new Set(["1", "true", "yes", "on"]);
const FALSE_VALUES = new Set(["0", "false", "no", "off"]);

export function isRetailEventOsEnabled() {
  const value = process.env.RETAIL_EVENT_OS_ENABLED?.trim().toLowerCase();

  // Default to enabled so the command center stays up unless explicitly paused.
  if (value === undefined || value === "") {
    return true;
  }

  if (FALSE_VALUES.has(value)) {
    return false;
  }

  return TRUE_VALUES.has(value);
}
