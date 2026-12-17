export type Priority = 'Low' | 'Medium' | 'High';
export type Status = 'want' | 'visited';

export interface Place {
  id: string;
  name: string;
  category_id: string;
  address: string;
  city: string;
  maps_url: string;
  notes: string;
  photo_path: string;
  memories: string[]; // foto kenangan setelah dikunjungi
  priority: Priority;
  status: Status;
  planned_date: string; // YYYY-MM-DD atau ''
  visited_date: string; // YYYY-MM-DD atau ''
  estimated_budget: number | null;
  created_at: string; // ISO
  updated_at: string; // ISO
}

/** Nilai form, sebelum divalidasi. */
export interface PlaceInput {
  name: string;
  category_id: string;
  address: string;
  city: string;
  maps_url: string;
  notes: string;
  photo_path: string;
  priority: Priority;
  planned_date: string;
  budget: string;
}
