import axios from 'axios';

interface Coordinates {
  latitude: number;
  longitude: number;
}

interface LocationData {
  country: string;
  region: string;
  city: string;
  timezone: string;
  coordinates: Coordinates;
}

export class GeolocationService {
  private apiKey: string;
  private cache: Map<string, LocationData>;

  constructor() {
    this.apiKey = process.env.GEOLOCATION_API_KEY || '';
    this.cache = new Map();
  }

  async getLocationFromIP(ip: string): Promise<LocationData> {
    const cacheKey = `ip:${ip}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    try {
      const response = await axios.get(`https://api.ipgeolocation.io/ipgeo`, {
        params: {
          apiKey: this.apiKey,
          ip
        }
      });

      const locationData: LocationData = {
        country: response.data.country_name,
        region: response.data.state_prov,
        city: response.data.city,
        timezone: response.data.time_zone.name,
        coordinates: {
          latitude: parseFloat(response.data.latitude),
          longitude: parseFloat(response.data.longitude)
        }
      };

      this.cache.set(cacheKey, locationData);
      return locationData;
    } catch (error) {
      throw new Error('Failed to fetch location data');
    }
  }

  async reverseGeocode(coordinates: Coordinates): Promise<LocationData> {
    const cacheKey = `coords:${coordinates.latitude},${coordinates.longitude}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    try {
      const response = await axios.get(`https://api.opencagedata.com/geocode/v1/json`, {
        params: {
          key: this.apiKey,
          q: `${coordinates.latitude},${coordinates.longitude}`,
          pretty: 1
        }
      });

      const result = response.data.results[0];
      const locationData: LocationData = {
        country: result.components.country,
        region: result.components.state || result.components.region,
        city: result.components.city || result.components.town,
        timezone: result.annotations.timezone.name,
        coordinates
      };

      this.cache.set(cacheKey, locationData);
      return locationData;
    } catch (error) {
      throw new Error('Failed to reverse geocode coordinates');
    }
  }

  calculateDistance(coord1: Coordinates, coord2: Coordinates): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRad(coord2.latitude - coord1.latitude);
    const dLon = this.toRad(coord2.longitude - coord1.longitude);
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRad(coord1.latitude)) * Math.cos(this.toRad(coord2.latitude)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  isWithinRadius(center: Coordinates, point: Coordinates, radiusKm: number): boolean {
    const distance = this.calculateDistance(center, point);
    return distance <= radiusKm;
  }

  async getNearbyLocations(coordinates: Coordinates, radiusKm: number, type: string): Promise<any[]> {
    try {
      const response = await axios.get(`https://api.foursquare.com/v3/places/search`, {
        headers: {
          Authorization: process.env.FOURSQUARE_API_KEY || ''
        },
        params: {
          ll: `${coordinates.latitude},${coordinates.longitude}`,
          radius: radiusKm * 1000,
          categories: type,
          limit: 50
        }
      });

      return response.data.results;
    } catch (error) {
      throw new Error('Failed to fetch nearby locations');
    }
  }

  clearCache(): void {
    this.cache.clear();
  }
}
