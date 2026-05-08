import { useEffect, useMemo, useRef, useState } from "react";

import { fetchSong } from "./api";
import type { InstrumentId, Note, Song } from "./types";

declare global {
  interface Window {
    onYouTubeIframeAPIReady?: () => void;
    YT?: {
      Player: new (
        elementId: string,
        options: {
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: () => void;
          };
        },
      ) => YouTubePlayer;
    };
  }
}

interface YouTubePlayer {
  destroy: () => void;
  getCurrentTime: () => number;
}

interface Instrument {
  id: InstrumentId;
  name: string;
  color: string;
}

const scoreWindowSeconds = 16;
const visualInstruments: Instrument[] = [
  { id: "piano", name: "Piano", color: "#60a5fa" },
  { id: "viola", name: "Viola", color: "#c084fc" },
];
let youtubeApiPromise: Promise<void> | null = null;

function loadYouTubeApi(): Promise<void> {
  if (window.YT?.Player) {
    return Promise.resolve();
  }

  if (!youtubeApiPromise) {
    youtubeApiPromise = new Promise((resolve) => {
      window.onYouTubeIframeAPIReady = () => resolve();

      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        document.body.appendChild(script);
      }
    });
  }

  return youtubeApiPromise;
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");

  return `${minutes}:${remainingSeconds}`;
}

function isActive(note: Note, currentTime: number): boolean {
  return currentTime >= note.start && currentTime <= note.start + note.duration;
}

function YouTubePlayerFrame({
  videoId,
  onTimeChange,
}: {
  videoId: string;
  onTimeChange: (time: number) => void;
}) {
  const playerRef = useRef<YouTubePlayer | null>(null);
  const elementId = "youtube-player";

  useEffect(() => {
    let cancelled = false;
    let intervalId: number | undefined;

    const createPlayer = () => {
      if (cancelled || !window.YT || playerRef.current) {
        return;
      }

      playerRef.current = new window.YT.Player(elementId, {
        videoId,
        playerVars: {
          rel: 0,
          modestbranding: 1,
        },
        events: {
          onReady: () => {
            intervalId = window.setInterval(() => {
              if (playerRef.current) {
                onTimeChange(playerRef.current.getCurrentTime());
              }
            }, 100);
          },
        },
      });
    };

    loadYouTubeApi().then(createPlayer);

    return () => {
      cancelled = true;
      if (intervalId) {
        window.clearInterval(intervalId);
      }
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [onTimeChange, videoId]);

  return <div id={elementId} className="youtube-player" />;
}

function PianoRoll({
  instruments,
  notes,
  currentTime,
  durationSeconds,
}: {
  instruments: Instrument[];
  notes: Note[];
  currentTime: number;
  durationSeconds: number;
}) {
  const timelinePosition = Math.min((currentTime / durationSeconds) * 100, 100);

  return (
    <section className="piano-roll" aria-label="Piano and viola notes timeline">
      <div className="playhead" style={{ left: `${timelinePosition}%` }} />
      {instruments.map((instrument) => (
        <div className="lane" key={instrument.id}>
          <div className="lane-label">{instrument.name}</div>
          <div className="lane-track">
            {notes
              .filter((note) => note.instrument === instrument.id)
              .map((note) => {
                const left = (note.start / durationSeconds) * 100;
                const width = Math.max((note.duration / durationSeconds) * 100, 1.5);
                const active = isActive(note, currentTime);

                return (
                  <div
                    className={`timeline-note ${active ? "is-active" : ""}`}
                    key={`${note.instrument}-${note.start}-${note.pitch}`}
                    style={{
                      left: `${left}%`,
                      width: `${width}%`,
                      background: instrument.color,
                    }}
                    title={`${instrument.name} ${note.pitch} at ${formatTime(note.start)}`}
                  >
                    {note.pitch}
                  </div>
                );
              })}
          </div>
        </div>
      ))}
    </section>
  );
}

const pianoKeys = [
  { pitch: "C3", midi: 48, kind: "white" },
  { pitch: "C#3", midi: 49, kind: "black", afterWhite: 0 },
  { pitch: "D3", midi: 50, kind: "white" },
  { pitch: "D#3", midi: 51, kind: "black", afterWhite: 1 },
  { pitch: "E3", midi: 52, kind: "white" },
  { pitch: "F3", midi: 53, kind: "white" },
  { pitch: "F#3", midi: 54, kind: "black", afterWhite: 3 },
  { pitch: "G3", midi: 55, kind: "white" },
  { pitch: "G#3", midi: 56, kind: "black", afterWhite: 4 },
  { pitch: "A3", midi: 57, kind: "white" },
  { pitch: "A#3", midi: 58, kind: "black", afterWhite: 5 },
  { pitch: "B3", midi: 59, kind: "white" },
  { pitch: "C4", midi: 60, kind: "white" },
  { pitch: "C#4", midi: 61, kind: "black", afterWhite: 7 },
  { pitch: "D4", midi: 62, kind: "white" },
  { pitch: "D#4", midi: 63, kind: "black", afterWhite: 8 },
  { pitch: "E4", midi: 64, kind: "white" },
  { pitch: "F4", midi: 65, kind: "white" },
  { pitch: "F#4", midi: 66, kind: "black", afterWhite: 10 },
  { pitch: "G4", midi: 67, kind: "white" },
  { pitch: "G#4", midi: 68, kind: "black", afterWhite: 11 },
  { pitch: "A4", midi: 69, kind: "white" },
  { pitch: "A#4", midi: 70, kind: "black", afterWhite: 12 },
  { pitch: "B4", midi: 71, kind: "white" },
] as const;

const violaStrings = [
  { name: "A", midi: 69 },
  { name: "D", midi: 62 },
  { name: "G", midi: 55 },
  { name: "C", midi: 48 },
] as const;

function Keyboard({ activeNotes }: { activeNotes: Note[] }) {
  const activeMidi = new Set(activeNotes.map((note) => note.midi));
  const whiteKeys = pianoKeys.filter((key) => key.kind === "white");
  const blackKeys = pianoKeys.filter((key) => key.kind === "black");

  return (
    <div className="keyboard" aria-label="Piano keyboard">
      <div className="white-keys">
        {whiteKeys.map((key) => (
          <div className={`piano-key white-key ${activeMidi.has(key.midi) ? "is-active" : ""}`} key={key.pitch}>
            {key.pitch}
          </div>
        ))}
      </div>
      <div className="black-keys" aria-hidden="true">
        {blackKeys.map((key) => (
          <div
            className={`piano-key black-key ${activeMidi.has(key.midi) ? "is-active" : ""}`}
            key={key.pitch}
            style={{ left: `${(((key.afterWhite ?? 0) + 0.72) / whiteKeys.length) * 100}%` }}
          >
            {key.pitch}
          </div>
        ))}
      </div>
    </div>
  );
}

function getViolaString(note: Note) {
  return violaStrings.find((string) => note.midi >= string.midi) ?? violaStrings[violaStrings.length - 1];
}

function BowedStrings({ activeNotes }: { activeNotes: Note[] }) {
  const activeNote = activeNotes[0];
  const activeString = activeNote ? getViolaString(activeNote) : null;
  const stringIndex = activeString ? violaStrings.findIndex((string) => string.name === activeString.name) : -1;
  const fingerLeft =
    activeNote && activeString
      ? Math.min(88, Math.max(16, 18 + ((activeNote.midi - activeString.midi) / 12) * 58))
      : 18;

  return (
    <section className="strings-card" aria-label="Viola strings with bow">
      <div className="strings-card-header">
        <span>{activeNote ? `${activeNote.pitch} on ${activeString?.name} string` : "Rest"}</span>
      </div>
      <div className="strings-board">
        <div className="viola-body">
          <span className="upper-bout" />
          <span className="waist" />
          <span className="lower-bout" />
          <span className="f-hole left" />
          <span className="f-hole right" />
        </div>
        <div className="fingerboard" />
        <div className="bridge" />
        <div className="tailpiece" />
        <div className="scroll" />
        {violaStrings.map((string, index) => {
          const active = activeString?.name === string.name;

          return (
            <div className="string-row" key={string.name} style={{ top: `${18 + index * 21}%` }}>
              <span className="string-label">{string.name}</span>
              <span className={`string-line ${active ? "is-active" : ""}`} />
              {active && activeNote ? (
                <span className="finger-marker" style={{ left: `${fingerLeft}%` }}>
                  {activeNote.pitch}
                </span>
              ) : null}
            </div>
          );
        })}
        {stringIndex >= 0 ? (
          <div className="bow" style={{ top: `${12 + stringIndex * 21}%` }}>
            <span className="bow-frog" />
            <span className="bow-hair" />
            <span className="bow-stick" />
            <span className="bow-tip" />
          </div>
        ) : null}
      </div>
    </section>
  );
}

function InstrumentVisuals({ activeNotes }: { activeNotes: Note[] }) {
  const activePianoNotes = activeNotes.filter((note) => note.instrument === "piano");
  const activeViolaNotes = activeNotes.filter((note) => note.instrument === "viola");

  return (
    <div className="instrument-visuals">
      <div>
        <Keyboard activeNotes={activePianoNotes} />
      </div>
      <BowedStrings activeNotes={activeViolaNotes} />
    </div>
  );
}

function getStaffTop(note: Note): number {
  const range = note.instrument === "piano" ? { min: 55, max: 76 } : { min: 48, max: 72 };
  const clampedMidi = Math.min(Math.max(note.midi, range.min), range.max);

  return 8 + ((range.max - clampedMidi) / (range.max - range.min)) * 84;
}

function MusicalScore({
  instruments,
  notes,
  currentTime,
}: {
  instruments: Instrument[];
  notes: Note[];
  currentTime: number;
}) {
  const windowStart = Math.max(currentTime - 2, 0);
  const windowEnd = windowStart + scoreWindowSeconds;
  const visibleNotes = notes.filter(
    (note) => note.start + note.duration >= windowStart && note.start <= windowEnd,
  );

  return (
    <section className="score-panel" aria-label="Musical score">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Live Notation</p>
          <h2>Musical Score</h2>
        </div>
        <span>
          {formatTime(windowStart)} - {formatTime(windowEnd)}
        </span>
      </div>

      {instruments.map((instrument) => (
        <div className="staff-row" key={instrument.id}>
          <div className="staff-label">
            <strong>{instrument.name}</strong>
            <span>{instrument.id === "piano" ? "Treble" : "Alto"}</span>
          </div>
          <div className="staff">
            {[0, 1, 2, 3, 4].map((line) => (
              <span className="staff-line" key={line} style={{ top: `${18 + line * 14}%` }} />
            ))}
            {[0, 4, 8, 12, 16].map((beat) => (
              <span className="bar-line" key={beat} style={{ left: `${(beat / scoreWindowSeconds) * 100}%` }} />
            ))}
            {visibleNotes
              .filter((note) => note.instrument === instrument.id)
              .map((note) => {
                const left = ((note.start - windowStart) / scoreWindowSeconds) * 100;
                const width = Math.max((note.duration / scoreWindowSeconds) * 100, 3);
                const active = isActive(note, currentTime);

                return (
                  <div
                    className={`score-note ${active ? "is-active" : ""}`}
                    key={`${note.instrument}-${note.start}-${note.pitch}-score`}
                    style={{
                      left: `${Math.max(left, 0)}%`,
                      top: `${getStaffTop(note)}%`,
                      width: `${width}%`,
                      borderColor: instrument.color,
                    }}
                    title={`${instrument.name} ${note.pitch}`}
                  >
                    <span>{note.pitch}</span>
                  </div>
                );
              })}
          </div>
        </div>
      ))}
    </section>
  );
}

export default function App() {
  const [song, setSong] = useState<Song | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSong()
      .then(setSong)
      .catch((unknownError: unknown) => {
        setError(unknownError instanceof Error ? unknownError.message : "Failed to load song data");
      });
  }, []);

  const activeNotes = useMemo(
    () => song?.notes.filter((note) => isActive(note, currentTime)) ?? [],
    [currentTime, song],
  );

  if (error) {
    return <main className="app-shell error">Error: {error}</main>;
  }

  if (!song) {
    return <main className="app-shell">Loading song notes...</main>;
  }

  return (
    <main className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">Piano + Viola Note Viewer</p>
          <h1>{song.title}</h1>
          <p>{song.notice}</p>
        </div>
        <div className="time-display">
          <span>{formatTime(currentTime)}</span>
          <small>{song.bpm} BPM</small>
        </div>
      </header>

      <section className="player-grid">
        <YouTubePlayerFrame videoId={song.videoId} onTimeChange={setCurrentTime} />
        <div className="side-panel">
          <InstrumentVisuals activeNotes={activeNotes} />
          <a href={song.sourceUrl} target="_blank" rel="noreferrer">
            Open on YouTube
          </a>
        </div>
      </section>

      <MusicalScore instruments={visualInstruments} notes={song.notes} currentTime={currentTime} />

      <PianoRoll
        instruments={visualInstruments}
        notes={song.notes}
        currentTime={currentTime}
        durationSeconds={song.durationSeconds}
      />
    </main>
  );
}
