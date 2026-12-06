import type { Moment } from "@/types/moment";

const API_URL = process.env.API_INTERNAL_URL || "http://localhost:4000";

export async function getMoments(): Promise<Moment[]> {
  try {
    const res = await fetch(`${API_URL}/feed`, { cache: "no-store" });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}
