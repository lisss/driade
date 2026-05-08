import type { Song } from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export async function fetchSong(): Promise<Song> {
  const response = await fetch(`${API_URL}/api/song`);

  if (!response.ok) {
    throw new Error(`Failed to load song data: ${response.status}`);
  }

  return response.json();
}
