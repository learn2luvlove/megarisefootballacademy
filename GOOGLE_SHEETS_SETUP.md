# Google Sheets + Auto Email Setup (Option A)

Follow these 5 quick steps (about 5 minutes, 100% free) to connect the Player Registration Form to your **Google Sheet**, **Google Drive** (for passport photos), and **admin email inbox**.

---

### Step 1: Create the Google Sheet
1. Go to [sheets.new](https://sheets.new) signed into the Google account you want to manage registrations with.
2. Name the spreadsheet: **`Megarise Football Academy Registrations`**.

### Step 2: Paste the Apps Script
1. In the top menu, click **Extensions → Apps Script**.
2. Delete any default code (`function myFunction() {}`).
3. Open [`google-apps-script/Code.gs`](google-apps-script/Code.gs), copy everything, and paste it into the Apps Script editor.
4. At the top of the pasted script, enter your admin email address:
   ```javascript
   const ADMIN_EMAIL = 'your-admin-email@gmail.com';
   ```
   *(Leave it blank if you only want Google Sheets without email alerts.)*
5. Click the **Save** icon (or `Ctrl + S`).

### Step 3: Deploy as a Web App
1. Click **Deploy → New deployment** (top right).
2. Click the gear icon next to **Select type** and choose **Web app**.
3. Set:
   - **Description:** `Megarise Registration API`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone` *(important — so players/parents can submit without logging in)*
4. Click **Deploy**, then **Authorize access** (choose your Google account → *Advanced* → *Go to … (unsafe)* → *Allow* — this only authorizes your own script to access your own Sheet, Drive, and Mail).
5. Copy the **Web app URL** (it looks like `https://script.google.com/macros/s/AKfycb.../exec`).

### Step 4: Connect the URL to the Website
Paste that `/exec` URL into `assets/js/main.js` near the top:
```javascript
const REGISTRATION_SCRIPT_URL = 'https://script.google.com/macros/s/YOUR_ID_HERE/exec';
```
*(Or just paste the URL in chat and I will update `main.js` and push it to GitHub for you!)*

### Step 5: Test It
1. Submit a test player registration on `register.html`.
2. You should see:
   - A new row added under the **`Registrations`** tab in your Google Sheet.
   - Any uploaded passport photo saved inside a **`Megarise Player Photos`** folder in your Google Drive (with a clickable link in the Sheet).
   - An instant summary email in your `ADMIN_EMAIL` inbox.
   - The green **“Saved to academy records”** badge in the confirmation popup, plus the working **Print / Save Slip as PDF** button and WhatsApp button.

> **Tip:** Whenever you edit `Code.gs` later, click **Deploy → Manage deployments → Edit (pencil) → New version → Deploy** so the same `/exec` URL picks up the changes.
