import { complete, execute, findCommand } from "../core/commands.ts";
import type { CommandContext, Completion } from "../core/commands.ts";

const MAX_OUTPUT_LINES = 500;

// Kleine Konsole unten (Befehle aus core/commands.ts), mit Historie und Autovervollständigung.
export class ConsoleView {
  private readonly input: HTMLInputElement;
  private readonly list: HTMLElement;
  private completion: Completion = { from: 0, items: [] };
  private active = 0;
  private readonly history: string[] = [];
  private historyIndex = 0;
  private lines: string[] = [];

  constructor(
    private readonly root: HTMLElement,
    private readonly output: HTMLTextAreaElement,
    private readonly context: CommandContext,
    intro: string[],
  ) {
    const row = document.createElement("div");
    row.className = "console-line";
    const prompt = document.createElement("span");
    prompt.className = "console-prompt";
    prompt.textContent = "›";
    this.input = document.createElement("input");
    this.input.className = "console-input";
    this.input.type = "text";
    this.input.spellcheck = false;
    this.input.autocomplete = "off";
    this.input.autocapitalize = "off";
    this.input.setAttribute("aria-label", "Console command");
    this.input.placeholder = "Type a command, Help lists them…";
    row.append(prompt, this.input);
    this.list = document.createElement("div");
    this.list.className = "console-list";
    this.list.hidden = true;
    this.root.append(row, this.list);

    this.input.addEventListener("input", () => this.refresh());
    this.input.addEventListener("keydown", (e) => this.onKey(e));
    this.input.addEventListener("blur", () => this.hideList());
    this.output.addEventListener("pointerup", () => {
      // Klick in die Ausgabe: Fokus zurück in die Eingabe, außer es wird Text markiert
      if (!window.getSelection()?.toString()) this.input.focus();
    });
    this.print(intro);
  }

  get visible(): boolean {
    return !this.root.hidden;
  }

  setVisible(visible: boolean): void {
    this.root.hidden = !visible;
    if (visible) this.input.focus();
  }

  toggle(): void {
    this.setVisible(!this.visible);
  }

  print(lines: string[]): void {
    this.lines.push(...lines);
    if (this.lines.length > MAX_OUTPUT_LINES) this.lines = this.lines.slice(-MAX_OUTPUT_LINES);
    this.output.value = this.lines.join("\n");
    this.output.scrollTop = this.output.scrollHeight;
  }

  private run(): void {
    const line = this.input.value;
    this.input.value = "";
    this.hideList();
    if (line.trim() && this.history[this.history.length - 1] !== line) this.history.push(line);
    this.historyIndex = this.history.length;
    if (!line.trim()) return;
    const result = execute(line, this.context);
    if (result.clear) {
      this.lines = [];
      this.output.value = "";
      return;
    }
    this.print([`› ${line}`, ...result.lines]);
  }

  private onKey(e: KeyboardEvent): void {
    const open = !this.list.hidden;
    if (e.key === "Enter") {
      e.preventDefault();
      this.run();
    } else if (e.key === "Tab") {
      e.preventDefault();
      if (open) this.apply(this.completion.items[this.active]);
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        this.hideList();
      }
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const d = e.key === "ArrowDown" ? 1 : -1;
      if (open) {
        const n = this.completion.items.length;
        this.active = (this.active + d + n) % n;
        this.renderList();
      } else if (this.history.length > 0) {
        this.historyIndex = Math.min(Math.max(this.historyIndex + d, 0), this.history.length);
        this.input.value = this.history[this.historyIndex] ?? "";
      }
    }
  }

  private refresh(): void {
    this.completion = complete(this.input.value, this.context);
    this.active = 0;
    this.renderList();
  }

  private apply(item: string | undefined): void {
    if (item === undefined) return;
    const { from } = this.completion;
    const first = this.input.value.slice(0, from).trim() === "";
    let next = this.input.value.slice(0, from) + item;
    if (first && (findCommand(item)?.params.length ?? 0) > 0) next += " ";
    this.input.value = next;
    this.refresh();
  }

  private hideList(): void {
    this.list.hidden = true;
  }

  private renderList(): void {
    const { items } = this.completion;
    this.list.replaceChildren();
    if (items.length === 0) {
      this.hideList();
      return;
    }
    items.forEach((item, i) => {
      const el = document.createElement("div");
      el.className = "console-item" + (i === this.active ? " active" : "");
      el.textContent = item;
      // pointerdown + preventDefault: die Eingabe behält den Fokus
      el.addEventListener("pointerdown", (ev) => {
        ev.preventDefault();
        this.apply(item);
      });
      this.list.appendChild(el);
    });
    const r = this.input.getBoundingClientRect();
    this.list.style.left = `${r.left}px`;
    this.list.style.bottom = `${window.innerHeight - r.top + 2}px`;
    this.list.style.minWidth = `${Math.min(r.width, 280)}px`;
    this.list.hidden = false;
  }
}
