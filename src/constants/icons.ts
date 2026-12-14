import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export const CATEGORY_ICONS = [
  'restaurant-outline',
  'cafe-outline',
  'pizza-outline',
  'beer-outline',
  'car-outline',
  'bus-outline',
  'bicycle-outline',
  'train-outline',
  'airplane-outline',
  'cart-outline',
  'bag-outline',
  'basket-outline',
  'medical-outline',
  'medkit-outline',
  'fitness-outline',
  'basketball-outline',
  'game-controller-outline',
  'film-outline',
  'musical-notes-outline',
  'book-outline',
  'school-outline',
  'home-outline',
  'business-outline',
  'construct-outline',
  'hammer-outline',
  'bulb-outline',
  'water-outline',
  'flash-outline',
  'wifi-outline',
  'phone-portrait-outline',
  'cloud-outline',
  'paw-outline',
  'leaf-outline',
  'gift-outline',
  'cash-outline',
  'card-outline',
  'wallet-outline',
  'briefcase-outline',
  'trending-up-outline',
  'heart-outline',
] as const satisfies readonly IconName[];

export const ACCOUNT_ICONS = {
  cash: 'cash-outline',
  bank: 'business-outline',
  card: 'card-outline',
  other: 'wallet-outline',
} as const satisfies Record<string, IconName>;
