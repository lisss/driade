from typing import Literal

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.note_data import SONG


class Note(BaseModel):
    instrument: Literal["piano", "viola"]
    start: float = Field(ge=0)
    duration: float = Field(gt=0)
    pitch: str
    midi: int = Field(ge=0, le=127)


class Song(BaseModel):
    title: str
    sourceUrl: str
    videoId: str
    bpm: int
    durationSeconds: float
    notice: str
    notes: list[Note]


app = FastAPI(title="Driade Song Notes API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/song", response_model=Song)
def get_song() -> dict:
    return SONG
