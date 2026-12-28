import type { CityId } from "@/models/profile";

export interface City {
  id: CityId;
  name: string;
  latitude: number;
  longitude: number;
}

/** India Standard Time, hours ahead of UTC. */
export const IST_OFFSET = 5.5;

export const CITIES: City[] = [
  { id: "thane", name: "Thane", latitude: 19.22, longitude: 72.98 },
  { id: "mumbai", name: "Mumbai", latitude: 19.08, longitude: 72.88 },
  { id: "pune", name: "Pune", latitude: 18.52, longitude: 73.86 },
  { id: "delhi", name: "Delhi", latitude: 28.61, longitude: 77.21 },
  { id: "bengaluru", name: "Bengaluru", latitude: 12.97, longitude: 77.59 },
  { id: "hyderabad", name: "Hyderabad", latitude: 17.39, longitude: 78.49 },
  { id: "chennai", name: "Chennai", latitude: 13.08, longitude: 80.27 },
  { id: "kolkata", name: "Kolkata", latitude: 22.57, longitude: 88.36 },
  { id: "ahmedabad", name: "Ahmedabad", latitude: 23.02, longitude: 72.57 },
];

export const CITY_BY_ID = Object.fromEntries(CITIES.map((c) => [c.id, c])) as Record<CityId, City>;
