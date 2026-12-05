
import * as api from '../api.js';
import { el, clear, formatMoney, formatDate } from '../ui.js';

const dashboard = document.querySelector('#dashboard');

function showError(message) {
  clear(dashboard);
  dashboard.append(
    el('h1', { text: 'Organizer Dashboard' }),
    el('p', { class: 'error', role: 'alert', text: message }),
    el('p', {}, [
      el('a', { href: '/', text: 'Back to events' }),
    ]),
  );
}

function summaryCard(title, value) {
  return el('section', { class: 'card' }, [
    el('p', { class: 'meta', text: title }),
    el('h2', { text: String(value) }),
  ]);
}

function eventCard(event) {
  const tiers = event.tiers.map((tier) =>
    el('li', {}, [
      el('strong', { text: tier.name }),
      el('p', {
        class: 'meta',
        text: `${tier.sold} sold · ${tier.capacity} total · ${tier.seatsLeft} remaining`,
      }),
      el('p', {
        class: 'price',
        text: formatMoney(tier.priceCents),
      }),
    ])
  );

  return el('article', { class: 'card' }, [
    el('h2', { text: event.title }),
    el('p', {
      class: 'meta',
      text: `${event.city} · ${event.venue}`,
    }),
    el('p', {
      class: 'meta',
      text: formatDate(event.startsAt),
    }),
    el('p', {
      class: 'badge',
      text: event.status.toUpperCase(),
    }),
    el('h3', { text: 'Ticket tiers' }),
    el('ul', { class: 'tier-list' }, tiers),
    el('p', {}, [
      el('a', {
        href: `/event?id=${encodeURIComponent(event.id)}`,
        text: 'View event',
      }),
    ]),
  ]);
}

function bookingRow(booking) {
  return el('tr', {}, [
    el('td', { text: booking.reference }),
    el('td', { text: booking.eventTitle || 'Unknown event' }),
    el('td', { text: booking.tierName || 'Unknown ticket' }),
    el('td', { text: String(booking.quantity) }),
    el('td', { text: formatMoney(booking.amountCents) }),
    el('td', { text: booking.status.toUpperCase() }),
  ]);
}

async function loadDashboard() {
  const user = api.currentUser();

  if (!user) {
    showError('Please log in with an organizer account first.');
    return;
  }

  if (user.role !== 'organizer') {
    showError('This dashboard is only available to organizer accounts. Log in using the Organizer role.');
    return;
  }

  try {
    const data = await api.getOrganizerDashboard();
    const { summary, events, recentBookings } = data;

    clear(dashboard);

    dashboard.append(
      el('h1', { text: 'Organizer Dashboard' }),
      el('p', {
        class: 'meta',
        text: `Welcome, ${user.name}`,
      }),
      el('h2', { text: 'Overview' }),
      el('div', { class: 'dashboard-grid' }, [
        summaryCard('Total events', summary.totalEvents),
        summaryCard('Published events', summary.publishedEvents),
        summaryCard('Draft events', summary.draftEvents),
        summaryCard('Tickets sold', summary.ticketsSold),
        summaryCard('Total bookings', summary.totalBookings),
        summaryCard('Total revenue', formatMoney(summary.totalRevenueCents)),
      ]),
      el('h2', { text: 'My Events' }),
    );

    if (events.length === 0) {
      dashboard.append(
        el('p', {
          class: 'status',
          text: 'You have not created any events yet.',
        }),
      );
    } else {
      dashboard.append(
        el('div', { class: 'event-list' }, events.map(eventCard)),
      );
    }

    dashboard.append(
      el('h2', { text: 'Recent Bookings' }),
    );

    if (recentBookings.length === 0) {
      dashboard.append(
        el('p', {
          class: 'status',
          text: 'No bookings yet.',
        }),
      );
    } else {
      const table = el('table', { class: 'dashboard-table' }, [
        el('thead', {}, [
          el('tr', {}, [
            el('th', { text: 'Reference' }),
            el('th', { text: 'Event' }),
            el('th', { text: 'Ticket' }),
            el('th', { text: 'Quantity' }),
            el('th', { text: 'Amount' }),
            el('th', { text: 'Status' }),
          ]),
        ]),
        el('tbody', {}, recentBookings.map(bookingRow)),
      ]);

      dashboard.append(table);
    }
  } catch (error) {
    showError(`Could not load organizer dashboard: ${error.message}`);
  }
}

loadDashboard();
