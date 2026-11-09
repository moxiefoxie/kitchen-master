// Preferred dinner times, not an availability feed. Resy confirms the booking.
// Restaurant hours: kitchenmasterbistro.com/locations/frisco-tx (Texas), CMS (Suwanee).
export function serviceTimes(date: Date, locationName: string) {
  const day = date.getDay();
  const location = locationName.toLowerCase();
  if (location === "southlake" && (day === 0 || day === 1)) return [];
  if (location === "suwanee" && day === 1) return [];
  if (day === 5 || day === 6) return ["5:00 PM", "6:30 PM", "8:00 PM", "9:00 PM"];
  return ["5:00 PM", "6:30 PM", "8:00 PM"];
}
