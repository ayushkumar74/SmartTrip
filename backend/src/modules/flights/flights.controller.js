import { flightService } from './flights.service.js';
import { sendSuccess, sendError } from '../../utils/apiResponse.js';
import { userService } from '../users/users.service.js';
import { validateFlightSearch } from '../../utils/requestValidation.js';

export const flightController = {
  async searchFlights(req, res) {
    try {
      const validated = validateFlightSearch(req.query);
      const { from, to, date, returnDate, cabinClass, sortBy, sortOrder, adults, passengers, children, infants } = validated;
      
      const flights = await flightService.searchFlights({
        ...validated,
        from,
        to,
        date,
        returnDate,
        cabinClass,
        sortBy,
        sortOrder,
        adults,
        passengers,
        children,
        infants,
        source: req.query.source || req.query.provider || 'auto'
      });

      if (req.user) {
        try {
          await userService.recordSearch(req.user.id, 'flight', { from, to, date, cabinClass });
        } catch (historyError) {
          console.error('[Flight Search History Error]:', historyError.message);
        }
      }

      return sendSuccess(res, 200, 'Flights retrieved successfully', {
        flights,
        isLive: flights.isLive ?? false,
        providerSource: flights.providerSource || 'database',
        demoFlights: flights.demoFlights || []
      });
    } catch (error) {
      console.error('[Flight Search Error]:', error);
      return sendError(res, error.statusCode || 500, error.message);
    }
  },

  async getFareCalendar(req, res) {
    try {
      const { from, to, date, adults, class: cabinClass, source: requestedSource = 'auto' } = req.query;
      if (!from || !to || !date) {
        return sendError(res, 400, 'from, to, and date are required for fare calendar');
      }

      const result = await flightService.getFareCalendar({ from, to, date, adults, cabinClass, source: requestedSource });
      const calendar = Array.isArray(result) ? result : (result.calendar || []);
      const isLive = result.isLive ?? calendar.some(c => c.isLive);
      const source = result.source ?? (isLive ? 'Live' : 'Demo');
      return sendSuccess(res, 200, 'Fare calendar retrieved', { calendar, isLive, source });
    } catch (error) {
      console.error('[Fare Calendar Error]:', error);
      return sendError(res, error.statusCode || 500, error.message);
    }
  },

  async getFlightDetails(req, res) {
    try {
      const { id } = req.params;
      const flight = await flightService.getFlightDetails(id);
      
      return sendSuccess(res, 200, 'Flight details retrieved successfully', { flight });
    } catch (error) {
      console.error('[Flight Details Error]:', error);
      return sendError(res, error.statusCode || (error.message.includes('not found') ? 404 : 500), error.message);
    }
  },

  async getFlightSeats(req, res) {
    try {
      const { id } = req.params;
      const seats = await flightService.getFlightSeats(id);
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      return sendSuccess(res, 200, 'Flight seat availability retrieved successfully', seats);
    } catch (error) {
      console.error('[Flight Seats Error]:', error);
      return sendError(res, error.statusCode || (error.message.includes('not found') ? 404 : 500), error.message);
    }
  }
};
