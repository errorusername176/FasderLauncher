# Fasder Launcher (prototype)

Desktop UI prototype for Windows 11, built with Electron + React + Vite.

## Requirements
- Windows 10/11
- Node.js 20 LTS or newer
- npm

## Run in development
1. Install Node.js from https://nodejs.org/
2. Extract this folder.
3. Open PowerShell in the `FasderLauncher` folder.
4. Run:

```powershell
npm install
npm run dev
```

## Build the web assets
```powershell
npm run build
```

Then run the packaged app shell with:
```powershell
npm start
```

For a distributable Windows installer, add `electron-builder` or `electron-forge` in a later packaging step.

## Current prototype scope
- Custom dark violet Fasder UI.
- Main screen, mod catalog, builds and settings views.
- Live metadata search against the public Modrinth API.
- Version and RAM selectors in settings.
- Modrinth results can be added to a temporary in-app selection list.

## Not implemented yet
- Actual Minecraft installation / launch engine.
- Microsoft account OAuth and Minecraft entitlement checks.
- Ely.by authentication integration.
- Mod file downloads, dependency resolution, loader installation and profile management.
- CurseForge API integration (requires an API key and compliance with its API terms).

The prototype does not bypass Minecraft authentication or licensing. The “Add” button currently marks a mod in the UI only; it does not download files or modify `.minecraft`.
