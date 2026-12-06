
import { createGuards } from './guards.js';
import { openApiDocument } from './openapi.js';

function toNumber(value) {
  return value === undefined || value === '' ? undefined : Number(value);
}

function searchCriteria(query) {
  return {
    q: query.q,
    city: query.city,
    from: query.from,
    to: query.to,
    maxPriceCents: toNumber(query.maxPriceCents),
    onlyAvailable: query.onlyAvailable === 'true' || query.onlyAvailable === '1',
  };
}

export function registerApiRoutes(router, {
  eventService,
  bookingService,
  waitlistService,
  authService,
  authSecret,
  now,
}) {
  const { optionalUser, requireUser, requireRole } = createGuards({
    authSecret,
    now,
  });

  router.get('/openapi.json', () => ({
    status: 200,
    body: openApiDocument,
  }));

  // Accounts
  router.post('/api/auth/signup', async ({ body }) => ({
    status: 201,
    body: await authService.signup(body),
  }));

  router.post('/api/auth/login', async ({ body }) => ({
    status: 200,
    body: await authService.login(body),
  }));

  router.get('/api/auth/me', async ({ request }) => {
    const user = requireUser(request);
    return {
      status: 200,
      body: await authService.me(user.id, user.role),
    };
  });

  // Events
  router.post('/api/events', async ({ request, body }) => ({
    status: 201,
    body: await eventService.createEvent(
      requireRole(request, 'organizer').id,
      body,
    ),
  }));

  router.post('/api/events/:id/edit', async ({ request, params, body }) => ({
    status: 200,
    body: await eventService.editEvent(
      requireRole(request, 'organizer').id,
      params.id,
      body,
    ),
  }));

  router.get('/api/events', async ({ query }) => ({
    status: 200,
    body: await eventService.searchPublishedEventsPage(
      searchCriteria(query),
      query.sort || 'date',
      {
        limit: toNumber(query.limit),
        offset: toNumber(query.offset),
      },
    ),
  }));

  router.get('/api/my/events', async ({ request }) => ({
    status: 200,
    body: {
      events: await eventService.listOwnEvents(
        requireRole(request, 'organizer').id,
      ),
    },
  }));

  // Organizer dashboard
  router.get('/api/organizer/dashboard', async ({ request }) => {
    const organizerId = requireRole(request, 'organizer').id;

    const [events, bookings] = await Promise.all([
      eventService.listOwnEvents(organizerId),
      bookingService.listForOrganizer(organizerId),
    ]);

    const paidBookings = bookings.filter(
      (booking) => booking.status === 'paid',
    );

    return {
      status: 200,
      body: {
        summary: {
          totalEvents: events.length,
          publishedEvents: events.filter((event) => event.status === 'published').length,
          draftEvents: events.filter((event) => event.status === 'draft').length,
          ticketsSold: paidBookings.reduce((total, booking) => total + booking.quantity, 0),
          totalRevenueCents: paidBookings.reduce(
            (total, booking) => total + booking.amountCents,
            0,
          ),
          totalBookings: bookings.length,
        },
        events,
        recentBookings: bookings.slice(0, 10),
      },
    };
  });

  router.get('/api/events/:id', async ({ request, params }) => ({
    status: 200,
    body: await eventService.getEvent(
      optionalUser(request)?.id,
      params.id,
    ),
  }));

  router.post('/api/events/:id/tiers', async ({ request, params, body }) => ({
    status: 201,
    body: await eventService.addTier(
      requireRole(request, 'organizer').id,
      params.id,
      body,
    ),
  }));

  router.post('/api/events/:id/publish', async ({ request, params }) => ({
    status: 200,
    body: await eventService.publishEvent(
      requireRole(request, 'organizer').id,
      params.id,
    ),
  }));

  router.post('/api/events/:id/unpublish', async ({ request, params }) => ({
    status: 200,
    body: await eventService.unpublishEvent(
      requireRole(request, 'organizer').id,
      params.id,
    ),
  }));

  // Bookings
  router.post('/api/bookings', async ({ request, body }) => ({
    status: 201,
    body: await bookingService.book(
      requireRole(request, 'attendee').id,
      body,
    ),
  }));

  router.get('/api/bookings', async ({ request }) => ({
    status: 200,
    body: {
      bookings: await bookingService.listMine(
        requireRole(request, 'attendee').id,
      ),
    },
  }));

  router.get('/api/bookings/:reference', async ({ request, params }) => ({
    status: 200,
    body: await bookingService.getBooking(
      requireRole(request, 'attendee').id,
      params.reference,
    ),
  }));

  router.post('/api/bookings/:reference/pay', async ({ request, params, body }) => ({
    status: 200,
    body: await bookingService.pay(
      requireRole(request, 'attendee').id,
      params.reference,
      body,
    ),
  }));

  router.post('/api/bookings/:reference/cancel', async ({ request, params }) => ({
    status: 200,
    body: await bookingService.cancel(
      requireRole(request, 'attendee').id,
      params.reference,
    ),
  }));

  // Attendee waitlist
  router.post('/api/waitlist', async ({ request, body }) => ({
    status: 201,
    body: await waitlistService.join(
      requireRole(request, 'attendee').id,
      body,
    ),
  }));

  router.get('/api/waitlist', async ({ request }) => ({
    status: 200,
    body: {
      entries: await waitlistService.listMine(
        requireRole(request, 'attendee').id,
      ),
    },
  }));

  router.post('/api/waitlist/:id/accept', async ({ request, params }) => ({
    status: 200,
    body: await waitlistService.accept(
      requireRole(request, 'attendee').id,
      params.id,
    ),
  }));

  return router;
}
