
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
    el('p', {
      text: `Ticket type: ${booking.tierName ?? 'N/A'}`,
    }),
    el('p', {
      text: `Quantity: ${booking.quantity}`,
    }),
    el('p', {
      class: 'price',
      text: `Amount: ${formatMoney(booking.amountCents)}`,
    }),
    el('p', {
      text: `Reference: ${booking.reference}`,
    }),
    el('p', {
      text: `Status: ${booking.status}`,
    }),
  ];

  if (booking.status === 'pending') {
    const cancelButton = el('button', {
      type: 'button',
      text: 'Cancel booking',
    });

    cancelButton.addEventListener('click', async () => {
      cancelButton.disabled = true;

      try {
        await api.cancelBooking(booking.reference);
        await loadBookings();
      } catch (error) {
        status.textContent = `Could not cancel booking: ${error.message}`;
        cancelButton.disabled = false;
      }
    });

    children.push(cancelButton);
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
