import { newId } from '../domain/ids.js';

const OFFER_MINUTES = 15;

export function createWaitlistService({ repository, now = () => new Date() }) {
  function getOwnEntry(userId, entryId) {
    const entry = repository.findWaitlistEntry(entryId);

    if (!entry || entry.userId !== userId) {
      throw Object.assign(new Error('Waitlist entry not found'), { code: 'NOT_FOUND' });
    }

    return entry;
  }

  async function join(userId, input) {
    const tier = repository.findTier(input.tierId);

    if (!tier) {
      throw Object.assign(new Error('Ticket tier not found'), { code: 'NOT_FOUND' });
    }

    const quantity = Number(input.quantity ?? 1);

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      throw Object.assign(new Error('Quantity must be between 1 and 10'), { code: 'VALIDATION_ERROR' });
    }

    if (tier.capacity - tier.sold >= quantity) {
      throw Object.assign(new Error('Tickets are still available'), { code: 'WAITLIST_NOT_NEEDED' });
    }

    const existing = repository.findActiveWaitlistEntry(tier.id, userId);

    if (existing) {
      throw Object.assign(new Error('You are already on this waitlist'), { code: 'ALREADY_EXISTS' });
    }

    return repository.insertWaitlistEntry({
      id: newId(),
      eventId: tier.eventId,
      tierId: tier.id,
      userId,
      quantity,
      status: 'queued',
      createdAt: now().toISOString(),
    });
  }

  async function listMine(userId) {
    return repository.listWaitlistForUser(userId);
  }

  async function offerNext(tierId) {
    repository.expireWaitlistOffers(now().toISOString());

    const next = repository.findNextQueuedWaitlistEntry(tierId);
    if (!next) return null;

    const currentTime = now();

    return repository.updateWaitlistEntry(next.id, {
      status: 'offered',
      offeredAt: currentTime.toISOString(),
      expiresAt: new Date(currentTime.getTime() + OFFER_MINUTES * 60 * 1000).toISOString(),
    });
  }

  async function accept(userId, entryId) {
    const entry = getOwnEntry(userId, entryId);

    repository.expireWaitlistOffers(now().toISOString());

    const current = repository.findWaitlistEntry(entryId);

    if (!current || current.status !== 'offered') {
      throw Object.assign(new Error('This offer is no longer available'), { code: 'OFFER_EXPIRED' });
    }

    const tier = repository.findTier(current.tierId);

    if (!tier || tier.capacity - tier.sold < current.quantity) {
      throw Object.assign(new Error('The offered tickets are no longer available'), { code: 'SOLD_OUT' });
    }

    const reserved = repository.reserveSeats(current.tierId, current.quantity);

    if (!reserved) {
      throw Object.assign(new Error('The offered tickets are no longer available'), { code: 'SOLD_OUT' });
    }

    const accepted = repository.updateWaitlistEntry(entry.id, {
      status: 'accepted',
      acceptedAt: now().toISOString(),
    });

    return {
      entry: accepted,
      message: 'Your waitlist offer has been accepted.',
    };
  }

  return { join, listMine, accept, offerNext };
}
