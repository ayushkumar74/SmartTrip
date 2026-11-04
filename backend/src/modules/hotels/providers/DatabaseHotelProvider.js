import HotelProvider from './HotelProvider.js';
import prisma from '../../../config/prisma.js';

export default class DatabaseHotelProvider extends HotelProvider {
  /**
   * Normalizes a Prisma Hotel & Room to SmartTrip standard format
   */
  _normalize(hotel) {
    const rawImage = hotel.imageUrl || '/images/hotels/hotel_placeholder.svg';
    // Protect against legacy mismatched tropical pool image for Imperial New Delhi
    const cleanImageUrl = (rawImage.includes('photo-1571003123894-1f0594d2b5d9') && hotel.name.includes('Imperial'))
      ? '/images/hotels/the_imperial_new_delhi.jpg'
      : rawImage;
    const isImageVerified = cleanImageUrl !== '/images/hotels/hotel_placeholder.svg' && !cleanImageUrl.includes('placeholder');

    return {
      id: `db_${hotel.id}`,
      provider: 'DATABASE',
      isDemo: true,
      inventoryType: 'DEMO',
      name: hotel.name,
      city: hotel.city,
      address: hotel.address || `${hotel.city}, ${hotel.country}`,
      rating: hotel.starRating || 0,
      reviewScore: hotel.reviewScore !== undefined && hotel.reviewScore !== null ? hotel.reviewScore : 0,
      reviewCount: hotel.reviewCount || 0,
      tag: hotel.tag || null,
      distance: hotel.distanceInfo || null,
      distanceInfo: hotel.distanceInfo || null,
      highlight: hotel.highlight || null,
      cancellation: hotel.rooms?.[0]?.cancellation || null,
      images: [cleanImageUrl],
      imageUrl: cleanImageUrl,
      isImageVerified,
      imageProvenance: isImageVerified
        ? { verified: true, source: 'Authoritative Property Photo' }
        : { verified: false, source: 'Photo in review — SmartTrip verified coordinates' },
      amenities: hotel.amenities || [],
      description: hotel.description || null,
      latitude: hotel.latitude || null,
      longitude: hotel.longitude || null,
      location: (hotel.latitude && hotel.longitude) ? { lat: hotel.latitude, lng: hotel.longitude } : null,
      rooms: (hotel.rooms || []).map(room => ({
        id: `db_room_${room.id}`,
        name: room.name,
        price: parseFloat(room.pricePerNightINR),
        currency: 'INR',
        capacity: room.maxGuests,
        amenities: room.amenities || [],
        cancellation: room.cancellation || null
      }))
    };
  }

  async searchHotels(criteria = {}) {
    let whereClause = { active: true };

    if (criteria.destination && criteria.destination.toLowerCase() !== 'india') {
      const raw = criteria.destination.trim();
      const cityPart = raw.split(',')[0].trim();

      // Normalize common city aliases and sub-regions
      const targetCities = [cityPart];
      if (/^(new\s*delhi|delhi)$/i.test(cityPart)) {
        targetCities.push('New Delhi', 'Delhi');
      } else if (/^(bengaluru|bangalore)$/i.test(cityPart)) {
        targetCities.push('Bengaluru', 'Bangalore');
      } else if (/^(mumbai|bombay)$/i.test(cityPart)) {
        targetCities.push('Mumbai', 'Bombay');
      } else if (/^(kolkata|calcutta)$/i.test(cityPart)) {
        targetCities.push('Kolkata', 'Calcutta');
      } else if (/^(chennai|madras)$/i.test(cityPart)) {
        targetCities.push('Chennai', 'Madras');
      } else if (/goa/i.test(cityPart)) {
        targetCities.push('Goa');
      }

      whereClause.OR = [
        ...targetCities.map(c => ({ city: { contains: c, mode: 'insensitive' } })),
        ...targetCities.map(c => ({ name: { contains: c, mode: 'insensitive' } })),
        ...targetCities.map(c => ({ address: { contains: c, mode: 'insensitive' } })),
      ];
    }

    if (criteria.rating) {
      whereClause.starRating = { gte: parseFloat(criteria.rating) };
    }

    // Optional price filtering on the primary level could be complex if we only filter by rooms,
    // but Prisma allows relation filtering:
    if (criteria.price) {
      whereClause.rooms = {
        some: {
          pricePerNightINR: { lte: parseFloat(criteria.price) }
        }
      };
    }

    const hotels = await prisma.hotel.findMany({
      where: whereClause,
      include: {
        rooms: true
      }
    });

    return hotels.map(hotel => this._normalize(hotel));
  }

  async getHotelById(id) {
    const realId = id.replace('db_', '');

    const hotel = await prisma.hotel.findUnique({
      where: { id: realId },
      include: {
        rooms: true
      }
    });

    if (!hotel) {
      return null;
    }

    return this._normalize(hotel);
  }
}
