
const copy = (record) => (record === undefined ? undefined : structuredClone(record));

export function createMemoryRepository() {
  const users = new Map();
  const events = new Map();
  const tiers = new Map();
  const bookings = new Map();
  const waitlist = new Map();

  return {
    async insertUser(user) {
      if ([...users.values()].some((existing) => existing.email === user.email)) {
        throw new Error('UNIQUE constraint failed: users.email');
      }
      users.set(user.id, copy(user));
      return copy(user);
    },
    async findUserByEmail(email) {
      return copy([...users.values()].find((user) => user.email === email));
    },
    async findUserById(id) {
      return copy(users.get(id));
    },

    async insertEvent(event) {
      events.set(event.id, copy(event));
      return copy(event);
    },
    async findEvent(id) {
      return copy(events.get(id));
    },
    async updateEvent(event) {
      events.set(event.id, copy(event));
      return copy(event);
    },
    async listEvents() {
      return [...events.values()].map(copy);
    },
    async listEventsByOrganizer(organizerId) {
      return [...events.values()]
        .filter((event) => event.organizerId === organizerId)
        .map(copy);
    },

    async insertTier(tier) {
      tiers.set(tier.id, copy(tier));
      return copy(tier);
    },
    async findTier(id) {
      return copy(tiers.get(id));
    },
    async updateTier(tier) {
      tiers.set(tier.id, copy(tier));
      return copy(tier);
    },
    async listTiersForEvent(eventId) {
      return [...tiers.values()]
        .filter((tier) => tier.eventId === eventId)
        .map(copy);
    },

    async reserveSeats(tierId, quantity) {
      const tier = tiers.get(tierId);
      if (!tier || tier.sold + quantity > tier.capacity) return false;
      tier.sold += quantity;
      return true;
    },
    async releaseSeats(tierId, quantity) {
      const tier = tiers.get(tierId);
      if (!tier || tier.sold < quantity) return false;
      tier.sold -= quantity;
      return true;
    },

    async insertBooking(booking) {
      bookings.set(booking.reference, copy(booking));
      return copy(booking);
    },
    async findBookingByReference(reference) {
      return copy(bookings.get(reference));
    },
    async listBookingsForUser(userId) {
      return [...bookings.values()]
        .filter((booking) => booking.userId === userId)
        .reverse()
        .map(copy);
    },
    async listBookingsForOrganizer(organizerId) {
      return [...bookings.values()]
        .filter((booking) => events.get(booking.eventId)?.organizerId === organizerId)
        .reverse()
        .map(copy);
    },
    async updateBooking(booking) {
      bookings.set(booking.reference, copy(booking));
      return copy(booking);
    },

    // Waitlist methods
    async insertWaitlistEntry(entry) {
      const duplicate = [...waitlist.values()].some(
        (existing) =>
          existing.tierId === entry.tierId &&
          existing.userId === entry.userId &&
          ['queued', 'offered'].includes(existing.status),
      );

      if (duplicate) {
        throw new Error('User already has an active waitlist entry for this ticket tier');
      }

      waitlist.set(entry.id, copy(entry));
      return copy(entry);
    },

    async findWaitlistEntry(id) {
      return copy(waitlist.get(id));
    },

    async findActiveWaitlistEntry(tierId, userId) {
      return copy(
        [...waitlist.values()].find(
          (entry) =>
            entry.tierId === tierId &&
            entry.userId === userId &&
            ['queued', 'offered'].includes(entry.status),
        ),
      );
    },

    async listWaitlistForTier(tierId) {
      return [...waitlist.values()]
        .filter(
          (entry) =>
            entry.tierId === tierId &&
            ['queued', 'offered'].includes(entry.status),
        )
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map(copy);
    },

    async listWaitlistForUser(userId) {
      return [...waitlist.values()]
        .filter((entry) => entry.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(copy);
    },

    async findNextQueuedWaitlistEntry(tierId) {
      const next = [...waitlist.values()]
        .filter((entry) => entry.tierId === tierId && entry.status === 'queued')
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];

      return copy(next);
    },

    async updateWaitlistEntry(entry) {
      waitlist.set(entry.id, copy(entry));
      return copy(entry);
    },

    async expireWaitlistOffers(now) {
      let expired = 0;

      for (const entry of waitlist.values()) {
        if (
          entry.status === 'offered' &&
          entry.expiresAt &&
          entry.expiresAt <= now
        ) {
          entry.status = 'expired';
          expired += 1;
        }
      }

      return expired;
    },

    close() {},
  };
}
