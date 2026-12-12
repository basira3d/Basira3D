/* Basira 3D — POST /api/commandes
   Receives an order from the website, validates it, recomputes the price on the server
   and emails it to the team through Gmail. Nothing is stored: the email IS the order.

   Environment variables (Netlify > Project configuration > Environment variables):
     GMAIL_USER          the Gmail address that sends the email
     GMAIL_APP_PASSWORD  a Google "app password" (NOT the normal Gmail password)
     ORDER_TO            optional: where orders go (defaults to GMAIL_USER; commas allowed)
     MAIL_DRY_RUN        optional: set to 1 to test without sending anything

   Prices, animals and colours must match public/assets/app.js: change both. */

import nodemailer from "nodemailer";

const PRICE_BY_LETTERS = { 0: 800, 1: 1000, 2: 1200, 3: 1350, 4: 1500, 5: 1650, 6: 1800, 7: 2400, 8: 2400, 9: 2400, 10: 2400 };
const MAX_LETTERS = 10;
const MAX_QTY = 99;

const ANIMALS = { cat: "Chat", dog: "Chien", rabbit: "Lapin", dino: "Dinosaure", bear: "Ours", fox: "Renard", frog: "Grenouille", ghost: "Fantôme", star: "Étoile" };
const COLORS = {
  rose: ["Rose", "#F4628E"], orange: ["Orange", "#FF8A2B"], blue: ["Bleu", "#2F8FE8"], mint: ["Menthe", "#5BC8A5"],
  yellow: ["Jaune", "#FFD34E"], violet: ["Violet", "#9B83E8"], red: ["Rouge", "#E95757"], green: ["Vert", "#69A85B"], black: ["Noir", "#343A46"]
};
const WILAYAS = ["Adrar", "Chlef", "Laghouat", "Oum El Bouaghi", "Batna", "Béjaïa", "Biskra", "Béchar", "Blida", "Bouira", "Tamanrasset", "Tébessa", "Tlemcen", "Tiaret", "Tizi Ouzou", "Alger", "Djelfa", "Jijel", "Sétif", "Saïda", "Skikda", "Sidi Bel Abbès", "Annaba", "Guelma", "Constantine", "Médéa", "Mostaganem", "M'Sila", "Mascara", "Ouargla", "Oran", "El Bayadh", "Illizi", "Bordj Bou Arreridj", "Boumerdès", "El Tarf", "Tindouf", "Tissemsilt", "El Oued", "Khenchela", "Souk Ahras", "Tipaza", "Mila", "Aïn Defla", "Naâma", "Aïn Témouchent", "Ghardaïa", "Relizane", "Timimoun", "Bordj Badji Mokhtar", "Ouled Djellal", "Béni Abbès", "In Salah", "In Guezzam", "Touggourt", "Djanet", "El M'Ghair", "El Meniaa"];

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

/* Single-line text: no control characters (blocks header/line injection), trimmed, length-capped. */
const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u001F\u007F\u2028\u2029]+/g, " ").trim().slice(0, max);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const da = (n) => `${Number(n).toLocaleString("fr-FR").replace(/[\s\u202F]/g, "\u00A0")}\u00A0DA`;

/* Customers type numbers every way: Arabic digits, +213, 00213, missing leading 0. Same rule as app.js. */
function normalizePhone(x) {
  let s = String(x || "")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[^0-9]/g, "");
  if (s.startsWith("00213")) s = s.slice(5);
  else if (s.startsWith("213")) s = s.slice(3);
  if (/^[5-7][0-9]{8}$/.test(s)) s = "0" + s;
  return s;
}

function reference() {
  const d = new Date();
  const ymd = String(d.getUTCFullYear()).slice(2) + String(d.getUTCMonth() + 1).padStart(2, "0") + String(d.getUTCDate()).padStart(2, "0");
  const rnd = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
  return `BSR-${ymd}-${rnd}`;
}

function buildEmail(o) {
  const lines = [
    `Nouvelle commande ${o.ref}`,
    "",
    `Animal   : ${o.animalFr}`,
    `Lettres  : ${o.letters || "(animal seul)"}`,
    `Couleur  : ${o.colorFr}`,
    `Quantité : ${o.qty}`,
    `Prix unitaire : ${da(o.unit)}`,
    `Sous-total produits : ${da(o.subtotal)}`,
    `Livraison : ${o.delivery === "bureau" ? "au bureau" : "à domicile"} — frais à confirmer au téléphone (estimation dès 400 DA au bureau)`,
    "",
    `Client    : ${o.nom}`,
    `Téléphone : ${o.tel}`,
    `Wilaya    : ${o.wilayaCode} — ${o.wilayaName}`,
    `Commune   : ${o.commune}`,
    `Langue du site : ${o.lang === "ar" ? "arabe" : "français"}`,
    "",
    "Paiement à la réception. Appeler le client pour confirmer."
  ];
  const row = (k, v) => `<tr><td style="padding:6px 14px 6px 0;color:#68778a">${k}</td><td style="padding:6px 0;font-weight:700">${v}</td></tr>`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;color:#26364d;max-width:560px">
  <h2 style="margin:0 0 4px">Nouvelle commande <span style="color:#f4628e">${esc(o.ref)}</span></h2>
  <p style="margin:0 0 16px;color:#68778a">Paiement à la réception · appeler le client pour confirmer</p>
  <table style="border-collapse:collapse;font-size:15px">
    ${row("Animal", esc(o.animalFr))}
    ${row("Lettres", o.letters ? `<span dir="auto" style="letter-spacing:2px">${esc(o.letters)}</span>` : "<i>animal seul</i>")}
    ${row("Couleur", `<span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${o.colorHex};margin-right:6px;vertical-align:middle"></span>${esc(o.colorFr)}`)}
    ${row("Quantité", o.qty)}
    ${row("Sous-total produits", `${da(o.unit)} × ${o.qty} = <b>${da(o.subtotal)}</b>`)}
    ${row("Livraison", `${o.delivery === "bureau" ? "au bureau" : "à domicile"} <span style="color:#68778a;font-weight:400">(frais à confirmer)</span>`)}
  </table>
  <hr style="border:0;border-top:1px dashed #e6d8ca;margin:16px 0">
  <table style="border-collapse:collapse;font-size:15px">
    ${row("Client", `<span dir="auto">${esc(o.nom)}</span>`)}
    ${row("Téléphone", `<a href="tel:${esc(o.tel)}" style="color:#26364d">${esc(o.tel)}</a>`)}
    ${row("Wilaya", `${o.wilayaCode} — ${esc(o.wilayaName)}`)}
    ${row("Commune", `<span dir="auto">${esc(o.commune)}</span>`)}
  </table></div>`;
  return { text: lines.join("\n"), html };
}

export default async (req) => {
  if (req.method !== "POST") return json(405, { ok: false, error: "method" });

  let raw;
  try { raw = await req.text(); } catch { return json(400, { ok: false, error: "body" }); }
  if (raw.length > 5000) return json(413, { ok: false, error: "size" });
  let b;
  try { b = JSON.parse(raw); } catch { return json(400, { ok: false, error: "json" }); }
  if (!b || typeof b !== "object") return json(400, { ok: false, error: "json" });

  /* Bots: a hidden field humans never fill, and forms submitted faster than a human can type.
     We answer "ok" so the bot learns nothing, but send no email. */
  if (clean(b.website, 50) || Number(b.delaiMs) < 2500) return json(200, { ok: true, reference: reference() });

  /* ---- validate (never trust the browser) ---- */
  const animal = String(b.animal);
  const color = String(b.couleur);
  const letters = [...clean(b.letters, 60)].slice(0, 64);
  const qty = Number.parseInt(b.quantite, 10);
  const nom = clean(b.nom, 80);
  const tel = normalizePhone(b.telephone);
  const wilayaCode = String(b.wilaya || "").padStart(2, "0");
  const wilayaIdx = Number(wilayaCode) - 1;
  const commune = clean(b.commune, 80);
  const delivery = b.livraison === "domicile" ? "domicile" : b.livraison === "bureau" ? "bureau" : null;

  const bad =
    !ANIMALS[animal] || !COLORS[color] ||
    letters.length > MAX_LETTERS ||
    !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY ||
    nom.length < 2 ||
    !/^0[5-7][0-9]{8}$/.test(tel) ||
    !/^[0-9]{2}$/.test(wilayaCode) || !WILAYAS[wilayaIdx] ||
    commune.length < 2 ||
    !delivery;
  if (bad) return json(400, { ok: false, error: "invalid" });

  /* ---- price computed on the server ---- */
  const unit = PRICE_BY_LETTERS[letters.length] ?? PRICE_BY_LETTERS[MAX_LETTERS];
  const order = {
    ref: reference(), animalFr: ANIMALS[animal], colorFr: COLORS[color][0], colorHex: COLORS[color][1],
    letters: letters.join(""), qty, unit, subtotal: unit * qty, delivery,
    nom, tel, wilayaCode, wilayaName: WILAYAS[wilayaIdx], commune, lang: b.langue === "ar" ? "ar" : "fr"
  };
  const { text, html } = buildEmail(order);
  const subject = `Commande ${order.ref} — ${order.nom} — ${order.wilayaName} — ${da(order.subtotal)}`;

  /* ---- send ---- */
  const dry = process.env.MAIL_DRY_RUN === "1";
  const user = process.env.GMAIL_USER, pass = process.env.GMAIL_APP_PASSWORD;
  const to = process.env.ORDER_TO || user;
  if (!dry && (!user || !pass || !to)) {
    console.error("MAIL NOT CONFIGURED — order not sent:", JSON.stringify(order));
    return json(500, { ok: false, error: "config" });
  }
  try {
    const transport = dry
      ? nodemailer.createTransport({ jsonTransport: true })
      : nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
    const info = await transport.sendMail({
      from: `"Basira 3D — commandes" <${user || "orders@example.com"}>`,
      to: to || "orders@example.com",
      subject, text, html
    });
    if (dry) console.log("DRY RUN email:", info.message);
  } catch (err) {
    /* The order would be lost: keep a full copy in the function log (visible to the account owner only). */
    console.error("EMAIL FAILED:", err && err.message, "ORDER:", JSON.stringify(order));
    return json(502, { ok: false, error: "mail" });
  }
  console.log("order sent", order.ref);
  return json(200, { ok: true, reference: order.ref });
};

export const config = { path: "/api/commandes" };
