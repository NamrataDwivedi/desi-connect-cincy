export const CINCINNATI_NEIGHBORHOODS = [
  'All Greater Cincinnati',
  'Mason',
  'West Chester',
  'Blue Ash',
  'Montgomery',
  'Sharonville',
  'Loveland',
  'Clifton / UC',
  'Hyde Park / Oakley',
  'Downtown / OTR',
  'Northern Kentucky',
] as const;

export type CincinnatiNeighborhood = (typeof CINCINNATI_NEIGHBORHOODS)[number];

export const SELLER_NEIGHBORHOODS = CINCINNATI_NEIGHBORHOODS.filter(
  (n) => n !== 'All Greater Cincinnati'
);
