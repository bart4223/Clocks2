// Ein gemeinsamer Takt für alle Uhren (ersetzt NGTickGenerator und die Timer-Threads der Vorlage).
export function startTicker(callback: (now: number) => void, now: () => number = () => Date.now()): () => void {
  let handle = 0;
  const frame = (): void => {
    callback(now());
    handle = requestAnimationFrame(frame);
  };
  handle = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(handle);
}
