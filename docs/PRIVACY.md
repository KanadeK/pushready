# PushReady privacy details

PushReady is designed to inspect a project without sending that project anywhere.

## What stays local

The browser reads the files that you explicitly select or drop. Scanning, rule evaluation, scoring, filtering, `.gitignore` suggestion generation, and Markdown or JSON report creation run in the page.

PushReady does not:

- Upload selected file names or contents
- Use a backend, database, account, or paid API
- Send analytics, telemetry, crash reports, or tracking events
- Load remote fonts, images, CDN packages, or third-party scripts
- Save project contents in `localStorage`, `sessionStorage`, IndexedDB, cookies, or a service-worker cache
- Modify files in the selected folder

The only preferences allowed in `localStorage` are the chosen language and theme.

## Redaction

Secret detection is heuristic. When a suspicious value is found, PushReady masks it before the finding enters application state. At most the first four and last four characters remain, with the middle replaced by asterisks.

The same redacted finding is used for the interface and exported reports. Avoid sharing a report until you have reviewed its file paths and context.

## Network behavior

The application is a set of static files. Loading a hosted copy requires the browser to request those application files from the host. After the app loads, scanning does not require a project-content request.

Opening an external GitHub, documentation, or demo link is an intentional browser navigation and is separate from scanning. Installing dependencies during development also uses npm and is outside the runtime privacy model.

For a local verification:

1. Build and serve the static app.
2. Open browser developer tools and select the Network panel.
3. Clear existing entries after the app finishes loading.
4. Select a safe local fixture and run a scan.
5. Confirm that no request containing project data is made.

This check observes PushReady's page behavior. It cannot audit the browser, extensions, operating system, antivirus software, developer tools, or other installed programs.

## Browser storage and memory

Selected file data and findings exist in memory while the page is open. Starting another scan, reloading, or closing the page removes that in-memory application state under normal browser behavior.

Browser and operating system memory management are outside PushReady's control. Use a trusted browser profile and device when inspecting sensitive work.

## Scanner limitations

PushReady is a conservative heuristic preflight check, not a security boundary or certification. False positives and false negatives are possible. Ignored directories, Git history, deleted files, remote branches, server settings, and files outside browser access are not inspected.

For defense in depth, use repository controls and dedicated tools such as GitHub Secret Scanning, Gitleaks, TruffleHog, dependency review, and professional security assessment.
