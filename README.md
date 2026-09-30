# NutriLens

NutriLens is a nutrition and food-analysis application with an Expo/React Native client and a Django REST API. The API supports authentication, meals, nutrition tracking, recommendations, and food image analysis.

## Project structure

- `app/` — Expo React Native mobile application
- `nutrilensback/` — Django REST API
- `requirements.txt` — Python dependencies
- `nutrilensback/docker-compose.yml` — PostgreSQL development service

## Prerequisites

- Python 3.12+
- Node.js and npm
- Expo CLI / Expo-compatible development environment
- Docker Desktop (recommended for PostgreSQL)

## Backend setup

From the repository root:

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

Start PostgreSQL:

```bash
cd nutrilensback
docker compose up -d db
```

Create a local `nutrilensback/.env` file with the database settings expected by Django:

```dotenv
DB_NAME=nutrilens
DB_USER=nutrilens
DB_PASSWORD=nutrilens_password
DB_HOST=127.0.0.1
DB_PORT=5432

# Optional food image analysis settings
HF_TOKEN=
HF_FOOD_MODEL=nateraw/food
```

Run migrations and start the API:

```bash
python nutrilensback/manage.py migrate
python nutrilensback/manage.py runserver
```

The API is available at `http://127.0.0.1:8000`. Main route groups include `/api/accounts/`, `/api/nutrition/`, `/api/meals/`, `/api/tracking/`, `/api/recommendations/`, and `/api/food-analysis/`.

## Mobile app setup

In a second terminal:

```bash
cd app
npm install
```

The app defaults to `http://127.0.0.1:8000` on iOS and web, and `http://10.0.2.2:8000` on the Android emulator. To use another API URL, create a local `app/.env` file:

```dotenv
EXPO_PUBLIC_API_URL=http://127.0.0.1:8000
```

Start Expo:

```bash
npm run start
```

Useful commands:

```bash
npm run android
npm run ios
npm run web
npm run lint
```

## Environment files and secrets

All `.env` files are intentionally ignored by Git. Do not commit database passwords, API tokens, or other credentials. Configure the required values locally in `nutrilensback/.env` and `app/.env`.
