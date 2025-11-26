import type { Coordinates } from './types';

const toRadians = (deg: number) => (deg * Math.PI) / 180;
const toDegrees = (rad: number) => (rad * 180) / Math.PI;

/**
 * Calculates the distance between two coordinates in meters using the Haversine formula.
 */
export const getDistance = (coord1: Coordinates, coord2: Coordinates): number => {
  const R = 6371e3; // metres
  const φ1 = toRadians(coord1.latitude);
  const φ2 = toRadians(coord2.latitude);
  const Δφ = toRadians(coord2.latitude - coord1.latitude);
  const Δλ = toRadians(coord2.longitude - coord1.longitude);

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // in metres
};

/**
 * Generates a random coordinate within a given radius (in meters) from a center point.
 */
export const generateRandomLocation = (center: Coordinates, radiusInMeters: number): Coordinates => {
  const y0 = center.latitude;
  const x0 = center.longitude;

  // Convert radius from meters to degrees
  const rd = radiusInMeters / 111300; // about 111300 meters in one degree

  const u = Math.random();
  const v = Math.random();

  const w = rd * Math.sqrt(u);
  const t = 2 * Math.PI * v;
  const x = w * Math.cos(t);
  const y = w * Math.sin(t);

  // Adjust the x-coordinate for the shrinking of the east-west distances
  const new_x = x / Math.cos(toRadians(y0));

  const foundLatitude = y + y0;
  const foundLongitude = new_x + x0;

  return { latitude: foundLatitude, longitude: foundLongitude };
};


/**
 * Calculates the initial bearing (in degrees) from start to end coordinates.
 */
export const getBearing = (start: Coordinates, end: Coordinates): number => {
  const φ1 = toRadians(start.latitude);
  const λ1 = toRadians(start.longitude);
  const φ2 = toRadians(end.latitude);
  const λ2 = toRadians(end.longitude);
  const Δλ = λ2 - λ1;

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const θ = Math.atan2(y, x);

  return (toDegrees(θ) + 360) % 360; // in degrees
};


/**
 * Moves a coordinate by a certain distance (in meters) along a given bearing (in degrees).
 */
export const moveCoordinate = (coord: Coordinates, distanceMeters: number, bearingDegrees: number): Coordinates => {
    const R = 6371e3; // Earth's radius in meters
    const δ = distanceMeters / R; // angular distance in radians
    const θ = toRadians(bearingDegrees);
    
    const φ1 = toRadians(coord.latitude);
    const λ1 = toRadians(coord.longitude);

    const φ2 = Math.asin(Math.sin(φ1) * Math.cos(δ) + Math.cos(φ1) * Math.sin(δ) * Math.cos(θ));
    
    let λ2 = λ1 + Math.atan2(Math.sin(θ) * Math.sin(δ) * Math.cos(φ1), Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2));
    
    // Normalize λ2 to -π to +π
    λ2 = (λ2 + 3 * Math.PI) % (2 * Math.PI) - Math.PI; 

    return {
        latitude: toDegrees(φ2),
        longitude: toDegrees(λ2),
    };
};