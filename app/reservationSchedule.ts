// Preferred dinner times, not live availability. Resy confirms all bookings.
export function restaurantTimeZone(locationName: string) {
  return /frisco|southlake/i.test(locationName) ? 'America/Chicago' : 'America/New_York';
}
export function restaurantToday(locationName: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: restaurantTimeZone(locationName), year:'numeric', month:'2-digit', day:'2-digit' }).formatToParts(now);
  const value = (type: string) => parts.find(p => p.type === type)!.value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}
export function reservationDates(locationName: string, now = new Date()) {
  const start = new Date(`${restaurantToday(locationName, now)}T12:00:00Z`);
  return Array.from({ length: 7 }, (_, index) => new Date(start.getTime() + index * 86_400_000).toISOString().slice(0, 10));
}
export function formatReservationDate(date: string, options: Intl.DateTimeFormatOptions) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });
}
export function serviceTimes(date: Date | string, locationName: string) {
  const calendarDate = typeof date === 'string' ? date : restaurantToday(locationName, date);
  const day = new Date(`${calendarDate}T12:00:00Z`).getUTCDay();
  const location = locationName.toLowerCase();
  if (location === 'southlake' && (day === 0 || day === 1)) return [];
  if (location === 'suwanee' && day === 1) return [];
  if (day === 5 || day === 6) return ['5:00 PM', '6:30 PM', '8:00 PM', '9:00 PM'];
  return ['5:00 PM', '6:30 PM', '8:00 PM'];
}
export function availablePreferredTimes(date: string, locationName: string, now = new Date()) {
  const today = restaurantToday(locationName, now);
  if (date < today) return [];
  const times = serviceTimes(date, locationName);
  if (date > today) return times;
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: restaurantTimeZone(locationName), hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const minute = Number(parts.find(p => p.type === 'hour')!.value) * 60 + Number(parts.find(p => p.type === 'minute')!.value);
  return times.filter(time => {
    const [clock, period] = time.split(' '), [hour, minutes] = clock.split(':').map(Number);
    return (hour % 12 + (period === 'PM' ? 12 : 0)) * 60 + minutes > minute;
  });
}
