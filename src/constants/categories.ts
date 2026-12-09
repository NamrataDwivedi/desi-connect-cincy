import type { FulfillmentType, ListingCategory } from '../types/database';

export interface CategoryMeta {
  id: ListingCategory;
  label: string;
  shortLabel: string;
  description: string;
  examples: string[];
  icon: 'sparkles' | 'leaf' | 'hand-left' | 'restaurant';
  accentColor: string;
  tintColor: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'festive_specials',
    label: 'Festive Specials',
    shortLabel: 'Festive',
    description: 'Diwali mithai boxes, Holi snacks, Navratri thalis, Rakhi hampers & seasonal pre-orders.',
    examples: ['Diwali Kaju Katli', 'Modak Pre-Orders', 'Rakhi Hampers', 'Navratri Vrat Thali'],
    icon: 'sparkles',
    accentColor: '#D97706',
    tintColor: '#FEF3C7',
  },
  {
    id: 'produce_home_kitchen',
    label: 'Local Produce & Home Kitchen',
    shortLabel: 'Home Kitchen',
    description: 'Fresh curry leaves, backyard veggies, homemade tiffins, pickles, paneer & regional snacks.',
    examples: ['Fresh Curry Leaves', 'Weekly Tiffin Service', 'Homemade Achar', 'Idli/Dosa Batter'],
    icon: 'leaf',
    accentColor: '#15803D',
    tintColor: '#DCFCE7',
  },
  {
    id: 'local_services',
    label: 'Local Services',
    shortLabel: 'Services',
    description: 'Bridal & festive Mehendi artists, saree draping, puja services, tutoring & tailoring.',
    examples: ['Bridal Mehendi', 'Saree Draping', 'Bharatanatyam Classes', 'Blouse Tailoring'],
    icon: 'hand-left',
    accentColor: '#7C3AED',
    tintColor: '#EDE9FE',
  },
  {
    id: 'restaurant_offers',
    label: 'Restaurant Offers',
    shortLabel: 'Restaurants',
    description: 'Cincinnati Indian restaurant buffet deals, weekend biryani drops, chai combos & catering.',
    examples: ['Weekend Dum Biryani', 'Lunch Buffet Offer', 'Chaat & Chai Combo', 'Party Trays'],
    icon: 'restaurant',
    accentColor: '#D9531E',
    tintColor: '#FFEDD5',
  },
];

export const CATEGORY_MAP: Record<ListingCategory, CategoryMeta> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ListingCategory, CategoryMeta>
);

export const FULFILLMENT_LABELS: Record<FulfillmentType, string> = {
  pickup: 'Local Pickup',
  local_delivery: 'Cincy Delivery',
  dine_in: 'Dine-In / Offer',
  in_person_service: 'In-Person Service',
};
