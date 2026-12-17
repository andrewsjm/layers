export const APP_VERSION = '0.1.0';

// The order here is the order they appear in filters and pickers.
export const CATEGORIES = [
  { id: 'hat', label: 'Hat', plural: 'Hats', icon: 'hat' },
  { id: 'glasses', label: 'Glasses', plural: 'Glasses', icon: 'glasses' },
  { id: 'shirt', label: 'Shirt', plural: 'Shirts', icon: 'shirt' },
  { id: 'outerwear', label: 'Outerwear', plural: 'Outerwear', icon: 'jacket' },
  { id: 'pants', label: 'Pants', plural: 'Pants', icon: 'pants' },
  { id: 'socks', label: 'Socks', plural: 'Socks', icon: 'socks' },
  { id: 'shoes', label: 'Shoes', plural: 'Shoes', icon: 'shoe' },
];
export const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

// Slots that hold one item; shirts and outerwear share the stackable "torso" slot.
export const SINGLE_SLOTS = ['hat', 'glasses', 'pants', 'socks', 'shoes'];
export const TORSO_CATS = ['shirt', 'outerwear'];
export const SLOTS = ['hat', 'glasses', 'torso', 'pants', 'socks', 'shoes'];

export const COLORS = [
  { id: 'black', label: 'Black', swatch: '#1f1f1f' },
  { id: 'white', label: 'White', swatch: '#ffffff' },
  { id: 'grey', label: 'Grey', swatch: '#9a9a9a' },
  { id: 'navy', label: 'Navy', swatch: '#1f2f55' },
  { id: 'blue', label: 'Blue', swatch: '#2f6fd6' },
  { id: 'lightblue', label: 'Light blue', swatch: '#9cc7ef' },
  { id: 'green', label: 'Green', swatch: '#2f8a4f' },
  { id: 'olive', label: 'Olive', swatch: '#6b6b2a' },
  { id: 'brown', label: 'Brown', swatch: '#6d4426' },
  { id: 'tan', label: 'Tan', swatch: '#c9a77c' },
  { id: 'cream', label: 'Cream', swatch: '#f1e6cf' },
  { id: 'red', label: 'Red', swatch: '#c8312f' },
  { id: 'burgundy', label: 'Burgundy', swatch: '#6e1f2f' },
  { id: 'pink', label: 'Pink', swatch: '#eaa4b9' },
  { id: 'purple', label: 'Purple', swatch: '#6c4aa0' },
  { id: 'yellow', label: 'Yellow', swatch: '#e8c33a' },
  { id: 'orange', label: 'Orange', swatch: '#e07a2b' },
  { id: 'pattern', label: 'Pattern', swatch: 'conic-gradient(#c8312f 0 25%, #2f6fd6 0 50%, #e8c33a 0 75%, #2f8a4f 0)' },
];
export const COLOR_MAP = Object.fromEntries(COLORS.map((c) => [c.id, c]));

export const SEASONS = [
  { id: 'spring', label: 'Spring' },
  { id: 'summer', label: 'Summer' },
  { id: 'fall', label: 'Fall' },
  { id: 'winter', label: 'Winter' },
];
export const WARMTH = [
  { id: 1, label: 'Light' },
  { id: 2, label: 'Mid' },
  { id: 3, label: 'Heavy' },
];
export const FORMALITY = [
  { id: 'casual', label: 'Casual' },
  { id: 'smart', label: 'Smart casual' },
  { id: 'business', label: 'Business' },
  { id: 'formal', label: 'Formal' },
];
export const label = (list, id) => list.find((x) => x.id === id)?.label;
