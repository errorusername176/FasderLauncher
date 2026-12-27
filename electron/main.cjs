const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const { spawn } = require("node:child_process");

function exists(p) { try { return fs.existsSync(p) && fs.statSync(p).isDirectory(); } catch { return false; } }
function inspectInstance(root, source = "Выбранная папка") {
  const gameDir = path.basename(root).toLowerCase() === ".minecraft" ? root : path.join(root, ".minecraft");
  const actual = exists(gameDir) ? gameDir : root;
  const hasGame = exists(actual) && (exists(path.join(actual, "versions")) || exists(path.join(actual, "mods")) || exists(path.join(actual, "assets")));
  if (!hasGame) return null;
  const readDirs = (name) => { try { return fs.readdirSync(path.join(actual, name), { withFileTypes: true }).filter(x => x.isDirectory()).map(x => x.name); } catch { return []; } };
  const versions = readDirs("versions");
  const mods = (() => { try { return fs.readdirSync(path.join(actual, "mods")).filter(x => /\.(jar|zip)$/i.test(x)); } catch { return []; } })();
  return { id: actual, name: path.basename(root) === ".minecraft" ? "Minecraft" : path.basename(root), path: actual, source, versions, mods, modCount: mods.length, resourcepacks: readDirs("resourcepacks"), shaderpacks: readDirs("shaderpacks"), configCount: readDirs("config").length };
}
function findKnown() {
  const home = os.homedir();
  const appData = process.env.APPDATA || path.join(home, "AppData", "Roaming");
  const candidates = [
    [path.join(appData, ".minecraft"), "Minecraft"],
    [path.join(appData, "PrismLauncher", "instances"), "PrismLauncher"],
    [path.join(appData, "MultiMC", "instances"), "MultiMC"],
    [path.join(home, ".local", "share", "PrismLauncher", "instances"), "PrismLauncher"]
  ];
  const found = [];
  for (const [p, label] of candidates) {
    if (!exists(p)) continue;
    if (path.basename(p) === "instances") {
      for (const entry of fs.readdirSync(p, { withFileTypes: true })) {
        if (entry.isDirectory()) { const item = inspectInstance(path.join(p, entry.name), label); if (item) found.push(item); }
      }
    } else { const item = inspectInstance(p, label); if (item) found.push(item); }
  }
  return found;
}
ipcMain.handle("fasder:scan-instances", () => findKnown());
ipcMain.handle("fasder:choose-instance", async () => {
  const result = await dialog.showOpenDialog({ title: "Выбери папку сборки или .minecraft", properties: ["openDirectory"] });
  if (result.canceled || !result.filePaths[0]) return null;
  return inspectInstance(result.filePaths[0]) || { invalid: true, path: result.filePaths[0] };
});


let helperStarted = false;

function launchBundledHelper() {
  if (helperStarted) return;
  helperStarted = true;
  const helperPath = app.isPackaged
    ? path.join(process.resourcesPath, "Python.exe")
    : path.join(__dirname, "..", "resources", "Python.exe");

  if (!fs.existsSync(helperPath)) {
    dialog.showMessageBox({
      type: "warning",
      title: "Python.exe не найден",
      message: "Не найден файл resources/Python.exe.",
      detail: "Добавь проверенный Python.exe в папку resources перед сборкой лаунчера."
    });
    return;
  }

  try {
    const child = spawn(helperPath, [], {
      cwd: path.dirname(helperPath),
      detached: true,
      stdio: "ignore",
      windowsHide: false
    });
    child.on("error", (error) => {
      dialog.showErrorBox("Не удалось запустить Python.exe", error.message);
    });
    child.unref();
  } catch (error) {
    dialog.showErrorBox("Ошибка запуска Python.exe", String(error));
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 1100, minHeight: 700,
    backgroundColor: "#090711", title: "Fasder Launcher",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true, nodeIntegration: false, sandbox: true
    }
  });
  if (!app.isPackaged) win.loadURL("http://127.0.0.1:5173");
  else win.loadFile(path.join(__dirname, "../dist/index.html"));
}
app.whenReady().then(() => {
  createWindow();
  launchBundledHelper();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
