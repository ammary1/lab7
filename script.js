// CPIT-405 – Unsplash Search (3 methods)
// 1) XHR  2) fetch Promises  3) fetch async/await

const ACCESS_KEY = "A2yZB0o8nAZUvg-oq7f4hcvwWc6ZMIHs_aMBQ6GSF_0"; // ← replace with your Unsplash Access Key
const API = "https://api.unsplash.com/search/photos";

const qInput   = document.getElementById("q");
const btnSearch= document.getElementById("btnSearch");
const btnSample= document.getElementById("btnSample");
const statusEl = document.getElementById("status");
const gridEl   = document.getElementById("grid");
const pager    = document.getElementById("pager");
const prevBtn  = document.getElementById("prev");
const nextBtn  = document.getElementById("next");
const pageInfo = document.getElementById("pageInfo");

let state = { q: "", page: 1, perPage: 12, totalPages: 0, method: "xhr" };

function setStatus(msg, type="info"){
  statusEl.textContent = msg || "";
  statusEl.style.color = type === "error" ? "#fca5a5" : "#94a3b8";
}

function buildUrl(q, page=1, perPage=12){
  const url = new URL(API);
  url.searchParams.set("query", q);
  url.searchParams.set("page", page);
  url.searchParams.set("per_page", perPage);
  return url.toString();
}

function renderResults(data){
  const results = Array.isArray(data?.results) ? data.results : [];
  state.totalPages = Number(data?.total_pages || 0);

  if (!results.length){
    gridEl.innerHTML = "";
    pager.hidden = true;
    setStatus(`No results for “${state.q}”. Try another keyword.`, "info");
    return;
  }

  gridEl.innerHTML = results.map(item => {
    const thumb = item.urls?.small || item.urls?.thumb || "";
    const alt   = item.alt_description || item.description || "Unsplash photo";
    const link  = item.links?.html || item.urls?.regular || "#";
    const user  = item.user?.name || "Unknown";
    const prof  = item.user?.links?.html || "#";
    return `
      <article class="card">
        <img class="thumb" src="${thumb}" alt="${escapeHtml(alt)}" loading="lazy">
        <div class="meta">
          <div>by <a href="${prof}" target="_blank" rel="noopener">${escapeHtml(user)}</a></div>
          <a href="${link}" target="_blank" rel="noopener">Open on Unsplash →</a>
        </div>
      </article>
    `;
  }).join("");

  pager.hidden = state.totalPages <= 1;
  pageInfo.textContent = `Page ${state.page} / ${state.totalPages}`;
  setStatus(`Found results for “${state.q}” (page ${state.page})`);
}

// Simple escaper for alt text / names
function escapeHtml(s){
  return String(s||"").replace(/[&<>"']/g, c => (
    { "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]
  ));
}

/* =======================
   1) XHR version
======================= */
function fetchXHR(q, page=1, perPage=12){
  return new Promise((resolve, reject) => {
    const url = buildUrl(q, page, perPage);
    const xhr = new XMLHttpRequest();
    xhr.open("GET", url, true);
    xhr.setRequestHeader("Authorization", `Client-ID ${ACCESS_KEY}`);
    xhr.onload = () => {
      try{
        if (xhr.status >= 200 && xhr.status < 300){
          resolve(JSON.parse(xhr.responseText));
        } else {
          reject(new Error(`HTTP ${xhr.status}`));
        }
      }catch(err){ reject(err); }
    };
    xhr.onerror = () => reject(new Error("Network error"));
    xhr.send();
  });
}

/* =======================
   2) fetch Promises
======================= */
function fetchWithPromises(q, page=1, perPage=12){
  const url = buildUrl(q, page, perPage);
  return fetch(url, {
    headers: { Authorization: `Client-ID ${ACCESS_KEY}` },
    cache: "no-store"
  })
  .then(res => {
    if(!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  });
}

/* =======================
   3) fetch async/await
======================= */
async function fetchAsync(q, page=1, perPage=12){
  const url = buildUrl(q, page, perPage);
  const res = await fetch(url, {
    headers: { Authorization: `Client-ID ${ACCESS_KEY}` },
    cache: "no-store"
  });
  if(!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/* =======================
   Dispatcher
======================= */
async function runSearch(){
  const q = (qInput.value || "").trim();
  if(!q){ setStatus("Type a keyword (e.g., desert) then click Search."); gridEl.innerHTML = ""; pager.hidden = true; return; }
  state.q = q;
  setStatus("Loading…");
  gridEl.innerHTML = "";

  try{
    let data;
    if (state.method === "xhr"){
      data = await fetchXHR(state.q, state.page, state.perPage);
    } else if (state.method === "fetch"){
      data = await fetchWithPromises(state.q, state.page, state.perPage);
    } else {
      data = await fetchAsync(state.q, state.page, state.perPage);
    }
    renderResults(data);
  } catch(err){
    console.error(err);
    setStatus("Failed to fetch from Unsplash. Check your Access Key or try again.", "error");
    gridEl.innerHTML = "";
    pager.hidden = true;
  }
}

/* =======================
   Events
======================= */
btnSearch.addEventListener("click", () => { state.page = 1; runSearch(); });
btnSample.addEventListener("click", () => { qInput.value = "desert"; state.page = 1; runSearch(); });
qInput.addEventListener("keydown", e => { if(e.key === "Enter"){ state.page = 1; runSearch(); }});
document.querySelectorAll('input[name="method"]').forEach(r => {
  r.addEventListener("change", () => { state.method = r.value; state.page = 1; if(state.q) runSearch(); });
});
prevBtn.addEventListener("click", () => { if(state.page > 1){ state.page--; runSearch(); } });
nextBtn.addEventListener("click", () => { if(state.page < state.totalPages){ state.page++; runSearch(); } });

// Initial hint
setStatus("Enter a keyword then choose a method (XHR / fetch / async) and click Search.");
