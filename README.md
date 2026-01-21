# Party Reminder App

Create parties, share links, collect RSVPs, and send SMS reminders.

## Setup

```bash
npm install
npm start
```

Open http://localhost:3000

## SMS (Optional)

Copy `.env.example` to `.env` and add your Twilio credentials to enable text notifications.

## API

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/parties` | Create party (title, dateTime, location, description) |
| GET | `/api/parties/:id` | Get party with RSVPs |
| POST | `/api/parties/:id/rsvp` | Submit RSVP (name, phone, status) |
