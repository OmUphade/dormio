import { bookingService } from './service.js';

export class BookingController {
  async createBooking(req, res, next) {
    try {
      const booking = await bookingService.createBookingRequest(req.user.id, req.body);
      res.status(201).json({ message: 'Booking request submitted', booking });
    } catch (err) {
      next(err);
    }
  }

  async decideBooking(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.body.propertyId;
      const { bookingId } = req.params;
      const updated = await bookingService.decideBooking(
        propertyId,
        bookingId,
        req.user.id,
        req.body
      );
      res.json({ message: 'Booking decision recorded', booking: updated });
    } catch (err) {
      next(err);
    }
  }

  async submitTokenPayment(req, res, next) {
    try {
      const { bookingId } = req.params;
      const updated = await bookingService.submitTokenPayment(req.user.id, bookingId, req.body);
      res.json({ message: 'Token payment UTR recorded', booking: updated });
    } catch (err) {
      next(err);
    }
  }

  async verifyTokenPayment(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.body.propertyId;
      const { bookingId } = req.params;
      const verified = await bookingService.verifyTokenPayment(
        propertyId,
        bookingId,
        req.user.id,
        req.body
      );
      res.json({ message: 'Token payment verification processed', booking: verified });
    } catch (err) {
      next(err);
    }
  }

  async allotBed(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.body.propertyId;
      const { bookingId } = req.params;
      const stay = await bookingService.allotBed(propertyId, bookingId, req.user.id, req.body);
      res.status(201).json({ message: 'Bed allotted and stay agreement created', stay });
    } catch (err) {
      next(err);
    }
  }

  async checkInResident(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.body.propertyId;
      const { stayId } = req.params;
      const stay = await bookingService.checkInResident(propertyId, stayId, req.user.id, req.body);
      res.json({ message: 'Resident checked in and activated', stay });
    } catch (err) {
      next(err);
    }
  }

  async getStayHub(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.query.propertyId;
      const hubData = await bookingService.getStayHub(req.user.id, propertyId);
      if (!hubData) {
        return res.status(404).json({ error: 'No active stay found for resident' });
      }
      res.json(hubData);
    } catch (err) {
      next(err);
    }
  }

  async requestTransfer(req, res, next) {
    try {
      const { stayId } = req.params;
      const updated = await bookingService.requestTransfer(req.user.id, stayId, req.body);
      res.json({ message: 'Room transfer request logged', stay: updated });
    } catch (err) {
      next(err);
    }
  }

  async submitVacateNotice(req, res, next) {
    try {
      const { stayId } = req.params;
      const updated = await bookingService.submitVacateNotice(req.user.id, stayId, req.body);
      res.json({ message: 'Vacate notice served', stay: updated });
    } catch (err) {
      next(err);
    }
  }

  async vacateAndRefund(req, res, next) {
    try {
      const propertyId = req.params.propertyId || req.body.propertyId;
      const { stayId } = req.params;
      const settled = await bookingService.vacateAndRefund(
        propertyId,
        stayId,
        req.user.id,
        req.body
      );
      res.json({ message: 'Stay vacated and deposit refund settled', stay: settled });
    } catch (err) {
      next(err);
    }
  }

  async cancelBooking(req, res, next) {
    try {
      const { bookingId } = req.params;
      const result = await bookingService.cancelBooking(req.user.id, bookingId);
      res.json({ message: 'Booking cancelled', ...result });
    } catch (err) {
      next(err);
    }
  }

  async getMyBookings(req, res, next) {
    try {
      const bookings = await bookingService.getMyBookings(req.user.id);
      res.json({ bookings });
    } catch (err) {
      next(err);
    }
  }

  async getMyStays(req, res, next) {
    try {
      const stays = await bookingService.getMyStays(req.user.id);
      res.json({ stays });
    } catch (err) {
      next(err);
    }
  }

  async rebook(req, res, next) {
    try {
      const { bookingId } = req.params;
      const { moveInDate } = req.body;
      const newBooking = await bookingService.rebook(req.user.id, bookingId, moveInDate);
      res.status(201).json({ message: 'Rebook request created', booking: newBooking });
    } catch (err) {
      next(err);
    }
  }

  async getPropertyBookings(req, res, next) {
    try {
      const bookings = await bookingService.getPropertyBookings(
        req.params.propertyId,
        req.query.status
      );
      res.json({ bookings });
    } catch (err) {
      next(err);
    }
  }

  async getPropertyStays(req, res, next) {
    try {
      const stays = await bookingService.getPropertyStays(req.params.propertyId, req.query.status);
      res.json({ stays });
    } catch (err) {
      next(err);
    }
  }

  async getBookingPolicies(req, res, next) {
    try {
      const policies = await bookingService.getBookingPolicies(req.params.propertyId);
      res.json({ policies });
    } catch (err) {
      next(err);
    }
  }

  async updateBookingPolicies(req, res, next) {
    try {
      const policies = await bookingService.upsertBookingPolicies(req.params.propertyId, req.body);
      res.json({ message: 'Booking policies updated', policies });
    } catch (err) {
      next(err);
    }
  }
}

export const bookingController = new BookingController();
