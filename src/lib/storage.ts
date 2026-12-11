const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

export function locationPhotoPublicUrl(path: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/location-photos/${path}`;
}
