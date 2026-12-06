import welcome from "./texts/welcome.txt";
import { APP_NAME, APP_VERSION } from "./core/version.ts";
import { startApp } from "./ui/app.ts";

startApp({
  intro: [...welcome.trimEnd().split(/\r?\n/), "", `${APP_NAME} ${APP_VERSION}`, "Type Help for a list of commands."],
});
