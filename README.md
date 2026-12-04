# CueMark
This is a movie writing software based on Celtx

**Open it:** https://cassaphim.github.io/CueMark/

## What it does

- A home page with your five most recent scripts as page thumbnails, and tabs for the scripts you have open
- Film screenplay and stage play formats, with a right-click menu for every script element
- A Cast of Characters page that gives each character a color and marks them through the script
- A scene index that builds itself as you write
- Clean export in standard Courier, with no colors or notes
- **Download software** saves the app as one HTML file that runs offline; **Download script** saves the script as a PDF, a Word file, a Pages file or plain text
- **Open** reads Word (.docx), Apple Pages (.pages), PDF and plain text files and formats them into script elements
- **Save** (the disk icon) writes the script to a file on your computer. In Chrome and Edge it asks where once, then auto-saves to that file every 5 minutes
- Every script is also kept in the browser it was written in, so nothing is lost between visits on the same device
- **Connect a GitHub repository** (the band on the home page) keeps a copy of every script in a private repository on your own GitHub account and brings them into CueMark on any device you connect. It works with a key you make on GitHub for that one repository; there is no CueMark server

## Versions

The current version shows in the app's top bar. [CHANGELOG.md](CHANGELOG.md) lists what changed in each one.

## Files

- `index.html` is the whole app.
- `src/` holds the pieces it is built from. Run `./build.sh` to put `index.html` back together after a change.
- `CHANGELOG.md` sets the version number. The build reads its first heading.
