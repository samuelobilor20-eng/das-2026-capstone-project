
import * as api from '../api.js';
import { el, clear, formatMoney, formatDate } from '../ui.js';

const dashboard = document.querySelector('#dashboard');

function showError(message) {
  clear(dashboard);
  dashboard.append(
    el('h1', { text: 'Organizer Dashboard' }),
    el('p', { class: 'error', role: 'alert', text: message }),
    el('p', {}, [el('a', { href: '/', text: 'Back to events' })]),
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
      el('p', { class: 'price', text: formatMoney(tier.priceCents) }),
    ])
  );

  return el('article', { class: 'card' }, [
    el('h2', { text: event.title }),
    el('p', {
      class: 'meta',
      text: `${event.city} · ${event.venue}`,
    }),
    el('p', { class: 'meta', text: formatDate(event.startsAt) }),
    el('p', { class: 'badge', text: event.status.toUpperCase() }),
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

function createEventModal() {
  const dialog = el('dialog', { class: 'event-modal' });
  const message = el('p', { class: 'error', role: 'alert' });

  const form = el('form', { class: 'event-form' }, [
    el('div', { class: 'modal-heading' }, [
      el('h2', { text: 'Create a New Event' }),
      el('button', {
        type: 'button',
        class: 'close-modal',
        text: '×',
        'aria-label': 'Close',
        onclick: () => dialog.close(),
      }),
    ]),

    el('label', { for: 'new-event-title', text: 'Event title' }),
    el('input', {
      id: 'new-event-title',
      name: 'title',
      required: true,
      maxlength: '120',
      placeholder: 'e.g. Lagos Tech Conference',
    }),

    el('label', { for: 'new-event-city', text: 'City' }),
    el('input', {
      id: 'new-event-city',
      name: 'city',
      required: true,
      placeholder: 'e.g. Lagos',
    }),

    el('label', { for: 'new-event-venue', text: 'Venue' }),
    el('input', {
      id: 'new-event-venue',
      name: 'venue',
      placeholder: 'Event venue',
    }),

    el('label', { for: 'new-event-date', text: 'Event date and time' }),
    el('input', {
      id: 'new-event-date',
      name: 'startsAt',
      type: 'datetime-local',
      required: true,
    }),

    el('h3', { text: 'Ticket information' }),

    el('label', { for: 'new-tier-name', text: 'Ticket type' }),
    el('input', {
      id: 'new-tier-name',
      name: 'tierName',
      required: true,
      value: 'General Admission',
    }),

    el('label', { for: 'new-tier-price', text: 'Ticket price (₦)' }),
    el('input', {
      id: 'new-tier-price',
      name: 'price',
      type: 'number',
      min: '0',
      step: '0.01',
      required: true,
      placeholder: '5000',
    }),

    el('label', { for: 'new-tier-capacity', text: 'Available tickets' }),
    el('input', {
      id: 'new-tier-capacity',
      name: 'capacity',
      type: 'number',
      min: '1',
      step: '1',
      required: true,
      placeholder: '100',
    }),

    el('label', { class: 'publish-choice' }, [
      el('input', {
        type: 'checkbox',
        name: 'publish',
        checked: true,
      }),
      ' Publish event immediately',
    ]),

    message,

    el('div', { class: 'modal-actions' }, [
      el('button', {
        type: 'button',
        text: 'Cancel',
        onclick: () => dialog.close(),
      }),
      el('button', {
        type: 'submit',
        class: 'primary',
        text: 'Create Event',
      }),
    ]),
  ]);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    message.textContent = '';

    const submitButton = form.querySelector('button[type="submit"]');
    const data = new FormData(form);

    const price = Number(data.get('price'));
    const priceCents = Math.round(price * 100);
    const capacity = Number(data.get('capacity'));
    const startsAt = new Date(data.get('startsAt'));

    if (!Number.isFinite(price) || price < 0 ||
        Math.abs(price * 100 - priceCents) > 0.000001) {
      message.textContent = 'Enter a valid ticket price with no more than 2 decimal places.';
      return;
    }

    if (!Number.isSafeInteger(priceCents) ||
        !Number.isInteger(capacity) || capacity < 1) {
      message.textContent = 'Enter a valid ticket price and ticket quantity.';
      return;
    }

    if (Number.isNaN(startsAt.getTime())) {
      message.textContent = 'Please select a valid event date and time.';
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = 'Creating...';

    try {
      const created = await api.createEvent({
        title: data.get('title').trim(),
        city: data.get('city').trim(),
        venue: data.get('venue').trim(),
        startsAt: startsAt.toISOString(),
      });

      await api.addEventTier(created.id, {
        name: data.get('tierName').trim(),
        priceCents,
        capacity,
      });

      if (data.get('publish') === 'on') {
        await api.publishEvent(created.id);
      }

      dialog.close();
      await loadDashboard('Event created successfully!');
    } catch (error) {
      message.textContent = error.message;
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = 'Create Event';
    }
  });

  dialog.append(form);
  document.body.append(dialog);

  return dialog;
}

let eventDialog;

async function loadDashboard(notice = '') {
  const user = api.currentUser();

  if (!user || user.role !== 'organizer') {
    showError('Please log in using the Organizer role.');
    return;
  }

  try {
    const data = await api.getOrganizerDashboard();
    const { summary, events, recentBookings } = data;

    clear(dashboard);

    const heading = el('div', { class: 'dashboard-heading' }, [
      el('div', {}, [
        el('h1', { text: 'Organizer Dashboard' }),
        el('p', { class: 'meta', text: `Welcome, ${user.name}` }),
      ]),
      el('button', {
        class: 'primary',
        text: '+ Create Event',
        onclick: () => eventDialog.showModal(),
      }),
    ]);

    dashboard.append(heading);

    if (notice) {
      dashboard.append(
        el('p', { class: 'success-message', role: 'status', text: notice }),
      );
    }

    dashboard.append(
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
        el('p', { class: 'status', text: 'You have not created any events yet.' }),
      );
    } else {
      dashboard.append(
        el('div', { class: 'event-list' }, events.map(eventCard)),
      );
    }

    dashboard.append(el('h2', { text: 'Recent Bookings' }));

    if (recentBookings.length === 0) {
      dashboard.append(
        el('p', { class: 'status', text: 'No bookings yet.' }),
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

eventDialog = createEventModal();
loadDashboard();
