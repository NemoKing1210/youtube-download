/**
 * Pure menu helpers: section assembly and error-code -> i18n key mapping.
 */

const ERROR_KEYS = Object.freeze({
  'YD-2001': 'error.player',
  'YD-2002': 'error.player',
  'YD-2101': 'error.formats',
  'YD-2102': 'error.cipher',
  'YD-3001': 'error.network',
  'YD-3002': 'error.network',
  'YD-3003': 'error.save',
  'YD-3004': 'error.denied',
  'YD-3005': 'error.trackUnavailable',
  'YD-4101': 'error.capture',
  'YD-4102': 'error.clipboard',
  'YD-5101': 'error.mux',
  'YD-5102': 'error.mux',
});

/**
 * @param {{features: Array<{id:string,titleKey:string}>, itemsByFeature: Record<string, Array<object>>}} input
 * @returns {Array<{id:string,titleKey:string,items:Array<object>}>}
 */
export function buildMenuModel({ features, itemsByFeature }) {
  const sections = [];

  for (const feature of features) {
    const items = itemsByFeature?.[feature.id] ?? [];
    if (!Array.isArray(items) || items.length === 0) continue;
    sections.push({ id: feature.id, titleKey: feature.titleKey, items });
  }

  return sections;
}

export function errorMessageKey(error) {
  return ERROR_KEYS[error?.code] ?? 'error.generic';
}
