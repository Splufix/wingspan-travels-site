# Connect Wingspan enquiries to Google Sheets

The website posts enquiry data to the Vercel function at `/api/enquiry`. That server function forwards it to this Apps Script receiver. The browser never receives the shared secret.

## 1. Prepare the receiver

1. Open the Wingspan enquiry receiver project in Apps Script and replace its starter code with `Code.gs` from this folder.
2. Save the project, select `setupWingspanEnquiries`, and run it.
3. In the Google authorization prompt, review and grant access to the Wingspan Enquiries sheet. The setup function stores the sheet ID in Script Properties and checks the `Enquiries` columns.

The columns are Date, Name, Email, Phone, Service, Destination, Travel dates, Travellers, Message, Label and Status. New rows start with a blank Label and `New` Status. Keep the spreadsheet restricted to the business owner and staff who need the records; do not publish it to the web.

## 2. Create the shared secret

Generate one random secret at least 32 characters long. Use the same value in both places below. Do not put it in website HTML, JavaScript, GitHub or a public document.

In Apps Script, open **Project Settings > Script Properties** and add:

- Property: `WINGSPAN_WEBHOOK_SECRET`
- Value: the random secret

## 3. Deploy the Apps Script receiver

1. Select **Deploy > New deployment**.
2. Choose **Web app**.
3. Set **Execute as** to your Google account.
4. Set access to **Anyone** so the Vercel server can call the URL. The receiver checks the shared secret before writing to the private sheet.
5. Deploy and copy the URL ending in `/exec`.

This makes the receiver URL publicly reachable; the shared secret prevents direct unauthenticated writes to the sheet. Keep the secret private and rotate it if it is exposed.

## 4. Add Vercel environment variables

In the Vercel project settings, add these environment variables for **Production**, **Preview** and **Development**:

- `GOOGLE_APPS_SCRIPT_URL` = the deployed `/exec` URL
- `GOOGLE_SHEETS_SHARED_SECRET` = the same random secret saved in Apps Script

Redeploy the site after adding the variables. Do not add either value to client-side code or commit them to GitHub.

## 5. Confirm the live flow

Submit one clearly identified test enquiry with non-personal test details. Confirm that a row appears in the private sheet and that WhatsApp opens with the same test message ready to review. Delete the test row after confirming. Real visitors still need to tap **Send** in WhatsApp; websites cannot send a WhatsApp message on a visitor's behalf without that action.
