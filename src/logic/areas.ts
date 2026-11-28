// rough x/y in km from Helsinki center, not a real map

export type Area = { name: string; x: number; y: number }

export const AREAS: Record<string, Area> = {
  '00100': { name: 'Kamppi', x: 0, y: 0 },
  '00200': { name: 'Lauttasaari', x: -3, y: -1 },
  '00380': { name: 'Pitäjänmäki', x: -5, y: 4 },
  '00510': { name: 'Vallila', x: 2, y: 3 },
  '00700': { name: 'Malmi', x: 6, y: 10 },
  '00930': { name: 'Itäkeskus', x: 9, y: 4 },
  '01300': { name: 'Tikkurila', x: 8, y: 14 },
  '01600': { name: 'Myyrmäki', x: -4, y: 11 },
  '02100': { name: 'Tapiola', x: -9, y: 0 },
  '02600': { name: 'Leppävaara', x: -10, y: 4 },
}

export function areaName(postalCode: string): string {
  return AREAS[postalCode]?.name ?? postalCode
}

export function distanceKm(a: string, b: string): number {
  const pa = AREAS[a]
  const pb = AREAS[b]
  if (!pa || !pb) return Infinity
  return Math.hypot(pa.x - pb.x, pa.y - pb.y)
}

// about 2.5 min per km, same area = 0
export function travelMinutes(km: number): number {
  if (km === 0) return 0
  return Math.max(5, Math.round(km * 2.5))
}
