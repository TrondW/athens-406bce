// Keep the older imagined skyline accessible for comparison. All references to
// these structures (including labels and collision) must use the same switch.
export const fantasy = new URLSearchParams(globalThis.location?.search).get('fantasy') === '1';
