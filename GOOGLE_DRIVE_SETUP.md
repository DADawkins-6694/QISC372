# Google Drive Sync Setup

The trackers share JSON files through a folder synchronized by Google Drive for desktop. No Firebase project or OneDrive account is needed.

## Set Up Each Computer

1. Install Google Drive for desktop and sign in to the same Google account on every computer.
2. In Google Drive, create a folder such as `My Drive/QI SC372 Shared Data` and make sure it is available in File Explorer on each computer.
3. Open the hosted tracker in Chrome or Edge. On the first use of each app, choose **Connect Google Drive Folder** and select that same synced folder. Grant read/write access.
4. For Housekeeping, Hours Tracking, and Cash Inventory, sign in to the tracker first, then connect the folder.
5. Repeat for each app on each computer. The apps create separate files in the chosen folder:
   - `Housekeeping_Tracker_Shared.json`
   - `Cash_Inventory_Shared.json`
   - `Attendance_Tracker_Shared.json`

The first connection merges the browser's existing records into its shared file. Later connections use the shared file as the source of truth. Keep the tracker page open for updates to sync; it checks the file every few seconds. Google Drive may take additional time to upload/download changes. Avoid editing the same record on two devices simultaneously.

Hours Tracking and Cash Inventory redirect to Log In unless the current browser tab has an active login session. Lock ends that session for both pages. This is a convenience gate, not security: the site and credentials are available to the browser, and data may also be accessible through local storage, shared files, or other pages. Secure protection requires authenticated hosting and restricted access to the data.

## Publishing

Publish `styles.css`, `script.js`, `page-access.js`, `clock-in-schedule.js`, `xlsx.full.min.js`, `xlsx.LICENSE`, `index.html`, `hours.html`, `log-in.html`, `Housekeeping-Tracker.html`, `cash_inventory_website_updated.html`, and `hours-tracking.html` to the GitHub Pages repository. The folder picker requires a secure page origin (HTTPS) and a supported browser such as Chrome or Edge.

## Clock-in Schedule

On each device, use the schedule file picker below Currently Clocked In to select `C:\Program Files (x86)\Common Files\schedule.xlsx`. Browsers cannot open that path automatically or verify that the selected file came from it. Select the file again after reloading the page or changing the workbook. The file is read locally and is not uploaded by the schedule feature.

The first worksheet must have `Name`, `Date`, and `Time` as the first three column headers, in that order. Use one shift per row. Enter dates and times as Excel date/time cells, or use dates in `YYYY-MM-DD` or `M/D/YYYY` format and times such as `9:00 AM` or `09:00`. Times are interpreted in `America/New_York`, independent of the device's time zone. Ambiguous or nonexistent daylight-saving times are rejected; correct the schedule if an error is displayed.

Each name appears from five minutes before its scheduled start through eight hours afterward, inclusive. The list refreshes while the page is open and is rechecked when clocking in. `Other` is always available, including when no file is selected or the file cannot be read. An invalid row makes the schedule unavailable until it is corrected and reselected. The device clock must be accurate. This is a dropdown convenience, not identity verification or a security control: anyone can select `Other` or supply a different workbook.
