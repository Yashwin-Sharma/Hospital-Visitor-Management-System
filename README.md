# Hospital Visitor Management System

A frontend-only academic Internet Programming project built with **HTML5, CSS3, and Vanilla JavaScript**.

## Features

- Multi-hospital demonstration login and hospital account registration.
- Separate browser-storage datasets for each hospital ID.
- Dashboard with dynamic daily visitor statistics, recent visitors, current presence, and activity history.
- Visitor registration with patient association, schedule validation, restricted-patient authorization, and unique pass IDs.
- Visitor pass preview and print layout.
- Active visitor monitoring, overdue status, check-in, and check-out recording.
- Visitor history, search, filters, and sorting.
- Patient directory with add, edit, view, and visiting-permission controls.
- Hospital settings for visiting hours, simultaneous visitor limits, and default visit duration.
- Responsive maroon, off-white, and champagne-gold interface.

## Requirements

- A modern browser (Chrome, Edge, Firefox, or Safari).
- Visual Studio Code with the **Live Server** extension, or another static HTTP server.

No build process, package manager, backend, database server, or additional programming language is required.

## Run the project in your browser

**Option 1 — Open directly:** Extract the ZIP file and double-click `index.html`. The application uses regular browser scripts, so it does not require a server or Node.js.

**Option 2 — Use VS Code Live Server:**
1. Open the extracted `Hospital-Visitor-Management-System` folder in Visual Studio Code.
2. Open `index.html`.
3. Right-click in the editor and choose **Open with Live Server**.
4. The site will open in your browser. Use the credentials below to sign in.

The application is organized into readable JavaScript files and loads them in dependency order. No JavaScript module server configuration is required.

## Demonstration accounts

| Hospital | Hospital ID | Password |
|---|---|---|
| CityCare Hospital | `HOSP001` | `Hospital@123` |
| MedLife Hospital | `HOSP002` | `Hospital@123` |
| Royal Health Hospital | `HOSP003` | `Hospital@123` |

Each demonstration hospital is initialized with its own patient records and a small set of sample visit activity. Data is initialized once and then saved in browser storage.

## Storage model

- `localStorage` stores the demonstration hospital accounts and each hospital's local patient, visitor, settings, and activity records.
- `sessionStorage` stores the currently signed-in hospital ID.
- The remembered-login option stores only the Hospital ID, never the password.
- Records are partitioned by Hospital ID within this browser profile.

To clear all demonstration data manually, use the browser's developer tools and clear this site's local storage and session storage. The Settings page also has a per-hospital **Reset demo data** action.

## Project structure

```text
Hospital-Visitor-Management-System/
├── index.html
├── README.md
├── css/
│   └── style.css
└── js/
    ├── app.js
    ├── auth.js
    ├── config.js
    ├── dashboard.js
    ├── patients.js
    ├── storage.js
    ├── ui.js
    ├── utils.js
    └── visitors.js
```

The JavaScript files are classic browser scripts wrapped in a shared `window.HVMS` namespace. This keeps the code modular and readable while allowing the site to run by opening `index.html` directly.

## Important academic / security limitation

This is a **frontend-only demonstration**, not a production hospital system. Browser storage can be inspected or modified by the person using the browser. The demo stores credentials locally and does not provide server-side authentication, authorization, encryption, audit guarantees, or regulatory compliance. Do not enter real patient information, identity numbers, or confidential hospital data. A real deployment would require a properly secured backend, database, access controls, and security review.


## Readability update

The interface uses larger default typography for body text, form labels and inputs, navigation, tables, status badges, dialogs, and visitor passes. Mobile typography is adjusted separately to remain readable without overflowing narrow screens.
