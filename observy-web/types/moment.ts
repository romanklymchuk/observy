export type Moment = {
  id: string;
  species: string;
  confidence: number | null;
  capturedAt: string;
  temperature: number | null;
  humidity: number | null;
  photo: string | null;
  audio: string | null;
};