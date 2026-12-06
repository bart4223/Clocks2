import welcome from "./texts/welcome.txt";
import { APP_NAME, APP_VERSION } from "./core/version.ts";
import { startApp } from "./ui/app.ts";

const log = document.getElementById("log") as HTMLTextAreaElement;
log.value = `${welcome.trimEnd()}\n\n${APP_NAME} ${APP_VERSION}`;

startApp();
