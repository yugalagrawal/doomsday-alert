const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124 Safari/537.36";
const urls = [
 "https://www.district.in/movies/avengers-doomsday-movie-tickets-in-bengaluru-MV176735",
 "https://www.district.in/movies/pvr-aura-park-square-whitefield-bengaluru-CD1022308",
 "https://www.pvrcinemas.com/",
 "https://api3.pvrcinemas.com/api/v1/booking/content/nowshowing",
 "https://in.bookmyshow.com/explore/movies-bengaluru",
 "https://www.paytm.com/movies/bengaluru",
 "https://r.jina.ai/https://www.district.in/movies/avengers-doomsday-movie-tickets-in-bengaluru-MV176735",
];
for (const u of urls) { try { const r = await fetch(u, { method: u.includes("api3") ? "POST" : "GET", headers: { "user-agent": UA, "content-type": "application/json" }, body: u.includes("api3") ? JSON.stringify({city:"Bengaluru"}) : undefined }); const t = await r.text(); console.log(r.status, t.length, /Aura Park Square/i.test(t), u); } catch (e) { console.log("ERR", e.message, u); } }
