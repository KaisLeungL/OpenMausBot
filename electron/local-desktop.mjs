import { app } from "electron";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const profile = join(app.getPath("appData"), "OpenMausBot Local");
mkdirSync(profile, { recursive: true, mode: 0o700 });
app.setPath("userData", profile);
app.setPath("sessionData", profile);
app.commandLine.appendSwitch("disable-background-networking");
app.commandLine.appendSwitch("no-proxy-server");
