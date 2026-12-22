(() => {
  "use strict";
  // Leave empty until a separate, authorized receiver passes the documented tests.
  const RECEIVER = "";
  const params = new URLSearchParams(location.search);
  const page = location.pathname.split("/").pop();
  const roles = ["agency","bookkeeper","partner","contractor"];
  const channels = ["direct","jobtread","instagram","tiktok","google","facebook","make","referral","email","linkedin","youtube","x","newsletter"];
  const role = v => roles.includes(v) ? v : null;
  const source = params.get("source")?.toLowerCase();
  const channel = [params.get("utm_source")?.toLowerCase(),source].find(v => channels.includes(v));
  // Only short campaign slugs, never arbitrary query strings or form contents.
  const tags = new URLSearchParams();
  if (channel) tags.set("utm_source",channel);
  for (const key of ["utm_medium","utm_campaign","utm_content","utm_term","utm_id"]) {
    const value = params.get(key);
    if (/^[a-z0-9][a-z0-9._-]{0,63}$/i.test(value || "")) tags.set(key,value);
  }
  const sections = {"#agencies":"agency","#bookkeepers":"bookkeeper"};
  const initial = role(params.get("audience")) || role(source) ||
    (page === "partners.html" ? "partner" : page === "contractors.html" ? "contractor" : null);
  const links = [...document.querySelectorAll("a[href]")].map(a => [a,a.getAttribute("href")]);
  function route() {
    const current = (page === "partners.html" && sections[location.hash]) || initial;
    for (const [a,raw] of links) {
      const booking = raw.startsWith("https://calendly.com/ciao-cherrystreetlabs/");
      if (!booking && !/^[a-z]+\.html([?#]|$)/.test(raw)) continue;
      const url = new URL(raw,location.href);
      tags.forEach((v,k)=>url.searchParams.set(k,v));
      if (booking) {
        a.href=url.href;
        continue;
      }
      const dest = raw.split(/[?#]/)[0];
      // Explicit destinations switch intent. A demo embedded in the partner path does not.
      let next = role(url.searchParams.get("audience")) || current;
      if (dest === "partners.html") next = sections[url.hash] || "partner";
      if (dest === "contractors.html" && !url.searchParams.has("audience")) next = "contractor";
      if (next) url.searchParams.set("audience",next);
      if (dest === "brief.html") {
        if (next) url.searchParams.set("topic", next === "agency" ? "agencies" : next+"s");
        const origin = channel || "direct";
        if (origin) url.searchParams.set("source",origin);
      }
      a.setAttribute("href",dest+url.search+url.hash);
    }
  }
  route();
  if (page === "partners.html") window.addEventListener("hashchange",route);
  const audience = initial;
  const entry = channel || "direct";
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
    ["agencies", "What feature is approved, what’s the stack, and when is it due?"],
    ["bookkeepers", "Which check do you repeat for your clients at close?"],
    ["contractors", "Where does billing get hard to check?"],
    ["pricing", "What would you like us to estimate?"],
    ["tavola", "What would you like customers to be able to do?"],
    ["romulus", "Where could your team use another pair of hands?"],
    ["daylight", "Who needs to see the same work differently?"],
    ["vesuvius", "Which decisions need a second set of eyes?"]
  ]);
  const need = byId("need");
  const question = byId("prompt");
  const generic = question.textContent;
  const topic = params.get("topic");
  const choices = {
    agency: prompts.get("agencies"), bookkeeper: prompts.get("bookkeepers"),
    contractor: prompts.get("contractors"),
    product: "What would you like people to be able to do?",
    process: "Which part of the work takes the most time?",
    other: generic
  };
  if (audience && Object.hasOwn(choices, audience)) need.value = audience;
  const updatePrompt = () => {
    question.textContent = choices[need.value] || generic;
    byId("draft").hidden = true;
  };
  if (need.value) updatePrompt();
  else question.textContent = prompts.get(audience === "partner" ? "partners" : topic) || generic;
  need.addEventListener("change", updatePrompt);
  field("source").value = entry;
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
    const selected = role(need.value) || (!need.value && audience === "partner" ? "partner" : null);
    const msg = ["Hello Cherry Street Labs,","",v("workflow"),"",
      ...(v("tools") ? ["Our tools — "+v("tools")] : []),
      "Reply to — "+v("email"),"Source — "+v("source"), ...(selected ? ["Audience — "+selected] : []),
      ...(need.value ? ["Help — "+need.selectedOptions[0].textContent] : []),
      ...[...tags].filter(([k])=>k!=="utm_source").map(([k,v])=>k+" — "+v)].join("\n");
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
