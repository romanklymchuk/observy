import { Moment } from "@/types/moment";

const API_URL = "http://localhost:4000";

export async function getMoments(): Promise<Moment[]> {
  const res = await fetch(`${API_URL}/feed`, {
    cache: "no-store",
  });

  if (!res.ok) {
    return [];
  }

  return res.json();
}