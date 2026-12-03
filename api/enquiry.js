const ALLOWED_SERVICES = new Set(["Flights", "Visa help", "Tours"]);
const MAX_LENGTHS = {
  name: 120,
  email: 254,
  phone: 40,
  service: 32,
  destination: 120,
  travelDate: 120,
  travellers: 12,
  message: 2000,
};

function cleanText(value, maxLength) {
  return String(value ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, maxLength);
}

module.exports = async function enquiryHandler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed." });
  }

  const body = typeof req.body === "object" && req.body !== null ? req.body : {};
  if (body.company_website) {
    return res.status(200).json({ ok: true });
  }

  const enquiry = Object.fromEntries(
    Object.entries(MAX_LENGTHS).map(([field, limit]) => [field, cleanText(body[field], limit)]),
  );

  if (!enquiry.name || !enquiry.email || !enquiry.service || !enquiry.message) {
    return res.status(400).json({ ok: false, error: "Please complete the required fields." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(enquiry.email)) {
    return res.status(400).json({ ok: false, error: "Please enter a valid email address." });
  }
  if (!ALLOWED_SERVICES.has(enquiry.service)) {
    return res.status(400).json({ ok: false, error: "Please choose one of the listed services." });
  }
  if (enquiry.travellers && !/^\d{1,3}$/.test(enquiry.travellers)) {
    return res.status(400).json({ ok: false, error: "Please enter a valid number of travellers." });
  }

  const scriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
  const sharedSecret = process.env.GOOGLE_SHEETS_SHARED_SECRET;
  if (!scriptUrl || !sharedSecret) {
    return res.status(503).json({ ok: false, error: "The enquiry sheet connection is not configured yet." });
  }
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec(?:\?.*)?$/.test(scriptUrl)) {
    return res.status(503).json({ ok: false, error: "The enquiry sheet endpoint is not configured correctly." });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const upstream = await fetch(scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ ...enquiry, sharedSecret }),
      redirect: "follow",
      signal: controller.signal,
    });
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok || result.ok !== true) {
      // Keep diagnostics limited to the receiver's fixed validation/error text.
      // Never log enquiry fields or the shared secret.
      console.error("Google Sheets receiver rejected enquiry:", upstream.status, result.error || "No receiver error returned.");
      return res.status(502).json({ ok: false, error: "The enquiry sheet could not save this message." });
    }
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(502).json({ ok: false, error: "The enquiry sheet is temporarily unavailable." });
  } finally {
    clearTimeout(timeout);
  }
};
