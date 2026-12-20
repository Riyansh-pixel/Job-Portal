# CareerHub — Job & Internship Placement Portal

CareerHub is a full-stack job and internship portal. It combines opportunities posted by the community with live external job listings, and provides account registration, JWT authentication, job search, and opportunity management.

## Features

- Responsive React frontend built with Vite and plain CSS
- User registration and login with JWT authentication
- Authenticated user profile retrieval
- Browse community-posted opportunities
- Browse live external job listings through JSearch (RapidAPI)
- Search and filter by keyword, location, company, employment type, and supported eligibility criteria
- View opportunity details
- Create, edit, and delete your own community opportunities
- Save/bookmark opportunities in the browser (where supported by the frontend)

## Technology stack

**Frontend**
- React
- Vite
- CSS
- Axios
- React Router (if included in the frontend package)

**Backend**
- Node.js and Express
- MongoDB with Mongoose
- JWT authentication
- bcryptjs password hashing
- RapidAPI JSearch for external job listings

## Repository structure

The deployment instructions below assume the repository has this structure:

```text
careerhub/
├── frontend/
│   ├── src/
│   ├── public/              # if present
│   ├── package.json
│   ├── vite.config.js
│   └── index.html
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── app.js
│   └── package.json
└── README.md
```

If your folders have different names or are nested differently, update the hosting providers' root-directory settings accordingly.

## Prerequisites

- Node.js 18 or newer (use a current LTS release)
- npm
- A MongoDB database, such as MongoDB Atlas
- A RapidAPI account and an active JSearch subscription for external live jobs

## Environment variables

### Backend

Create `backend/.env` locally. Do not commit this file to GitHub.

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>/<database>
JWT_SECRET=replace_with_a_long_random_secret
FRONTEND_ORIGIN=http://localhost:5173
RAPIDAPI_KEY=your_rapidapi_key
```

| Variable | Purpose |
|---|---|
| `PORT` | Port used by the Express server; the hosting provider may set this automatically. |
| `MONGO_URI` | MongoDB connection string. |
| `JWT_SECRET` | Secret used to sign and verify JWTs. |
| `FRONTEND_ORIGIN` | Intended frontend origin for production CORS configuration. |
| `RAPIDAPI_KEY` | RapidAPI key used by the backend to call JSearch. |

The backend connects to MongoDB using the `MONGO_URI` variable. Keep all backend secrets on the backend host; never expose them through a `VITE_` variable.

### Frontend

Create `frontend/.env` locally, based on `frontend/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

For production, set `VITE_API_URL` to your deployed backend API base URL, for example:

```env
VITE_API_URL=https://your-backend-service.onrender.com/api
```

Vite variables prefixed with `VITE_` are included in the browser bundle. Only put public configuration, such as the API base URL, in them. Never put `JWT_SECRET`, `MONGO_URI`, or `RAPIDAPI_KEY` in the frontend environment.

## Run locally

Open two terminals from the repository root.

### 1. Start the backend

```bash
cd backend
npm install
node app.js
```

The backend should start on `http://localhost:5000` unless `PORT` is set to another value. Check the health endpoint:

```text
http://localhost:5000/health
```

Expected response:

```json
{"status":"OK"}
```

### 2. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env` and set `VITE_API_URL` as shown above. Then run:

```bash
npm run dev
```

Open the local Vite URL shown in the terminal, normally `http://localhost:5173`.

### 3. Create a production frontend build locally

```bash
cd frontend
npm run build
```

Vite writes the production build to `frontend/dist/`.

## API endpoints

All backend API routes are mounted under `/api`.

### Authentication

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a user |
| `POST` | `/api/auth/login` | Public | Log in and receive a JWT |
| `GET` | `/api/auth/profile` | JWT required | Get the authenticated user's profile |

The registration endpoint expects the user fields handled by the backend, including `name`, `email`, `password`, `degree`, `branch`, `cgpa`, and `passingYear`.

### Community opportunities

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/opportunities/filter` | Public | Filter/search community opportunities |
| `GET` | `/api/opportunities/search` | Public | Search community opportunities |
| `GET` | `/api/opportunities/:id` | Public | Get one opportunity |
| `POST` | `/api/opportunities` | JWT required | Create an opportunity |
| `PUT` | `/api/opportunities/:id` | JWT required | Update an opportunity |
| `DELETE` | `/api/opportunities/:id` | JWT required | Delete an opportunity |

### External live jobs

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/external/realtime` | Public | Fetch live job listings |
| `GET` | `/api/external/filter` | Public | Search/filter live job listings |
| `GET` | `/api/external/details?job_id=<job_id>` | Public | Fetch details for an external job |

External job endpoints require a valid `RAPIDAPI_KEY` and an active JSearch subscription on the backend.

## Deployment

### Deploy the backend (example: Render)

1. Push the repository to GitHub. Ensure `backend/.env`, `frontend/.env`, and all `node_modules` directories are excluded from Git.
2. In Render, create a **Web Service** and connect the GitHub repository.
3. Set **Root Directory** to `backend`.
4. Set **Build Command** to `npm install`.
5. Set **Start Command** to `node app.js`.
6. Add the backend environment variables from the table above in the Render environment settings. Use your real MongoDB URI, JWT secret, and RapidAPI key.
7. Deploy and verify `https://<your-backend-domain>/health` returns `{"status":"OK"}`.

### Deploy the frontend (Vercel)

1. In Vercel, import the same GitHub repository.
2. Set **Root Directory** to `frontend`.
3. Select **Vite** as the framework preset.
4. Use build command `npm run build` and output directory `dist` (Vercel normally detects these automatically).
5. Add the environment variable `VITE_API_URL` with the deployed backend URL ending in `/api`, for example `https://<your-backend-domain>/api`.
6. Deploy the project. Redeploy after changing environment variables.

If the frontend uses client-side routes, add `frontend/vercel.json` with the following rewrite so direct navigation and page refreshes resolve to the Vite app:

```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

## Production security checklist

- Do not commit `.env` files, API keys, database credentials, JWT secrets, or `node_modules`.
- If any real credentials were accidentally committed or shared, rotate them.
- Configure backend CORS to allow only the deployed frontend domain (and localhost during development). The supplied backend currently reflects request origins with `origin: true`; tighten this before production and use the `FRONTEND_ORIGIN` environment variable in the CORS allowlist.
- Use HTTPS for the frontend and backend.
- Use a strong, unique `JWT_SECRET`.
- Keep the RapidAPI key on the backend only.
- Confirm the MongoDB Atlas network access rules permit connections from the backend hosting provider.

## Troubleshooting

**`'vite' is not recognized`**

Run `npm install` inside the `frontend` directory, then run `npm run dev` again.

**Frontend cannot reach the backend**

Check `VITE_API_URL`, confirm the backend is running, and check browser developer tools for CORS or network errors. Restart/redeploy the frontend after changing its environment variable.

**External live jobs fail**

Check that `RAPIDAPI_KEY` is set on the backend host and that the JSearch subscription is active. The key must not be added to the frontend.

**MongoDB connection fails**

Check `MONGO_URI`, the database user's credentials, and MongoDB Atlas network access settings.

**A protected request returns 401/403**

Log in again and verify that the frontend sends the JWT in the `Authorization: Bearer <token>` header.

## License

Add the license that applies to this project before publishing or redistributing it. No license is specified here.
