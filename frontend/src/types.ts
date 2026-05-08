export type InstrumentId = "piano" | "viola";

export interface Note {
  instrument: InstrumentId;
  start: number;
  duration: number;
  pitch: string;
  midi: number;
}

export interface Song {
  title: string;
  sourceUrl: string;
  videoId: string;
  bpm: number;
  durationSeconds: number;
  notice: string;
  notes: Note[];
}
