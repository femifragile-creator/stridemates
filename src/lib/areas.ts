import type { Area } from './types';

// Launch neighbourhoods. Coordinates are APPROXIMATE neighbourhood centres,
// used only to rank meetups by distance between areas. They are never a
// person's location. Check and adjust them before launch.
// The same list is seeded into the database (supabase/seed.sql).
export const AREAS: Area[] = [
  // Ibadan
  { id: 'ibadan-bodija', city: 'Ibadan', name: 'Bodija', lat: 7.4255, lng: 3.915 },
  { id: 'ibadan-agodi', city: 'Ibadan', name: 'Agodi', lat: 7.41, lng: 3.91 },
  { id: 'ibadan-mokola', city: 'Ibadan', name: 'Mokola', lat: 7.405, lng: 3.893 },
  { id: 'ibadan-agbowo', city: 'Ibadan', name: 'Agbowo / UI', lat: 7.443, lng: 3.9 },
  { id: 'ibadan-samonda', city: 'Ibadan', name: 'Samonda', lat: 7.435, lng: 3.897 },
  { id: 'ibadan-jericho', city: 'Ibadan', name: 'Jericho', lat: 7.4, lng: 3.865 },
  { id: 'ibadan-ring-road', city: 'Ibadan', name: 'Ring Road', lat: 7.37, lng: 3.885 },
  { id: 'ibadan-oluyole', city: 'Ibadan', name: 'Oluyole', lat: 7.36, lng: 3.87 },
  { id: 'ibadan-challenge', city: 'Ibadan', name: 'Challenge', lat: 7.35, lng: 3.875 },
  { id: 'ibadan-akobo', city: 'Ibadan', name: 'Akobo', lat: 7.43, lng: 3.97 },
  // Lagos
  { id: 'lagos-lekki-1', city: 'Lagos', name: 'Lekki Phase 1', lat: 6.4474, lng: 3.4723 },
  { id: 'lagos-vi', city: 'Lagos', name: 'Victoria Island', lat: 6.4281, lng: 3.4219 },
  { id: 'lagos-ikoyi', city: 'Lagos', name: 'Ikoyi', lat: 6.45, lng: 3.435 },
  { id: 'lagos-ajah', city: 'Lagos', name: 'Ajah', lat: 6.468, lng: 3.57 },
  { id: 'lagos-yaba', city: 'Lagos', name: 'Yaba', lat: 6.5095, lng: 3.3711 },
  { id: 'lagos-surulere', city: 'Lagos', name: 'Surulere', lat: 6.5, lng: 3.35 },
  { id: 'lagos-gbagada', city: 'Lagos', name: 'Gbagada', lat: 6.555, lng: 3.389 },
  { id: 'lagos-ikeja-gra', city: 'Lagos', name: 'Ikeja GRA', lat: 6.58, lng: 3.35 },
  { id: 'lagos-magodo', city: 'Lagos', name: 'Magodo', lat: 6.62, lng: 3.38 },
  { id: 'lagos-festac', city: 'Lagos', name: 'Festac', lat: 6.465, lng: 3.283 },
  // Abuja
  { id: 'abuja-central', city: 'Abuja', name: 'Central Area', lat: 9.057, lng: 7.489 },
  { id: 'abuja-wuse-2', city: 'Abuja', name: 'Wuse 2', lat: 9.079, lng: 7.479 },
  { id: 'abuja-maitama', city: 'Abuja', name: 'Maitama', lat: 9.088, lng: 7.495 },
  { id: 'abuja-asokoro', city: 'Abuja', name: 'Asokoro', lat: 9.043, lng: 7.527 },
  { id: 'abuja-garki', city: 'Abuja', name: 'Garki', lat: 9.03, lng: 7.487 },
  { id: 'abuja-utako', city: 'Abuja', name: 'Utako', lat: 9.07, lng: 7.445 },
  { id: 'abuja-jabi', city: 'Abuja', name: 'Jabi', lat: 9.07, lng: 7.43 },
  { id: 'abuja-gwarinpa', city: 'Abuja', name: 'Gwarinpa', lat: 9.11, lng: 7.4 },
  { id: 'abuja-kubwa', city: 'Abuja', name: 'Kubwa', lat: 9.155, lng: 7.322 },
  { id: 'abuja-lugbe', city: 'Abuja', name: 'Lugbe', lat: 8.98, lng: 7.38 },
];

export const areaById = (id: string): Area | undefined => AREAS.find((a) => a.id === id);
export const areaName = (id: string): string => areaById(id)?.name ?? 'Unknown area';
export const CITIES = ['Ibadan', 'Lagos', 'Abuja'] as const;
