const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("fasder", {
  scanInstances: () => ipcRenderer.invoke("fasder:scan-instances"),
  chooseInstance: () => ipcRenderer.invoke("fasder:choose-instance")
});
