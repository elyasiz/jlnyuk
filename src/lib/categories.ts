export const CATEGORIES = [
  { id: 'restaurant', name: 'Restaurant', icon: 'silverware-fork-knife', emoji: '🍜', tint: '#FFE3D3' },
  { id: 'cafe', name: 'Cafe', icon: 'coffee', emoji: '🧋', tint: '#F6E3CC' },
  { id: 'nature', name: 'Nature', icon: 'pine-tree', emoji: '🌿', tint: '#DCF3DC' },
  { id: 'attraction', name: 'Tourist Attraction', icon: 'camera', emoji: '🎡', tint: '#E6E1FF' },
  { id: 'shopping', name: 'Shopping', icon: 'shopping', emoji: '🛍️', tint: '#FFDDEB' },
  { id: 'hotel', name: 'Hotel & Stay', icon: 'bed', emoji: '🛏️', tint: '#D9EEFF' },
  { id: 'entertainment', name: 'Entertainment', icon: 'ticket', emoji: '🎬', tint: '#FFF0C2' },
  { id: 'others', name: 'Others', icon: 'map-marker', emoji: '📍', tint: '#E4F1F0' },
] as const;

export const categoryOf = (id: string) =>
  CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
