# Event Ticketing and Booking – Course Capstone

**Organizers publish events. Attendees book tickets. Staff manage event check-ins.**

A full-stack event ticketing application built with HTML, CSS, JavaScript, Node.js and SQLite.

## Project Features

- Browse and search published events.
- View event details and available ticket tiers.
- User registration and login.
- Role-based access for attendees, organizers and staff.
- Create and manage event bookings.
- Mock ticket payments.
- View and manage personal bookings.
- Persistent SQLite database.
- REST API with OpenAPI documentation.
- Automated test suite.

**Note:** Payments are simulated. No real money is charged.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js |
| Database | SQLite |
| API | REST API |
| Testing | Node.js built-in test runner |

## Requirements

- Node.js 22.13.0 or newer
- Git
- VS Code or another code editor

Check your Node.js version:

```bash
node --version
```

## Installation and Setup

Follow these steps to run the project on your computer.

### 1. Clone the repository

```bash
git clone https://github.com/dejibimbolaAyo/das-2026-capstone-project.git
cd das-2026-capstone-project
```

### 2. Configure environment variables

Copy `.env.example` and rename the copy to `.env`.

Open `.env` and configure:

```ini
PORT=3000
AUTH_SECRET=your-own-long-random-secret
```

Each team member should use their own secret.

**Important:** Never upload or share your `.env` file. It contains private configuration.

### 3. Install dependencies

```bash
npm install
```

### 4. Seed the database

```bash
npm run seed
```

This creates the demo accounts and sample events in your local SQLite database.

Each team member should seed their own local database.

### 5. Start the application

```bash
npm start
```

Open your browser and visit:

http://localhost:3000

### Windows PowerShell users

If PowerShell blocks `npm`, use `npm.cmd` instead.

For example:

```powershell
npm.cmd install
npm.cmd run seed
npm.cmd start
```

## Demo Login Accounts

The following accounts are available after seeding.

| Role | Email |
|---|---|
| Attendee | attendee@demo.test |
| Organizer | organizer@demo.test |
| Staff | staff@demo.test |

**Password for all demo accounts:**

`demo-password-1`

## Mock Payment

The application uses simulated payment tokens:

- `tok_success` – successful payment.
- `tok_declined` – declined payment.

No real card details or money are required.

## Running Tests

To run the automated test suite:

```bash
npm test
```

On Windows PowerShell:

```powershell
npm.cmd test
```

## Other Available Commands

| Command | Purpose |
|---|---|
| `npm run demo` | Run the domain demonstration |
| `npm run benchmark` | Run the lookup performance benchmark |
| `npm run seed` | Create demo accounts and sample events |
| `npm run seed:bulk` | Generate additional sample events |
| `npm run oversell` | Demonstrate the overselling protection |
| `npm run export:openapi` | Export the OpenAPI documentation |

## API Documentation

Start the server and visit:

http://localhost:3000/docs

The OpenAPI specification is also available at:

http://localhost:3000/openapi.json

## Project Structure

```text
src/
  domain/         Core business rules
  services/       Application services
  db/             Database schema and connection
  repositories/   Data access
  lib/            Supporting services
  http/           HTTP server, router and routes

public/
  css/            Stylesheets
  js/             Frontend JavaScript
  index.html      Main application page
  event.html      Event details
  bookings.html   My bookings page

scripts/          Project scripts
docs/             Project documentation
test/             Automated tests

data/             Local SQLite database
```

## Important Notes for Team Members

1. Use Node.js 22.13.0 or newer.
2. Configure your own `.env` file using `.env.example`.
3. Run the database seed command on your own computer.
4. Never commit `.env`, passwords or database files.
5. Run the automated tests before submitting changes.
6. Keep the project files and folder structure intact.

## Git Contribution Guidelines

Work on the appropriate build branch, commit your changes, and open a pull request into `main`.

Do not push directly to `main`.

## The Nine Build Classes

The project was developed across nine milestones:

1. Domain core and booking rules.
2. Search, sorting and automated tests.
3. Application architecture and server setup.
4. REST API development.
5. SQLite integration and overselling protection.
6. Frontend development.
7. Authentication and role-based access.
8. Booking lifecycle, refunds and waitlists.
9. QR check-in, CI and security.

For detailed milestone requirements, see `docs/milestones.md` and the individual build documents.

---

**Event Ticketing and Booking – Group 8 Capstone Project**