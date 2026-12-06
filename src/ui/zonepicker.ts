import { resolveZone, searchZones } from "../core/zones.ts";
import { zoneOffsetLabel } from "../core/time.ts";

// Suchfeld mit Autovervollständigung statt der 600er-ComboBox der Vorlage.
export class ZonePicker {
  readonly element: HTMLElement;
  private readonly input: HTMLInputElement;
  private readonly list: HTMLElement;
  private matches: string[] = [];
  private active = 0;
  private current = "";

  constructor(
    private readonly zones: readonly string[],
    private readonly onSelect: (zone: string) => void,
  ) {
    this.element = document.createElement("div");
    this.element.className = "zonebar";
    this.input = document.createElement("input");
    this.input.className = "zone-input";
    this.input.type = "text";
    this.input.spellcheck = false;
    this.input.autocomplete = "off";
    this.input.setAttribute("aria-label", "Time zone");
    this.input.placeholder = "Search time zone…";
    this.list = document.createElement("div");
    this.list.className = "zone-list";
    this.list.hidden = true;
    this.list.setAttribute("role", "listbox");
    this.element.append(this.input, this.list);

    this.input.addEventListener("focus", () => this.input.select());
    this.input.addEventListener("input", () => this.refresh());
    this.input.addEventListener("keydown", (e) => this.onKey(e));
    this.input.addEventListener("blur", () => this.commitTyped());
  }

  setValue(zone: string): void {
    this.current = zone;
    if (document.activeElement !== this.input) this.input.value = zone;
  }

  private refresh(): void {
    this.matches = searchZones(this.input.value, this.zones);
    this.active = 0;
    this.render();
  }

  private render(): void {
    this.list.replaceChildren();
    if (this.matches.length === 0) {
      this.list.hidden = true;
      return;
    }
    const now = Date.now();
    this.matches.forEach((zone, i) => {
      const item = document.createElement("div");
      item.className = "zone-item" + (i === this.active ? " active" : "");
      item.setAttribute("role", "option");
      const name = document.createElement("span");
      name.textContent = zone;
      const off = document.createElement("span");
      off.className = "zone-offset";
      off.textContent = zoneOffsetLabel(now, zone);
      item.append(name, off);
      // pointerdown + preventDefault: das Feld verliert dabei nicht den Fokus
      item.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.choose(zone);
      });
      this.list.appendChild(item);
    });
    const r = this.input.getBoundingClientRect();
    this.list.style.left = `${r.left}px`;
    this.list.style.top = `${r.bottom + 2}px`;
    this.list.style.width = `${Math.max(r.width, 220)}px`;
    this.list.hidden = false;
  }

  private onKey(e: KeyboardEvent): void {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (this.matches.length === 0) return;
      e.preventDefault();
      const d = e.key === "ArrowDown" ? 1 : -1;
      this.active = (this.active + d + this.matches.length) % this.matches.length;
      this.render();
      this.list.children[this.active]?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (!this.list.hidden && this.matches[this.active]) this.choose(this.matches[this.active]);
      else this.commitTyped();
    } else if (e.key === "Escape") {
      e.preventDefault();
      this.close();
      this.input.value = this.current;
      this.input.blur();
    }
  }

  private choose(zone: string): void {
    this.input.value = zone;
    this.close();
    this.input.blur();
    if (zone !== this.current) {
      this.current = zone;
      this.onSelect(zone);
    }
  }

  private commitTyped(): void {
    this.close();
    const zone = resolveZone(this.input.value, this.zones);
    if (zone) {
      this.input.value = zone;
      if (zone !== this.current) {
        this.current = zone;
        this.onSelect(zone);
      }
    } else {
      this.input.value = this.current;
    }
  }

  private close(): void {
    this.list.hidden = true;
    this.matches = [];
  }
}
