"use client";

import { useEffect, useState } from "react";
import { serviceTimes, restaurantTimeZone, reservationDates, formatReservationDate, availablePreferredTimes } from "../reservationSchedule";

const DEFAULT_RESERVATION_URL = "https://resy.com/cities/suwanee-ga/venues/kitchen-master-suwanee";

function resyTime(time: string) {
  const [clock, period] = time.split(" ");
  const [rawHours, minutes] = clock.split(":").map(Number);
  let hours = rawHours;
  if (period === "PM" && hours !== 12) hours += 12;
  return `${String(hours).padStart(2, "0")}${String(minutes).padStart(2, "0")}`;
}

type ReservationContent = { eyebrow?: string; title?: string; accent?: string; description?: string };

export default function ResyEmbed({ locationName = "Suwanee", reservationUrl = DEFAULT_RESERVATION_URL, phone, content }: { locationName?: string; reservationUrl?: string; phone?: string; content?: ReservationContent }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, []);
  const dates = reservationDates(locationName, now);
  const [choice, setChoice] = useState({ date: '', time: '' });
  const firstDate = dates.find(date => availablePreferredTimes(date, locationName, now).length) ?? dates[0];
  const selectedDate = dates.includes(choice.date) && availablePreferredTimes(choice.date, locationName, now).length ? choice.date : firstDate;
  const times = availablePreferredTimes(selectedDate, locationName, now);
  const selectedTime = times.includes(choice.time) ? choice.time : times[0] ?? '';
  const [partySize, setPartySize] = useState(2);
  const timeZoneLabel = restaurantTimeZone(locationName) === 'America/Chicago' ? 'Central Time' : 'Eastern Time';
  const isResy = (() => { try { return new URL(reservationUrl).hostname === "resy.com"; } catch { return false; } })();
  const resyUrl = `${reservationUrl.split("?")[0]}?date=${selectedDate}&seats=${partySize}&time=${resyTime(selectedTime || "5:00 PM")}`;
  const interpolate = (value: string) => value.replaceAll("{{location}}", locationName);
  const eyebrow = interpolate(content?.eyebrow || "Reservations");
  const title = interpolate(content?.title || "Your table in");
  const accent = interpolate(content?.accent || `${locationName}.`);
  const description = content?.description ? interpolate(content.description) : undefined;

  if (!isResy) {
    const isPhone = reservationUrl.startsWith("tel:");
    return <div className="resy-embed custom-reservation simple-reservation">
      <div className="reservation-copy">
        <p className="kicker">{eyebrow}</p>
        <h2>{title}<br /><em>{accent}</em></h2>
        <p>{description || (isPhone ? `Call the ${locationName} team and we’ll help arrange your table.` : "Choose your preferred date and party size on our secure reservation page.")}</p>
      </div>
      <div className="simple-reservation-action">
        <small>{isPhone ? "RESERVE BY PHONE" : "ONLINE RESERVATIONS"}</small>
        {phone && <strong>{phone}</strong>}
        <a className="button button-red" href={reservationUrl} target={isPhone ? undefined : "_blank"} rel={isPhone ? undefined : "noreferrer"}>{isPhone ? "Call to reserve" : "View reservations"} <span>{isPhone ? "→" : "↗"}</span></a>
      </div>
    </div>;
  }

  return (
    <div className="resy-embed custom-reservation">
      <div className="reservation-copy">
        <p className="kicker">{eyebrow}</p>
        <h2>{title}<br /><em>{accent}</em></h2>
        <p>{description || "Choose a date and party size here, then view live times and complete your reservation securely with Resy."}</p>
      </div>
      <div className="reservation-picker">
        <div className="party-picker">
          <span>PARTY SIZE</span>
          <div><button type="button" onClick={() => setPartySize((size) => Math.max(1, size - 1))} disabled={partySize <= 1} aria-label="Remove one guest">−</button><strong aria-live="polite">{partySize} {partySize === 1 ? "guest" : "guests"}</strong><button type="button" onClick={() => setPartySize((size) => Math.min(20, size + 1))} disabled={partySize >= 20} aria-label="Add one guest">+</button></div>
        </div>
        <div className="reservation-dates" aria-label="Reservation dates and preferred times">
          {dates.map((date) => {
            const value = date;
            const times = availablePreferredTimes(date, locationName, now);
            return <div className={selectedDate === value ? "reservation-day active" : "reservation-day"} key={value}>
              <button className="reservation-day-head" type="button" disabled={!times.length} aria-pressed={selectedDate === value} onClick={() => setChoice({ date: value, time: times[0] })}><small>{formatReservationDate(date, { weekday: "long" })}</small><strong>{formatReservationDate(date, { month: "short", day: "numeric" })}</strong></button>
              <div className="reservation-times">{times.length ? times.map((time) => <button type="button" className={selectedDate === value && selectedTime === time ? "active" : ""} aria-label={`${formatReservationDate(date, { weekday: "long", month: "short", day: "numeric" })}, ${time} ${timeZoneLabel}`} aria-pressed={selectedDate === value && selectedTime === time} onClick={() => setChoice({ date: value, time })} key={time}>{time}</button>) : <span>{serviceTimes(date, locationName).length ? "No remaining preferred times" : "Closed"}</span>}</div>
            </div>;
          })}
        </div>
        <div className="reservation-submit"><div><small>SELECTED</small><strong>{formatReservationDate(selectedDate, { weekday: "long", month: "short", day: "numeric" })} · {selectedTime} · {partySize} {partySize === 1 ? "guest" : "guests"}</strong></div><a className="button button-red" href={selectedTime ? resyUrl : reservationUrl} onClick={event => { if (selectedTime && !availablePreferredTimes(selectedDate, locationName, new Date()).includes(selectedTime)) { event.preventDefault(); setNow(new Date()); } }} target="_blank" rel="noreferrer">Continue on Resy <span>↗</span></a></div>
        <p className="resy-note">All dates and preferred times are local to {locationName} ({timeZoneLabel}). Resy confirms live availability and completes the booking.</p>
      </div>
    </div>
  );
}
