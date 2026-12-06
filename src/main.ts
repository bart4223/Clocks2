import welcome from "./texts/welcome.txt";
import { APP_NAME, APP_VERSION } from "./core/version.ts";

const log = document.getElementById("log") as HTMLTextAreaElement | null;
if (log) {
  log.value = `${welcome.trimEnd()}\n\n${APP_NAME} ${APP_VERSION}`;
}
