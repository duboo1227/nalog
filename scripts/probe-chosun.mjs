import { parseRss } from "./fetch-news.mjs";
const UA = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36", "accept-language": "ko-KR" };
const t = await (await fetch("https://www.chosun.com/arc/outboundfeeds/rss/category/economy/?outputType=xml", { headers: UA })).text();
const items = parseRss(t).slice(0, 40);
const out = [];
for (const it of items) {
  const h = await (await fetch(it.link, { headers: UA })).text();
  const ctx = re => { const m = h.match(re); return m ? h.slice(Math.max(0, m.index - 70), m.index + 90).replace(/\s+/g, " ") : "-"; };
  out.push({ t: it.title.slice(0, 30), n: (h.match(/조선멤버십/g) || []).length, free: (h.match(/"isAccessibleForFree"\s*:\s*"?(\w+)/) || [])[1] || "-",
    prem: (h.match(/"(premium|is_premium|isPremium|paywall|subscriber|membership)[^"]{0,20}"\s*:\s*("?[\w]+"?)/gi) || []).slice(0, 4).join(" | "), c1: ctx(/조선멤버십/) });
}
out.forEach(o => console.log(`## ${o.n}회 free=${o.free} ${o.t}\n   prem: ${o.prem}\n   ctx: ${o.c1.slice(0, 160)}`));
