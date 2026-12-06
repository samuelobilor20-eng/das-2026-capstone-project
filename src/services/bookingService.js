import { assertTransition } from '../domain/bookingStateMachine.js';
import { DomainError } from '../domain/errors.js';
import { newId, referenceCode } from '../domain/ids.js';
import { requireQuantity, requireText, soldOutError } from '../domain/validation.js';
import { requireActor } from './eventService.js';

function toPublicBooking(booking) {
  const { id, userId, chargeId, ...visible } = booking;
  return visible;
}

export function createBookingService({ repository, paymentGateway, now = () => new Date() }) {
  async function getOwnBooking(actorId, reference) {
    const booking = await repository.findBookingByReference(String(reference).toUpperCase());

    if (!booking) {
      throw new DomainError('NOT_FOUND', 'Booking not found');
    }

    if (booking.userId !== actorId) {
      throw new DomainError('FORBIDDEN', 'Only the person who made this booking can do that');
    }

    return booking;
  }

  async function uniqueReference() {
    let reference;

    do {
      reference = referenceCode();
    } while (await repository.findBookingByReference(reference));

    return reference;
  }

  return {
    async book(actorId, input) {
      const userId = requireActor(actorId);

      if (input === null || typeof input !== 'object' || Array.isArray(input)) {
        throw new DomainError('VALIDATION', 'Request body must be a JSON object');
      }

      const { tierId, quantity } = input;

      requireText(tierId, 'tierId');
      requireQuantity(quantity);

      const tier = await repository.findTier(tierId);

      if (!tier) {
        throw new DomainError('NOT_FOUND', 'Ticket tier not found');
      }

      const event = await repository.findEvent(tier.eventId);

      if (!event || event.status !== 'published') {
        throw new DomainError('INVALID_STATE', 'This event is not open for booking');
      }

      if (!(await repository.reserveSeats(tierId, quantity))) {
        throw soldOutError((await repository.findTier(tierId)) ?? tier);
      }

      const booking = {
        id: newId(),
        reference: await uniqueReference(),
        userId,
        eventId: event.id,
        tierId,
        quantity,
        amountCents: tier.priceCents * quantity,
        status: 'pending',
        createdAt: now().toISOString(),
      };

      try {
        return toPublicBooking(await repository.insertBooking(booking));
      } catch (error) {
        await repository.releaseSeats(tierId, quantity);
        throw error;
      }
    },

    async listMine(actorId) {
      const bookings = await repository.listBookingsForUser(requireActor(actorId));

      return Promise.all(
        bookings.map(async (booking) => {
          const [event, tier] = await Promise.all([
            repository.findEvent(booking.eventId),
            repository.findTier(booking.tierId),
          ]);

          return {
            ...toPublicBooking(booking),
            event: event && {
              title: event.title,
              city: event.city,
              venue: event.venue,
              startsAt: event.startsAt,
            },
            tierName: tier?.name,
          };
        }),
      );
    },

    async listForOrganizer(actorId) {
      const bookings = await repository.listBookingsForOrganizer(requireActor(actorId));

      return Promise.all(
        bookings.map(async (booking) => {
          const [event, tier] = await Promise.all([
            repository.findEvent(booking.eventId),
            repository.findTier(booking.tierId),
          ]);

          return {
            reference: booking.reference,
            eventId: booking.eventId,
            eventTitle: event?.title,
            tierName: tier?.name,
            quantity: booking.quantity,
            amountCents: booking.amountCents,
            status: booking.status,
            createdAt: booking.createdAt,
            paidAt: booking.paidAt,
          };
        }),
      );
    },

    async getBooking(actorId, reference) {
      return toPublicBooking(
        await getOwnBooking(requireActor(actorId), reference)
      );
    },

    async pay(actorId, reference, input) {
      const booking = await getOwnBooking(actorId, reference);

      assertTransition(booking.status, 'paid');

      const paymentToken = requireText(input?.paymentToken, 'paymentToken');

      const charge = await paymentGateway.charge({
        amountCents: booking.amountCents,
        paymentToken,
        idempotencyKey: booking.reference,
      });

      if (charge.status !== 'succeeded') {
        throw new DomainError(
          'PAYMENT_DECLINED',
          'The card was declined. Try another card.'
        );
      }

      const paid = {
        ...booking,
        status: 'paid',
        chargeId: charge.chargeId,
        paidAt: now().toISOString(),
      };

      return toPublicBooking(await repository.updateBooking(paid));
    },

    async cancel(actorId, reference) {
      const booking = await getOwnBooking(actorId, reference);

      if (booking.status === 'pending') {
        assertTransition(booking.status, 'cancelled');

        const cancelled = {
          ...booking,
          status: 'cancelled',
          cancelledAt: now().toISOString(),
        };

        await repository.releaseSeats(booking.tierId, booking.quantity);

        return toPublicBooking(await repository.updateBooking(cancelled));
      }

      if (booking.status === 'paid') {
        assertTransition(booking.status, 'refunded');

        if (!booking.chargeId) {
          throw new DomainError(
            'INVALID_STATE',
            'Payment record is missing; refund cannot be processed'
          );
        }

        if (typeof paymentGateway.refund !== 'function') {
          throw new DomainError(
            'INVALID_STATE',
            'Refund service is unavailable'
          );
        }

        const refund = await paymentGateway.refund({
          chargeId: booking.chargeId,
          idempotencyKey: `${booking.reference}:refund`,
        });

        if (refund.status !== 'succeeded') {
          throw new DomainError(
            'REFUND_FAILED',
            'Refund could not be completed. Please try again.'
          );
        }

        const refunded = {
          ...booking,
          status: 'refunded',
          cancelledAt: now().toISOString(),
        };

        await repository.releaseSeats(booking.tierId, booking.quantity);

        return toPublicBooking(await repository.updateBooking(refunded));
      }

      throw new DomainError(
        'INVALID_TRANSITION',
        'This booking cannot be cancelled or refunded'
      );
    },
  };
}