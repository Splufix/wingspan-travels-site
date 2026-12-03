const SHEET_NAME = "Enquiries";
const SHEET_ID_PROPERTY = "WINGSPAN_SHEET_ID";
const SPREADSHEET_ID = "1me3Yxc0ARQsExsJi903k35oNEx0o4daYIcjdfjOBlw8";
const SECRET_PROPERTY = "WINGSPAN_WEBHOOK_SECRET";
const HEADERS = [
  "Date",
  "Name",
  "Email",
  "Phone",
  "Service",
  "Destination",
  "Travel dates",
  "Travellers",
  "Message",
  "Label",
  "Status",
];

/** Run once from the standalone Apps Script project to prepare its tab and save its ID. */
function setupWingspanEnquiries() {
  const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);

  let sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) {
    const firstSheet = spreadsheet.getSheets()[0];
    if (firstSheet.getLastRow() === 0 && firstSheet.getLastColumn() === 0) {
      firstSheet.setName(SHEET_NAME);
      sheet = firstSheet;
    } else {
      sheet = spreadsheet.insertSheet(SHEET_NAME);
    }
  }

  const currentHeaders = sheet.getRange(1, 1, 1, HEADERS.length).getDisplayValues()[0];
  if (sheet.getLastRow() === 0 || currentHeaders.every((value) => value === "")) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold").setBackground("#12263F").setFontColor("#FFFFFF");
    sheet.autoResizeColumns(1, HEADERS.length);
  } else if (HEADERS.some((header, index) => currentHeaders[index] !== header)) {
    throw new Error("The Enquiries tab already has different headers. Rename or clear the tab before setup.");
  }

  PropertiesService.getScriptProperties().setProperty(SHEET_ID_PROPERTY, spreadsheet.getId());
  console.log("Wingspan Enquiries sheet is ready: " + spreadsheet.getUrl());
}

/** Health-check URL. It reveals no sheet ID or secret. */
function doGet() {
  return jsonOutput({ ok: true, service: "Wingspan enquiry receiver" });
}

/** Receives validated form data from the Vercel server function. */
function doPost(event) {
  try {
    const properties = PropertiesService.getScriptProperties();
    const expectedSecret = properties.getProperty(SECRET_PROPERTY);
    const payload = JSON.parse(event && event.postData && event.postData.contents || "{}");

    if (!expectedSecret || payload.sharedSecret !== expectedSecret) {
      return jsonOutput({ ok: false, error: "Unauthorized" });
    }

    const service = safeText(payload.service, 32);
    const allowedServices = ["Flights", "Visa help", "Tours"];
    if (!allowedServices.includes(service)) return jsonOutput({ ok: false, error: "Invalid service" });

    const name = safeText(payload.name, 120);
    const email = safeText(payload.email, 254);
    const message = safeText(payload.message, 2000);
    if (!name || !email || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonOutput({ ok: false, error: "Required fields are invalid" });
    }

    const spreadsheetId = properties.getProperty(SHEET_ID_PROPERTY);
    if (!spreadsheetId) return jsonOutput({ ok: false, error: "Sheet setup is incomplete" });
    const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName(SHEET_NAME);
    if (!sheet) return jsonOutput({ ok: false, error: "Enquiries tab is missing" });

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      sheet.appendRow([
        new Date(),
        safeSheetText(name),
        safeSheetText(email),
        safeSheetText(payload.phone, 40),
        safeSheetText(service, 32),
        safeSheetText(payload.destination, 120),
        safeSheetText(payload.travelDate, 120),
        safeSheetText(payload.travellers, 12),
        safeSheetText(message, 2000),
        "",
        "New",
      ]);
    } finally {
      lock.releaseLock();
    }

    return jsonOutput({ ok: true });
  } catch (error) {
    console.error("Wingspan enquiry save failed: " + error.message);
    return jsonOutput({ ok: false, error: "Unable to save enquiry" });
  }
}

function safeText(value, maxLength) {
  return String(value == null ? "" : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLength);
}

function safeSheetText(value, maxLength) {
  const text = safeText(value, maxLength);
  return /^[=+@-]/.test(text) ? "'" + text : text;
}

function jsonOutput(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
