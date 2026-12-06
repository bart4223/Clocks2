import welcome from "./texts/welcome.txt";
import { APP_NAME, APP_VERSION } from "./core/version.ts";
import { createClock } from "./core/clock.ts";
import { ClockView } from "./ui/clockview.ts";
import { startTicker } from "./ui/ticker.ts";

const log = document.getElementById("log") as HTMLTextAreaElement;
log.value = `${welcome.trimEnd()}\n\n${APP_NAME} ${APP_VERSION}`;

const stage = document.getElementById("stage") as HTMLElement;
const views: ClockView[] = [];

const view = new ClockView(createClock());
views.push(view);
stage.appendChild(view.element);
view.attach();

startTicker((now) => {
  for (const v of views) v.update(now);
});
