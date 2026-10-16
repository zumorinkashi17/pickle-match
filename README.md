# Pickle Match

A full-stack web application for finding and organizing pickleball matches. Built with React (frontend) and Node.js/Express (backend).

## Features

- **User Authentication**: Register, login, and manage profiles
- **Session Management**: Create, browse, and join pickleball sessions
- **Venue Discovery**: Find and review pickleball courts
- **Notifications**: Real-time updates for session activities
- **Admin Panel**: Manage users, sessions, and venues
- **Responsive Design**: Works on desktop and mobile

## Tech Stack

### Frontend
- React 19
- Vite
- React Router v7
- Bootstrap 5
- Tailwind CSS
- React Hook Form
- Framer Motion

### Backend
- Node.js / Express 5
- PostgreSQL with Sequelize ORM
- JWT Authentication
- Express Validator
- Helmet (security)
- Nodemailer (email notifications)
- Swagger (API documentation)

## Project Structure

```
pickle-match/
├── frontend/          # React frontend application
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── hooks/
│   │   └── layouts/
│   ├── public/
│   └── package.json
├── backend/           # Node.js/Express backend API
│   ├── src/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── validators/
│   │   ├── config/
│   │   └── docs/
│   └── package.json
└── README.md
```

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### Backend Setup

```bash
cd backend
cp .env.example .env  # Configure your environment variables
npm install
npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

## Environment Variables

### Backend (.env)
```
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=pickle_match
DB_USER=your_username
DB_PASSWORD=your_password
JWT_SECRET=your_jwt_secret
EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_USER=your_email
EMAIL_PASS=your_password
FRONTEND_URL=http://localhost:5173
```

## API Documentation

Once the backend is running, visit `http://localhost:5000/api-docs` for Swagger API documentation.

## License

MIT
