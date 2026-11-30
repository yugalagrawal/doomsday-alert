import nodemailer from "nodemailer";

const API = "https://api3.pvrcinemas.com/api/v1/booking/content/cinemasessions";
const THEATRE_ID = "522"; // PVR Aura Park Square, Whitefield
const SITE = "https://www.pvrcinemas.com/";
const MODE = process.env.MODE || "check"; // check | daily | test
const TO = process.env.ALERT_TO || process.env.SMTP_USER;

async function lookup() {
  let res;
  for (let i = 0; i < 4; i++) {
    res = await fetch(API, { method: "POST", headers: { "content-type": "application/json", city: "Bengaluru", platform: "WEBSITE", appVersion: "1.0", country: "INDIA", "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124 Safari/537.36" }, body: JSON.stringify({ city: "Bengaluru", lat: "12.9847", lng: "77.7364", date: "2026-12-17" }) });
    if (res.ok) break;
    await new Promise(r => setTimeout(r, 15000));
  }
  if (!res.ok) throw new Error(`PVR returned HTTP ${res.status}`);
  const j = await res.json();
  const cinemas = j?.output?.showTimeSessions || [];
  const mine = cinemas.find(c => String(c.cinemaRe?.theatreId) === THEATRE_ID);
  const films = (mine?.cinemaMovieSessions || []).map(m => m.movieRe?.filmName || "");
  const venueFound = films.some(f => /DOOMSDAY/i.test(f));
  return { venueFound, has17: true, cinemaCount: cinemas.length, venueListed: !!mine, filmsAtVenue: films.length };
}

async function mail(subject, text) {
  const t = nodemailer.createTransport({ service: "gmail", auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
  await t.sendMail({ from: `Doomsday Alert <${process.env.SMTP_USER}>`, to: TO, subject, text });
  console.log("email sent:", subject);
}

const link = `\nBook: ${SITE}`;
let r;
try { r = await lookup(); } catch (e) {
  console.error(e.message);
  if (MODE === "daily" || MODE === "test") await mail("Doomsday alert: check failed (PVR blocked)", `Could not read the PVR site today: ${e.message}`);
  process.exit(0); // transient block: just try again next run
}
console.log(r);

if (MODE === "test") {
  await mail("Doomsday alert: test email", `Setup works. Currently listed at PVR Aura Park Square: ${r.venueFound}. Bengaluru PVR venues seen: ${r.cinemaCount}.`);
} else if (r.venueFound && r.has17) {
  await mail("🎬 Doomsday 17 Dec is LIVE at PVR Aura Park Square!", `Avengers: Doomsday shows for 17 Dec now appear at PVR Aura Park Square (Park Square Mall, Whitefield).${link}`);
  require_disable();
} else if (MODE === "daily") {
  await mail("Doomsday: not listed yet at PVR Park Square", `As of today, Avengers: Doomsday 17 Dec shows are NOT listed yet at PVR Aura Park Square, Whitefield (Park Square Mall). Checked the PVR site; the venue shows ${r.filmsAtVenue} other films for 17 Dec. Still watching every 20 minutes.`);
}

function require_disable() { // tell the workflow to disable itself
  import("node:fs").then(fs => fs.appendFileSync(process.env.GITHUB_OUTPUT || "/dev/null", "found=true\n"));
}
