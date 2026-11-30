import nodemailer from "nodemailer";

const URL_ = "https://www.district.in/movies/avengers-doomsday-movie-tickets-in-bengaluru-MV176735";
const VENUE = /Aura Park Square/i;
const MODE = process.env.MODE || "check"; // check | daily | test
const TO = process.env.ALERT_TO || process.env.SMTP_USER;

async function lookup() {
  let res;
  for (let i = 0; i < 4; i++) {
    res = await fetch(URL_, { headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124 Safari/537.36" } });
    if (res.ok) break;
    await new Promise(r => setTimeout(r, 15000));
  }
  if (!res.ok) throw new Error(`District returned HTTP ${res.status}`);
  const html = await res.text();
  const venueFound = VENUE.test(html);
  const has17 = html.includes("2026-12-17");
  const cinemas = new Set((html.match(/PVR [A-Z][^"<\\]{3,60}?Bengaluru/g) || []));
  return { venueFound, has17, cinemaCount: cinemas.size };
}

async function mail(subject, text) {
  const t = nodemailer.createTransport({ service: "gmail", auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
  await t.sendMail({ from: `Doomsday Alert <${process.env.SMTP_USER}>`, to: TO, subject, text });
  console.log("email sent:", subject);
}

const link = `\nBook: ${URL_}\n(also check BookMyShow / pvrcinemas.com)`;
let r;
try { r = await lookup(); } catch (e) {
  console.error(e.message);
  if (MODE === "daily" || MODE === "test") await mail("Doomsday alert: check failed (District blocked)", `Could not read District today: ${e.message}`);
  process.exit(0); // transient block: just try again next run
}
console.log(r);

if (MODE === "test") {
  await mail("Doomsday alert: test email", `Setup works. Currently listed at PVR Aura Park Square: ${r.venueFound}. Bengaluru PVR venues seen: ${r.cinemaCount}.`);
} else if (r.venueFound && r.has17) {
  await mail("🎬 Doomsday 17 Dec is LIVE at PVR Aura Park Square!", `Avengers: Doomsday shows for 17 Dec now appear at PVR Aura Park Square (Park Square Mall, Whitefield).${link}`);
  require_disable();
} else if (MODE === "daily") {
  await mail("Doomsday: not listed yet at PVR Park Square", `As of today, Avengers: Doomsday 17 Dec shows are NOT listed yet at PVR Aura Park Square, Whitefield (Park Square Mall). Checked District; ${r.cinemaCount} other Bengaluru PVR venues are listed. Still watching every 20 minutes.`);
}

function require_disable() { // tell the workflow to disable itself
  import("node:fs").then(fs => fs.appendFileSync(process.env.GITHUB_OUTPUT || "/dev/null", "found=true\n"));
}
