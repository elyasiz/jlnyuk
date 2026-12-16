export const CATEGORIES = [
  { id: 'restaurant', name: 'Restaurant', icon: 'silverware-fork-knife' },
  { id: 'cafe', name: 'Cafe', icon: 'coffee' },
  { id: 'nature', name: 'Nature', icon: 'pine-tree' },
  { id: 'attraction', name: 'Tourist Attraction', icon: 'camera' },
  { id: 'shopping', name: 'Shopping', icon: 'shopping' },
  { id: 'hotel', name: 'Hotel & Stay', icon: 'bed' },
  { id: 'entertainment', name: 'Entertainment', icon: 'ticket' },
  { id: 'others', name: 'Others', icon: 'map-marker' },
] as const;

export const categoryOf = (id: string) =>
  CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
