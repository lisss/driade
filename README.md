# Driade Notes

Full-stack starter app for playing a YouTube song and showing synchronized piano and viola notes,
including a piano-roll timeline and live score-style staff view.

## Stack

- Backend: Python, FastAPI, virtualenv
- Frontend: TypeScript, React, Vite

## Setup

Create the backend virtual environment and install Python dependencies:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Install frontend dependencies:

```bash
cd frontend
npm install
```

## Run

Start the API:

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload
```

Start the frontend in another terminal:

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173`.

## Notes Data

The backend serves note events from `backend/app/note_data.py` at `GET /api/song`.

The included notes are starter educational arrangement data repeated across a 10-minute playback window for wiring the player and visualization. Replace those events with an authorized or manually verified transcription if you need exact piano and viola notation for the linked recording.
