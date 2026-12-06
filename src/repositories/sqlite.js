
import { openDatabase } from '../db/connection.js';

function withoutNulls(record) {
  return Object.fromEntries(Object.entries(record).filter(([, value]) => value !== null));
}

const toUser = (row) =>
  row && {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    passwordHash: row.password_hash,
  };

const toEvent = (row) =>
  row && {
    id: row.id,
    organizerId: row.organizer_id,
    title: row.title,
    city: row.city,
    venue: row.venue,
    startsAt: row.starts_at,
    status: row.status,
  };

const toTier = (row) =>
  row && {
    id: row.id,
    eventId: row.event_id,
    name: row.name,
    priceCents: row.price_cents,
    capacity: row.capacity,
    sold: row.sold,
  };

const toBooking = (row) =>
  row &&
  withoutNulls({
    id: row.id,
    reference: row.reference,
    userId: row.user_id,
    eventId: row.event_id,
    tierId: row.tier_id,
    quantity: row.quantity,
    amountCents: row.amount_cents,
    status: row.status,
    chargeId: row.charge_id,
    createdAt: row.created_at,
    paidAt: row.paid_at,
    cancelledAt: row.cancelled_at,
  });

const toWaitlistEntry = (row) =>
  row &&
  withoutNulls({
    id: row.id,
    eventId: row.event_id,
    tierId: row.tier_id,
    userId: row.user_id,
    quantity: row.quantity,
    status: row.status,
    createdAt: row.created_at,
    offeredAt: row.offered_at,
    expiresAt: row.expires_at,
  });

export function createSqliteRepository({ path, db = openDatabase(path) } = {}) {
  const sql = {
    ensureUser: db.prepare('INSERT OR IGNORE INTO users (id) VALUES (?)'),
    insertUser: db.prepare(
      'INSERT INTO users (id, name, email, role, password_hash) VALUES (?, ?, ?, ?, ?)',
    ),
    findUserByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
    findUserById: db.prepare('SELECT * FROM users WHERE id = ?'),

    insertEvent: db.prepare(
      `INSERT INTO events (id, organizer_id, title, city, venue, starts_at, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ),
    findEvent: db.prepare('SELECT * FROM events WHERE id = ?'),
    updateEvent: db.prepare(
      `UPDATE events SET title = ?, city = ?, venue = ?, starts_at = ?, status = ?
       WHERE id = ?`,
    ),
    listEvents: db.prepare('SELECT * FROM events ORDER BY rowid'),
    listEventsByOrganizer: db.prepare(
      'SELECT * FROM events WHERE organizer_id = ? ORDER BY rowid',
    ),

    insertTier: db.prepare(
      `INSERT INTO ticket_tiers (id, event_id, name, price_cents, capacity, sold)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ),
    findTier: db.prepare('SELECT * FROM ticket_tiers WHERE id = ?'),
    updateTier: db.prepare(
      'UPDATE ticket_tiers SET name = ?, price_cents = ?, capacity = ?, sold = ? WHERE id = ?',
    ),
    listTiersForEvent: db.prepare(
      'SELECT * FROM ticket_tiers WHERE event_id = ? ORDER BY rowid',
    ),

    reserveSeats: db.prepare(
      'UPDATE ticket_tiers SET sold = sold + ? WHERE id = ? AND sold + ? <= capacity',
    ),
    releaseSeats: db.prepare(
      'UPDATE ticket_tiers SET sold = sold - ? WHERE id = ? AND sold >= ?',
    ),

    insertBooking: db.prepare(
      `INSERT INTO bookings (id, reference, user_id, event_id, tier_id, quantity, amount_cents,
                             status, charge_id, created_at, paid_at, cancelled_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ),
    findBookingByReference: db.prepare('SELECT * FROM bookings WHERE reference = ?'),
    listBookingsForUser: db.prepare(
      'SELECT * FROM bookings WHERE user_id = ? ORDER BY created_at DESC, rowid DESC',
    ),
    listBookingsForOrganizer: db.prepare(
      `SELECT bookings.*
       FROM bookings
       INNER JOIN events ON events.id = bookings.event_id
       WHERE events.organizer_id = ?
       ORDER BY bookings.created_at DESC, bookings.rowid DESC`,
    ),
    updateBooking: db.prepare(
      `UPDATE bookings SET status = ?, charge_id = ?, paid_at = ?, cancelled_at = ?
       WHERE reference = ?`,
    ),

    insertWaitlistEntry: db.prepare(
      `INSERT INTO waitlist
       (id, event_id, tier_id, user_id, quantity, status, created_at, offered_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ),
    findWaitlistEntry: db.prepare('SELECT * FROM waitlist WHERE id = ?'),
    findActiveWaitlistEntry: db.prepare(
      `SELECT * FROM waitlist
       WHERE tier_id = ? AND user_id = ? AND status IN ('queued', 'offered')
       LIMIT 1`,
    ),
    listWaitlistForTier: db.prepare(
      `SELECT * FROM waitlist
       WHERE tier_id = ? AND status IN ('queued', 'offered')
       ORDER BY created_at ASC, rowid ASC`,
    ),
    listWaitlistForUser: db.prepare(
      `SELECT * FROM waitlist
       WHERE user_id = ?
       ORDER BY created_at DESC, rowid DESC`,
    ),
    findNextQueuedWaitlistEntry: db.prepare(
      `SELECT * FROM waitlist
       WHERE tier_id = ? AND status = 'queued'
       ORDER BY created_at ASC, rowid ASC
       LIMIT 1`,
    ),
    updateWaitlistEntry: db.prepare(
      `UPDATE waitlist
       SET status = ?, offered_at = ?, expires_at = ?
       WHERE id = ?`,
    ),
    expireWaitlistOffers: db.prepare(
      `UPDATE waitlist
       SET status = 'expired'
       WHERE status = 'offered' AND expires_at <= ?`,
    ),
  };

  const findEvent = (id) => toEvent(sql.findEvent.get(id));
  const findTier = (id) => toTier(sql.findTier.get(id));
  const findBooking = (reference) => toBooking(sql.findBookingByReference.get(reference));

  return {
    async insertUser(user) {
      sql.insertUser.run(user.id, user.name, user.email, user.role, user.passwordHash);
      return toUser(sql.findUserById.get(user.id));
    },
    async findUserByEmail(email) {
      return toUser(sql.findUserByEmail.get(email));
    },
    async findUserById(id) {
      return toUser(sql.findUserById.get(id));
    },

    async insertEvent(event) {
      sql.ensureUser.run(event.organizerId);
      sql.insertEvent.run(
        event.id,
        event.organizerId,
        event.title,
        event.city,
        event.venue,
        event.startsAt,
        event.status,
      );
      return findEvent(event.id);
    },
    async findEvent(id) {
      return findEvent(id);
    },
    async updateEvent(event) {
      sql.updateEvent.run(
        event.title,
        event.city,
        event.venue,
        event.startsAt,
        event.status,
        event.id,
      );
      return findEvent(event.id);
    },
    async listEvents() {
      return sql.listEvents.all().map(toEvent);
    },
    async listEventsByOrganizer(organizerId) {
      return sql.listEventsByOrganizer.all(organizerId).map(toEvent);
    },

    async insertTier(tier) {
      sql.insertTier.run(tier.id, tier.eventId, tier.name, tier.priceCents, tier.capacity, tier.sold);
      return findTier(tier.id);
    },
    async findTier(id) {
      return findTier(id);
    },
    async updateTier(tier) {
      sql.updateTier.run(tier.name, tier.priceCents, tier.capacity, tier.sold, tier.id);
      return findTier(tier.id);
    },
    async listTiersForEvent(eventId) {
      return sql.listTiersForEvent.all(eventId).map(toTier);
    },

    async reserveSeats(tierId, quantity) {
      return sql.reserveSeats.run(quantity, tierId, quantity).changes === 1;
    },
    async releaseSeats(tierId, quantity) {
      return sql.releaseSeats.run(quantity, tierId, quantity).changes === 1;
    },

    async insertBooking(booking) {
      sql.ensureUser.run(booking.userId);
      sql.insertBooking.run(
        booking.id,
        booking.reference,
        booking.userId,
        booking.eventId,
        booking.tierId,
        booking.quantity,
        booking.amountCents,
        booking.status,
        booking.chargeId ?? null,
        booking.createdAt,
        booking.paidAt ?? null,
        booking.cancelledAt ?? null,
      );
      return findBooking(booking.reference);
    },
    async findBookingByReference(reference) {
      return findBooking(reference);
    },
    async listBookingsForUser(userId) {
      return sql.listBookingsForUser.all(userId).map(toBooking);
    },
    async listBookingsForOrganizer(organizerId) {
      return sql.listBookingsForOrganizer.all(organizerId).map(toBooking);
    },
    async updateBooking(booking) {
      sql.updateBooking.run(
        booking.status,
        booking.chargeId ?? null,
        booking.paidAt ?? null,
        booking.cancelledAt ?? null,
        booking.reference,
      );
      return findBooking(booking.reference);
    },

    async insertWaitlistEntry(entry) {
      sql.ensureUser.run(entry.userId);
      sql.insertWaitlistEntry.run(
        entry.id,
        entry.eventId,
        entry.tierId,
        entry.userId,
        entry.quantity,
        entry.status,
        entry.createdAt,
        entry.offeredAt ?? null,
        entry.expiresAt ?? null,
      );
      return toWaitlistEntry(sql.findWaitlistEntry.get(entry.id));
    },
    async findWaitlistEntry(id) {
      return toWaitlistEntry(sql.findWaitlistEntry.get(id));
    },
    async findActiveWaitlistEntry(tierId, userId) {
      return toWaitlistEntry(sql.findActiveWaitlistEntry.get(tierId, userId));
    },
    async listWaitlistForTier(tierId) {
      return sql.listWaitlistForTier.all(tierId).map(toWaitlistEntry);
    },
    async listWaitlistForUser(userId) {
      return sql.listWaitlistForUser.all(userId).map(toWaitlistEntry);
    },
    async findNextQueuedWaitlistEntry(tierId) {
      return toWaitlistEntry(sql.findNextQueuedWaitlistEntry.get(tierId));
    },
    async updateWaitlistEntry(entry) {
      sql.updateWaitlistEntry.run(
        entry.status,
        entry.offeredAt ?? null,
        entry.expiresAt ?? null,
        entry.id,
      );
      return toWaitlistEntry(sql.findWaitlistEntry.get(entry.id));
    },
    async expireWaitlistOffers(now) {
      return sql.expireWaitlistOffers.run(now).changes;
    },

    close() {
      if (db.isOpen) db.close();
    },
  };
}
