(() => {
  "use strict";
  // Leave empty until a separate, authorized receiver passes the documented tests.
  const RECEIVER = "";
  const labels = ["direct","contractor","partner","pricing","jobtread","instagram","tiktok","google","facebook","make","referral"];
  const params = new URLSearchParams(location.search);
  const path = location.pathname.split("/").pop();
  const roles = ["partner","contractor"];
  const role = value => roles.includes(value) ? value : null;
  const source = params.get("source");
  const audience = role(params.get("audience")) || role(source) ||
    (path === "partners.html" ? "partner" : path === "contractors.html" ? "contractor" : null);
  const channel = [params.get("utm_source"),source].find(v => labels.includes(v) && !role(v));
  const entry = channel || audience || (path === "pricing.html" ? "pricing" : null);
  // Keep channel and audience distinct. Never propagate free text or personal data.
  document.querySelectorAll('a[href]').forEach(a => {
    const raw = a.getAttribute("href");
    if (!/^[a-z]+\.html([?#]|$)/.test(raw)) return;
    const url = new URL(raw,location.href);
    if (audience) url.searchParams.set("audience",audience);
    if (channel || (entry && raw.startsWith("brief.html"))) url.searchParams.set("source",entry);
    if (raw.startsWith("brief.html") && audience) url.searchParams.set("topic",audience+"s");
    a.setAttribute("href", raw.split(/[?#]/)[0]+url.search+url.hash);
  });
  const rows = Array.from(document.querySelectorAll("[data-row]"));
  rows.forEach(b => b.addEventListener("click", () => {
    rows.forEach(row => {
      row.setAttribute("aria-pressed", String(row === b));
      document.getElementById("record-"+row.dataset.row).hidden = row !== b;
    });
  }));
  const byId = id => document.getElementById(id);
  const form = byId("intake");
  if (!form) return;
  const field = name => form.elements.namedItem(name);
  // Copy hints only. Never prefill the message or accept arbitrary URL text.
  const prompts = new Map([
    ["partners", "What would your client like to change?"],
    ["contractors", "Where does billing get hard to check?"],
    ["pricing", "What would you like us to estimate?"],
    ["tavola", "What would you like customers to be able to do?"],
    ["romulus", "Where could your team use another pair of hands?"],
    ["daylight", "Who needs to see the same work differently?"],
    ["vesuvius", "Which decisions need a second set of eyes?"]
  ]);
  const prompt = prompts.get(audience ? audience+"s" : params.get("topic"));
  if (prompt) byId("prompt").textContent = prompt;
  field("source").value = entry || "direct";
  const active = /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(RECEIVER) && !!window.crypto?.randomUUID && location.protocol === "https:";
  if (active) {
    form.action = RECEIVER;
    field("request_id").value = crypto.randomUUID();
    byId("notice").textContent = "Sending this form stores your details in our private Google Sheet and opens a separate receipt page. Wait for confirmation there.";
    byId("submit").textContent = "Send my brief →";
  }
  form.addEventListener("input", () => {
    byId("draft").hidden = true;
    field("workflow").setCustomValidity("");
    if (active) field("request_id").value = crypto.randomUUID();
  });
  form.addEventListener("submit", event => {
    const v = n => field(n).value.trim();
    if (!v("workflow") || v("website")) {
      event.preventDefault();
      field("workflow").setCustomValidity("Tell us about one example or idea.");
      form.reportValidity();
      return;
    }
    if (active) return; // normal form navigation. No local success state.
    event.preventDefault();
    const msg = ["Hello Cherry Street Labs,","",v("workflow"),"",
      ...(v("tools") ? ["Our tools — "+v("tools")] : []),
      "Reply to — "+v("email"),"Source — "+v("source"), ...(audience ? ["Audience — "+audience] : [])].join("\n");
    byId("message").value = msg;
    byId("compose").href = "mailto:ciao@cherrystreetlabs.com?subject=Project%20inquiry&body="+encodeURIComponent(msg);
    byId("draft").hidden = false;
    byId("feedback").textContent = "";
    byId("draft-title").focus();
  });
  byId("copy").addEventListener("click",async () => {
    try {
      await navigator.clipboard.writeText(byId("message").value);
      byId("feedback").textContent = "Copied. Paste the message into your email app to send it.";
    } catch {
      byId("message").focus(); byId("message").select();
      byId("feedback").textContent = "Select and copy the draft above.";
    }
  });
  form.hidden = false;
})();
