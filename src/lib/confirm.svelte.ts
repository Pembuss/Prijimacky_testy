// Dvojité potvrdenie kritických úkonov.
export interface Ask {
  title: string;
  text: string; // čo sa stane
  again: string; // druhá, dôraznejšia otázka
  yes: string; // popis tlačidla v druhom kroku
  danger?: boolean;
}

export const dialog = $state({ ask: null as Ask | null, step: 1 as 1 | 2 });
let done: ((ok: boolean) => void) | null = null;

export function confirmTwice(ask: Ask): Promise<boolean> {
  done?.(false);
  dialog.ask = ask;
  dialog.step = 1;
  return new Promise((resolve) => (done = resolve));
}

export function answer(ok: boolean) {
  if (ok && dialog.step === 1) { dialog.step = 2; return; }
  dialog.ask = null;
  done?.(ok);
  done = null;
}
