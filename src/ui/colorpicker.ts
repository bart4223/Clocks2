import { NAMED_COLORS } from "../core/colors.ts";

// Eigener Farbwähler: Farbfläche öffnet eine Palette mit den benannten Farben (wie in der Konsole)
// plus "Other…" für beliebige Farben über den Systemwähler. Läuft damit überall gleich, auch in der Mac-App.
export class ColorPicker {
  readonly element: HTMLElement;
  private readonly button: HTMLButtonElement;
  private readonly custom: HTMLInputElement;
  private popup: HTMLElement | null = null;
  private value = "";

  constructor(
    label: string,
    private readonly title: string,
    private readonly onChange: (color: string) => void,
  ) {
    this.element = document.createElement("div");
    this.element.className = "panel-color";
    this.element.title = title;
    const text = document.createElement("span");
    text.textContent = label;
    this.button = document.createElement("button");
    this.button.type = "button";
    this.button.className = "color-button";
    this.button.setAttribute("aria-label", title);
    this.button.addEventListener("click", () => (this.popup ? this.close() : this.open()));
    this.custom = document.createElement("input");
    this.custom.type = "color";
    this.element.append(text, this.button);
  }

  setValue(color: string): void {
    this.value = color.toLowerCase();
    this.button.style.background = this.value;
    this.custom.value = this.value;
    if (this.popup) this.markSelected();
  }

  private open(): void {
    const popup = document.createElement("div");
    popup.className = "color-popup";
    for (const [name, hex] of Object.entries(NAMED_COLORS)) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "color-swatch";
      b.dataset.color = hex;
      b.title = name;
      b.setAttribute("aria-label", name);
      b.style.background = hex;
      b.addEventListener("click", () => {
        this.onChange(hex);
        this.close();
      });
      popup.appendChild(b);
    }
    const other = document.createElement("label");
    other.className = "color-other";
    other.append("Other… ", this.custom);
    const forward = (): void => this.onChange(this.custom.value);
    this.custom.oninput = forward;
    this.custom.onchange = forward;
    popup.appendChild(other);

    document.body.appendChild(popup);
    this.popup = popup;
    this.markSelected();
    const r = this.button.getBoundingClientRect();
    popup.style.left = `${Math.max(4, Math.min(r.left, window.innerWidth - popup.offsetWidth - 4))}px`;
    popup.style.top = `${Math.min(r.bottom + 4, Math.max(4, window.innerHeight - popup.offsetHeight - 4))}px`;
    setTimeout(() => {
      document.addEventListener("pointerdown", this.outside, true);
      document.addEventListener("keydown", this.escape, true);
    });
  }

  private markSelected(): void {
    this.popup?.querySelectorAll<HTMLElement>(".color-swatch").forEach((s) => {
      s.classList.toggle("selected", s.dataset.color === this.value);
    });
  }

  private readonly outside = (e: Event): void => {
    const t = e.target as Node;
    if (this.popup?.contains(t) || this.button.contains(t)) return;
    this.close();
  };

  private readonly escape = (e: KeyboardEvent): void => {
    if (e.key === "Escape") this.close();
  };

  private close(): void {
    document.removeEventListener("pointerdown", this.outside, true);
    document.removeEventListener("keydown", this.escape, true);
    this.popup?.remove();
    this.popup = null;
  }
}
