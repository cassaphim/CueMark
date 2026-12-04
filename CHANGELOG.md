# CueMark updates

The first heading below is the current version. The app reads this file for its version number and its Version history window.

## 1.5.0 (2026-12-04)
- Connect a GitHub repository: a band at the top of the home page connects CueMark to a private repository on your own GitHub account. Every script on the device is copied there, and the scripts in it appear in CueMark on any other device you connect
- Connecting takes three steps in one window: make the repository, make a key that opens only that repository, paste the key. GitHub's pages open with the settings already filled in
- Changes go to the repository every 5 minutes, when you return to the home page, when you close a script, and when you press Sync now. The status bar says whether the open script is synced
- If the same script was changed on two devices, both versions are kept. Removing a script removes it from the repository and from your other devices, unless one of them has changed it since
- The key is kept in the browser and sent only to GitHub. Disconnect, under Manage, removes it. CueMark has no server of its own and never sees your scripts
- Not available on the copy of CueMark that runs inside Claude, which cannot reach GitHub

## 1.4.1 (2026-12-02)
- Credits: a credit line at the right of the top bar opens a window naming who created and designed CueMark and who wrote the code

## 1.4.0 (2026-12-02)
- Download script now asks which kind of file you want: PDF, Word, Pages or text
- New Word (.docx) export, with a named style for each script element, a title page, a cast list and page numbers
- New Pages (.pages) export. CueMark writes the script into a blank document saved from Pages, with a named style for each script element. Page numbers are not included; add them in Pages from the Insert menu
- Open now reads PDF files and formats them as a script. It works with PDFs that hold real text, such as those exported by writing apps, Word, Pages, browsers and CueMark itself. Scanned pages and locked PDFs cannot be read, and Open says so
- Word and Pages files keep more when opened: paragraph styles named for script elements are trusted, and bold, italic and underline come through

## 1.3.0 (2026-12-01)
- Home page: your five most recent scripts as page thumbnails, with tiles to start a screenplay, start a stage play, or open a file
- Every script you write or open is kept in this browser, so opening a file no longer replaces the one you had
- Tabs along the top for the scripts you have open, each with its own undo history and place on the page
- Home icon beside the cuemark logotype
- Save: a disk icon in the script toolbar writes the script to a file on your computer. In Chrome and Edge the browser's Save window asks where the first time, and later saves go to the same file
- Auto-save: every 5 minutes, and when you leave the tab or close a script, changes are written to the file you saved to (Chrome and Edge). Other browsers can only write a file when you press Save, so there the icon shows a dot when the file is behind

## 1.2.0 (2026-11-23)
- Open now reads Word (.docx), Apple Pages (.pages) and plain text files, and formats them into script elements as they come in
- Speakers found in an opened script are added to the cast and color tagged
- Opening a file can be undone, and a file can be dropped onto the window to open it
- Version number in the top bar, with this history behind it
- The downloaded app file carries its version in its name

## 1.1.0 (2026-11-23)
- Download software and Download script buttons, pinned to the top of the page area
- Published on GitHub at cassaphim.github.io/CueMark

## 1.0.0 (2026-11-22)
- First build: screenplay and stage play formats with a right-click menu for every element
- Cast of Characters page with a color for each character, marked through the script
- Scene index that builds itself, clean Courier PDF export, title page
