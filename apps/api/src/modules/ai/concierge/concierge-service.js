/**
 * @file concierge-service.js - Public AI Search Concierge (natural language -> public filters, ranking, explanation, compare)
 */

import { aiGateway } from '../gateway/ai-gateway.js';
import { aiToolRegistry } from '../tools/tool-registry.js';
import { buildSearchConciergePrompt } from '../prompts/search-concierge.v1.js';
import { checkPromptInjection } from '../guardrails/index.js';

const KNOWN_CITIES = ['pune', 'bengaluru', 'bangalore', 'kota', 'mumbai', 'delhi'];
const KNOWN_LOCALITIES = [
  'hinjawadi',
  'kothrud',
  'viman nagar',
  'wakad',
  'baner',
  'koramangala',
  'indiranagar',
  'hsr layout',
  'electronic city',
  'mahaveer nagar',
  'vigyan nagar',
  'dadabari',
];

/**
 * Deterministic NLP filter extractor when local LLM is unavailable or as sanity baseline
 * @param {string} rawQuery
 */
export function parseConciergeQueryFallback(rawQuery = '') {
  const q = rawQuery.toLowerCase();

  let kind = null;
  if (/\b(mess|tiffin|dabba|dining|food|meals?)\b/.test(q)) kind = 'MESS';
  else if (/\bhostel\b/.test(q)) kind = 'HOSTEL';
  else if (/\bpg\b|paying\s+guest/.test(q)) kind = 'PG';

  let genderPolicy = null;
  if (/\b(girls?|female|women|ladies)\b/.test(q)) genderPolicy = 'FEMALE';
  else if (/\b(boys?|male|men|gents)\b/.test(q)) genderPolicy = 'MALE';
  else if (/\b(co-?ed|unisex|all)\b/.test(q)) genderPolicy = 'COED';

  let maxRentPaise;
  const kMatch = q.match(/(?:under|below|max|upto|<=?)\s*(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d+)?)\s*k\b/);
  const fullMatch = q.match(/(?:under|below|max|upto|<=?)\s*(?:rs\.?|inr|₹)?\s*(\d{4,6})\b/);
  if (kMatch) {
    maxRentPaise = Math.round(parseFloat(kMatch[1]) * 1000 * 100);
  } else if (fullMatch) {
    maxRentPaise = parseInt(fullMatch[1], 10) * 100;
  }

  let city;
  for (const c of KNOWN_CITIES) {
    if (q.includes(c)) {
      city = c === 'bangalore' ? 'Bengaluru' : c.charAt(0).toUpperCase() + c.slice(1);
      break;
    }
  }

  let locality;
  for (const loc of KNOWN_LOCALITIES) {
    if (q.includes(loc)) {
      locality = loc
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      break;
    }
  }

  const cctvMonitored = /\bcctv|camera|security\b/.test(q) ? true : undefined;
  const verifiedOnly = /\bverified|trusted\b/.test(q) ? true : undefined;
  const intent = /\bcompare|vs|versus|difference\b/.test(q) ? 'COMPARE' : 'SEARCH';

  return {
    city,
    locality,
    kind,
    genderPolicy,
    maxRentPaise,
    cctvMonitored,
    verifiedOnly,
    intent,
    query: locality || city || '',
    explanation: `Matched ${kind || 'listings'}${locality ? ` near ${locality}` : ''}${city ? ` in ${city}` : ''}${maxRentPaise ? ` under ₹${Math.round(maxRentPaise / 100).toLocaleString('en-IN')}/mo` : ''}.`,
  };
}

export class ConciergeService {
  /**
   * Public AI Search Concierge entrypoint (public tools only: searchListings & compareListings)
   * @param {object} params
   * @param {string} params.query
   * @param {string[]} [params.compareListingIds]
   * @param {object} [caller]
   */
  async searchConcierge({ query, compareListingIds = [] }, caller = {}) {
    const injection = checkPromptInjection(query);
    if (!injection.safe) {
      return {
        blocked: true,
        explanation: injection.reason,
        filters: {},
        listings: [],
        comparison: [],
        aiLabel: 'Dormio AI Concierge',
        disclaimer: 'AI-assisted search using verified public listing data only.',
      };
    }

    const prompt = buildSearchConciergePrompt({ userQuery: query });
    const aiRes = await aiGateway.complete({
      system: prompt.system,
      user: prompt.user,
      isPersonal: false, // Public search queries contain no resident PII
      json: true,
      traceName: 'ai.search_concierge',
      fallback: () => parseConciergeQueryFallback(query),
    });

    const fallbackParsed = parseConciergeQueryFallback(query);
    const extracted = {
      ...fallbackParsed,
      ...(aiRes.parsed || {}),
    };

    const filters = {
      query: extracted.query || fallbackParsed.query,
      city: extracted.city || fallbackParsed.city,
      locality: extracted.locality || fallbackParsed.locality,
      kind: extracted.kind || fallbackParsed.kind || undefined,
      genderPolicy: extracted.genderPolicy || fallbackParsed.genderPolicy || undefined,
      maxRentPaise: extracted.maxRentPaise || fallbackParsed.maxRentPaise,
      cctvMonitored: extracted.cctvMonitored ?? fallbackParsed.cctvMonitored,
      verifiedOnly: extracted.verifiedOnly ?? fallbackParsed.verifiedOnly,
      sort: 'rating',
      limit: 6,
    };

    const searchRes = await aiToolRegistry.searchListings(filters, caller);
    let comparison = [];
    if (extracted.intent === 'COMPARE' || (compareListingIds && compareListingIds.length > 0)) {
      const compIds =
        compareListingIds.length > 0
          ? compareListingIds
          : searchRes.listings.slice(0, 3).map((l) => l.id);
      const compRes = await aiToolRegistry.compareListings(
        { listingIds: compIds, query: filters.query },
        caller
      );
      comparison = compRes.comparison || [];
    }

    return {
      blocked: false,
      intent: extracted.intent || 'SEARCH',
      filters,
      explanation: extracted.explanation || fallbackParsed.explanation,
      listings: searchRes.listings,
      comparison,
      provider: aiRes.provider,
      modelUsed: aiRes.model,
      latencyMs: aiRes.latencyMs,
      aiLabel: 'Dormio AI Concierge',
      disclaimer:
        'AI-assisted public listing recommendations. Verify room availability before booking.',
    };
  }
}

export const conciergeService = new ConciergeService();
