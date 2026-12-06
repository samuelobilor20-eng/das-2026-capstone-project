
import * as api from '../api.js';
import { el, clear, formatMoney, formatDate } from '../ui.js';

const status = document.querySelector('#booking-status');
const list = document.querySelector('#bookings');

function bookingCard(booking) {
  const event = booking.event;

  const children = [
    el('h2', {
      text: event?.title ?? 'Event details unavailable',
    }),
    el('p', {
      class: 'meta',
      text: event
        ? `${event.city} · ${event.venue}`
        : 'Event location unavailable',
    }),
    el('p', {
      class: 'meta',
      text: event?.startsAt
        ? formatDate(event.startsAt)
        : 'Date unavailable',
    }),
    el('p', { text: `Ticket type: ${booking.tierName ?? 'N/A'}` }),
    el('p', { text: `Quantity: ${booking.quantity}` }),
    el('p', {
      class: 'price',
      text: `Amount: ${formatMoney(booking.amountCents)}`,
    }),
    el('p', { text: `Reference: ${booking.reference}` }),
    el('p', { text: `Status: ${booking.status}` }),
  ];

  if (booking.status === 'pending' || booking.status === 'paid') {
    const isPaid = booking.status === 'paid';

    const actionButton = el('button', {
      type: 'button',
      text: isPaid ? 'Request Refund' : 'Cancel Booking',
    });

    actionButton.addEventListener('click', async () => {
      const confirmed = window.confirm(
        isPaid
          ? 'Are you sure you want to request a refund for this booking?'
          : 'Are you sure you want to cancel this booking?'
      );

      if (!confirmed) return;

      actionButton.disabled = true;

      try {
        await api.cancelBooking(booking.reference);
        status.textContent = isPaid
          ? 'Refund processed successfully.'
          : 'Booking cancelled successfully.';

        await loadBookings();
      } catch (error) {
        status.textContent = `Action failed: ${error.message}`;
        actionButton.disabled = false;
      }
    });

    children.push(actionButton);
  }

  return el('li', { class: 'card' }, children);
}

async function loadBookings() {
  status.textContent = 'Loading your bookings…';
  clear(list);

  if (!api.currentUser()) {
    status.textContent = 'Please log in from the homepage to view your bookings.';
    return;
  }

  try {
    const { bookings } = await api.getBookings();

    if (!bookings || bookings.length === 0) {
      status.textContent = 'You have no bookings yet.';
      return;
    }

    status.textContent = `${bookings.length} booking(s) found.`;
    list.append(...bookings.map(bookingCard));
  } catch (error) {
    status.textContent = `Could not load bookings: ${error.message}`;
  }
}

await loadBookings();
