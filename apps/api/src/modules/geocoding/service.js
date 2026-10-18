import { eq, ilike, or } from 'drizzle-orm';
import { db } from '../../infra/db.js';
import { geocodeCache, placesSeed } from '../../db/schema/geocoding.js';
import { logger } from '../../infra/logger.js';

export class GeocodingService {
  /**
   * Geocode a text query (address, locality, college) with DB caching
   * @param {string} query
   * @returns {Promise<Array<object>>}
   */
  async geocode(query) {
    if (!query || typeof query !== 'string' || !query.trim()) {
      return [];
    }

    const cleanQuery = query.trim().toLowerCase();

    // 1. Check DB Cache
    try {
      const cached = await db
        .select()
        .from(geocodeCache)
        .where(eq(geocodeCache.query, cleanQuery))
        .limit(1);

      if (cached.length > 0) {
        return [
          {
            displayName: cached[0].displayName,
            lat: parseFloat(cached[0].lat),
            lng: parseFloat(cached[0].lng),
            address: cached[0].address,
            fromCache: true,
          },
        ];
      }
    } catch (err) {
      logger.warn({ err: err.message }, 'Failed to read from geocodeCache');
    }

    // 2. Check places_seed local fallback
    try {
      const localMatches = await db
        .select()
        .from(placesSeed)
        .where(
          or(
            ilike(placesSeed.name, `%${cleanQuery}%`),
            ilike(placesSeed.cityName, `%${cleanQuery}%`)
          )
        )
        .limit(5);

      if (localMatches.length > 0) {
        return localMatches.map((place) => ({
          displayName: `${place.name}, ${place.cityName}`,
          lat: parseFloat(place.lat),
          lng: parseFloat(place.lng),
          address: { city: place.cityName, locality: place.name },
          category: place.category,
          fromSeed: true,
        }));
      }
    } catch (err) {
      logger.warn({ err: err.message }, 'Failed to query placesSeed');
    }

    // 3. Query OpenStreetMap Nominatim with proper User-Agent
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        cleanQuery
      )}&countrycodes=in&limit=5&addressdetails=1`;

      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Dormio-Platform/1.0 (contact@dormio.in; accommodation marketplace)',
        },
      });

      if (res.ok) {
        const results = await res.json();
        if (Array.isArray(results) && results.length > 0) {
          const top = results[0];
          // Cache in DB asynchronously
          db.insert(geocodeCache)
            .values({
              query: cleanQuery,
              displayName: top.display_name,
              lat: String(top.lat),
              lng: String(top.lon),
              address: top.address || {},
              rawResponse: top,
            })
            .catch((insertErr) => {
              logger.warn({ err: insertErr.message }, 'Failed to write to geocodeCache');
            });

          return results.map((item) => ({
            displayName: item.display_name,
            lat: parseFloat(item.lat),
            lng: parseFloat(item.lon),
            address: item.address || {},
            fromCache: false,
          }));
        }
      }
    } catch (netErr) {
      logger.warn({ err: netErr.message }, 'Network fetch to Nominatim failed, returning empty');
    }

    return [];
  }

  /**
   * Search places seed for autocomplete suggestions
   * @param {string} query
   * @param {string} [city]
   */
  async searchSeed(query, city) {
    if (!query || query.length < 2) return [];

    try {
      const conditions = [ilike(placesSeed.name, `%${query}%`)];
      if (city) {
        conditions.push(ilike(placesSeed.cityName, `%${city}%`));
      }

      const rows = await db
        .select()
        .from(placesSeed)
        .where(or(...conditions))
        .limit(10);

      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        cityName: r.cityName,
        category: r.category,
        lat: parseFloat(r.lat),
        lng: parseFloat(r.lng),
      }));
    } catch (err) {
      logger.error({ err: err.message }, 'searchSeed error');
      return [];
    }
  }
}

export const geocodingService = new GeocodingService();
