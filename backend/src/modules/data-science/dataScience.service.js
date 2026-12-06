import prisma from '../../config/prisma.js';
import { env } from '../../config/env.js';
import { dataScienceClient } from './clients/dataScienceClient.js';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const stringOrNull = (value) => value === undefined || value === null || typeof value === 'string';
const cleanStrings = (value, field) => {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string' || !item.trim())) {
    throw new Error(`${field} must be an array of non-empty strings`);
  }
  return [...new Set(value.map((item) => item.trim()))].slice(0, 50);
};
const requireString = (value, field) => {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${field} is required`);
  return value.trim();
};
const requireDate = (value, field) => {
  const date = requireString(value, field);
  if (Number.isNaN(Date.parse(date))) throw new Error(`${field} is invalid`);
  return date;
};
const responseObject = (value) => {
  if (!isObject(value)) throw new Error('response must be an object');
  return value;
};
const recommendationResponse = (value) => {
  const body = responseObject(value);
  if (!Array.isArray(body.recommendations)) throw new Error('recommendations must be an array');
  return body;
};
const priceResponse = (value) => {
  const body = responseObject(value);
  if (!stringOrNull(body.currency) || (!body.prediction && !body.trend)) throw new Error('prediction or trend is required');
  return body;
};
const planResponse = (value) => {
  const body = responseObject(value);
  if (!Array.isArray(body.days)) throw new Error('days must be an array');
  return body;
};
const analyticsResponse = (value) => {
  const body = responseObject(value);
  if (!isObject(body.metrics) && !Array.isArray(body.metrics)) throw new Error('metrics must be an object or array');
  return body;
};

const validationError = (message) => Object.assign(new Error(message), { statusCode: 400 });

const BUDGET_LEVEL_MAP = {
  budget: 25000,
  'mid-range': 50000,
  midrange: 50000,
  luxury: 120000,
};

function normalizeRecommendationModeAndPayload(input = {}) {
  const hasExplicitPrefs =
    input.budget !== undefined ||
    input.interest !== undefined ||
    input.duration !== undefined ||
    input.travelType !== undefined ||
    input.travel_type !== undefined;

  if (hasExplicitPrefs) {
    const budgetNum = Number(input.budget);
    if (!Number.isFinite(budgetNum) || budgetNum <= 0) {
      throw validationError('Budget must be greater than 0');
    }

    const durationNum = Number(input.duration);
    if (!Number.isFinite(durationNum) || durationNum <= 0 || !Number.isInteger(durationNum)) {
      throw validationError('Duration must be a whole number of days greater than 0');
    }

    const interest = typeof input.interest === 'string' ? input.interest.trim() : '';
    const travelTypeRaw = input.travelType ?? input.travel_type;
    const travelType = typeof travelTypeRaw === 'string' ? travelTypeRaw.trim() : '';

    if (!interest || !travelType) {
      throw validationError('Please select budget, interest, duration, and travel type preferences');
    }

    return {
      isExplicitPrefs: true,
      flaskPayload: {
        budget: budgetNum,
        interest,
        duration: durationNum,
        travel_type: travelType,
      },
    };
  }

  // Legacy profile/search summary payload translation (when Flask service is configured)
  const travelStyles = cleanStrings(input.travelStyles, 'travelStyles') || [];
  const budgetKey = String(input.budgetLevel || 'mid-range').trim().toLowerCase();
  const mappedBudget = BUDGET_LEVEL_MAP[budgetKey] || 50000;
  const interest = travelStyles[0] || input.destination?.trim() || 'Beach';

  let duration = 5;
  if (input.startDate && input.endDate) {
    const startMs = Date.parse(requireDate(input.startDate, 'startDate'));
    const endMs = Date.parse(requireDate(input.endDate, 'endDate'));
    const diffDays = Math.ceil((endMs - startMs) / (1000 * 60 * 60 * 24));
    if (Number.isFinite(diffDays) && diffDays > 0) duration = Math.min(diffDays, 30);
  }

  return {
    isExplicitPrefs: false,
    flaskPayload: {
      budget: mappedBudget,
      interest,
      duration,
      travel_type: travelStyles.find((s) => /couple|friend|family|solo|honeymoon|business|religious|adventure/i.test(s)) || 'Family',
    },
  };
}

function normalizeFlaskResults(flaskBody, flaskPayload) {
  const rawList = Array.isArray(flaskBody?.recommendations) ? flaskBody.recommendations : [];
  const normalized = rawList.map((item, idx) => {
    const name = String(item.destination_name || item.name || '').trim();
    const country = String(item.country || '').trim();
    const activitiesStr = String(item.activities || '').trim();
    const activitiesList = activitiesStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const estimatedCost = Number(item.estimated_cost ?? item.budgetINR ?? 0);
    const score = Number(item.recommendation_score ?? item.score ?? 0);
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `dest-${idx}`;

    return {
      id: `rec_${idx}_${slug}`,
      name,
      destination_name: name,
      country,
      destination_type: String(item.destination_type || '').trim(),
      estimated_cost: estimatedCost,
      budgetINR: estimatedCost,
      currency: 'INR',
      duration: Number(item.duration ?? flaskPayload.duration),
      rating: Number(item.rating ?? 0),
      activities: activitiesStr,
      activitiesList,
      suitable_for: String(item.suitable_for || '').trim(),
      recommendation_score: score,
      score,
    };
  });

  return {
    count: Number(flaskBody?.count ?? normalized.length),
    recommendations: normalized,
    source: 'flask-weighted-scoring',
    isMlInference: false,
    engine: 'flask-pandas-filter-ranking',
    appliedPreferences: flaskPayload,
    note: 'Filtered and weighted-scored from SmartTrip 1,000-destination CSV dataset (rule-based ranking, not a trained ML model)',
  };
}

export const dataScienceService = {
  async getRecommendationHealth() {
    return dataScienceClient.health('recommendation', '/');
  },

  async getRecommendations(userId, input = {}) {
    if (!isObject(input)) throw validationError('request body must be an object');
    const { isExplicitPrefs, flaskPayload } = normalizeRecommendationModeAndPayload(input);

    const payload = {
      userId,
      destination: input.destination?.trim(),
      travelStyles: cleanStrings(input.travelStyles, 'travelStyles'),
      budgetLevel: input.budgetLevel?.trim(),
      startDate: input.startDate ? requireDate(input.startDate, 'startDate') : undefined,
      endDate: input.endDate ? requireDate(input.endDate, 'endDate') : undefined,
      searchContext: isObject(input.searchContext) ? input.searchContext : undefined,
    };

    if (env.DS_RECOMMENDATION_URL) {
      const flaskBody = await dataScienceClient.post(
        'recommendation',
        '/recommend',
        flaskPayload,
        recommendationResponse
      );
      return normalizeFlaskResults(flaskBody, flaskPayload);
    }

    // Fallback only when DS_RECOMMENDATION_URL is unconfigured (PostgreSQL destination catalog)
    const pref = await prisma.userPreference.findUnique({ where: { userId } });
    const preferredStyles = (
      isExplicitPrefs
        ? [flaskPayload.interest, flaskPayload.travel_type]
        : (payload.travelStyles?.length ? payload.travelStyles : pref?.travelStyles || [])
    ).map((s) => String(s).toLowerCase());
    const budgetLevel = (payload.budgetLevel || pref?.budgetLevel || '').toLowerCase();

    const destinations = await prisma.destination.findMany({
      include: { attractions: { take: 3 } },
    });

    let filtered = destinations;
    if (isExplicitPrefs) {
      filtered = destinations.filter((dest) => Number(dest.budgetINR || 35000) <= flaskPayload.budget);
    }

    const scored = filtered.map((dest) => {
      const themes = (dest.themes || []).map((t) => t.toLowerCase());
      const styleMatches = preferredStyles.filter((s) => themes.some((t) => t.includes(s) || s.includes(t))).length;
      const budgetINR = Number(dest.budgetINR || 35000);
      let budgetScore = 0;
      if (isExplicitPrefs) {
        budgetScore = Math.max(0, Math.round((1 - budgetINR / flaskPayload.budget) * 10));
      } else if (budgetLevel === 'budget' && budgetINR <= 35000) budgetScore = 2;
      else if (budgetLevel === 'mid-range' && budgetINR > 25000 && budgetINR <= 85000) budgetScore = 2;
      else if (budgetLevel === 'luxury' && budgetINR > 75000) budgetScore = 2;
      const destQueryMatch = payload.destination && dest.name.toLowerCase().includes(payload.destination.toLowerCase()) ? 3 : 0;
      const highlights = dest.attractions.map((a) => a.name);
      const score = styleMatches * 3 + budgetScore + destQueryMatch;
      return {
        id: dest.id,
        name: dest.name,
        destination_name: dest.name,
        country: dest.country,
        region: dest.region,
        description: dest.description,
        imageUrl: dest.imageUrl,
        bestTime: dest.bestTime,
        budgetINR,
        estimated_cost: budgetINR,
        currency: 'INR',
        duration: isExplicitPrefs ? flaskPayload.duration : 4,
        destination_type: dest.themes?.[0] || 'Curated',
        suitable_for: isExplicitPrefs ? flaskPayload.travel_type : 'All Travelers',
        rating: 4.5,
        themes: dest.themes,
        highlights,
        activitiesList: highlights,
        recommendation_score: score,
        score,
      };
    });

    scored.sort((a, b) => b.score - a.score);
    const sliced = scored.slice(0, 10);
    return {
      count: sliced.length,
      recommendations: sliced,
      source: 'database-rule-based',
      isMlInference: false,
      note: 'Rule-based database recommendations (Flask recommendation service URL is not configured)',
    };
  },

  async getPriceIntelligence(userId, input = {}) {
    if (!isObject(input)) throw new Error('request body must be an object');
    const payload = {
      userId,
      productType: requireString(input.productType, 'productType'),
      origin: input.origin?.trim(),
      destination: requireString(input.destination, 'destination'),
      travelDate: input.travelDate ? requireDate(input.travelDate, 'travelDate') : undefined,
      currency: requireString(input.currency, 'currency').toUpperCase(),
      historicalWindow: input.historicalWindow,
    };
    return dataScienceClient.post('priceIntelligence', '/predict', payload, priceResponse);
  },

  async generateTripPlan(userId, input = {}) {
    if (!isObject(input)) throw new Error('request body must be an object');
    const payload = {
      userId,
      destination: requireString(input.destination, 'destination'),
      startDate: requireDate(input.startDate, 'startDate'),
      endDate: requireDate(input.endDate, 'endDate'),
      budget: input.budget,
      currency: input.currency?.trim()?.toUpperCase(),
      travelStyles: cleanStrings(input.travelStyles, 'travelStyles'),
      interests: cleanStrings(input.interests, 'interests'),
      constraints: isObject(input.constraints) ? input.constraints : undefined,
    };
    return dataScienceClient.post('tripPlanner', '/plan', payload, planResponse);
  },

  async getAnalytics(userId, input = {}) {
    if (!isObject(input)) throw new Error('request body must be an object');
    const metrics = cleanStrings(input.metrics, 'metrics');
    if (!metrics?.length) throw new Error('metrics is required');
    const payload = {
      userId,
      metrics,
      dateFrom: input.dateFrom ? requireDate(input.dateFrom, 'dateFrom') : undefined,
      dateTo: input.dateTo ? requireDate(input.dateTo, 'dateTo') : undefined,
      groupBy: input.groupBy?.trim(),
    };
    return dataScienceClient.post('analytics', '/analyze', payload, analyticsResponse);
  },
};
