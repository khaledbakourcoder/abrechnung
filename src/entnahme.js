// Bestimmt, welche Scheine entnommen werden sollen, um `amount` möglichst genau
// zu erreichen (nie mehr als `amount`). Gibt es mehrere Möglichkeiten, werden
// große Scheine bevorzugt.
//
// amount: Betrag in ganzen oder gebrochenen Euro
// bills:  [{ key, val, available }], absteigend nach val, val ist Vielfaches von 5
// Rückgabe: { [key]: Anzahl }
const UNIT = 5;

export function chooseBills(amount, bills) {
  const max = Math.floor(amount / UNIT);

  // reachable[i][u]: Lässt sich u * 5 € mit den Scheinen ab Index i genau legen?
  const reachable = new Array(bills.length + 1);
  reachable[bills.length] = new Uint8Array(max + 1);
  reachable[bills.length][0] = 1;

  for (let i = bills.length - 1; i >= 0; i--) {
    const step = bills[i].val / UNIT;
    const next = reachable[i + 1];
    const current = new Uint8Array(max + 1);
    const used = new Uint32Array(max + 1); // kleinste nötige Anzahl dieses Scheins
    for (let u = 0; u <= max; u++) {
      if (next[u]) {
        current[u] = 1;
      } else if (u >= step && current[u - step] && used[u - step] < bills[i].available) {
        current[u] = 1;
        used[u] = used[u - step] + 1;
      }
    }
    reachable[i] = current;
  }

  let rest = max;
  while (!reachable[0][rest]) rest--;

  const chosen = {};
  bills.forEach((bill, i) => {
    const step = bill.val / UNIT;
    let count = Math.min(bill.available, Math.floor(rest / step));
    while (!reachable[i + 1][rest - count * step]) count--;
    chosen[bill.key] = count;
    rest -= count * step;
  });
  return chosen;
}

// Plant die ganze Entnahme (Scheine, dann Kleingeld). Ein 50-€-Schein bleibt in
// der Kasse, solange dadurch nicht mehr Geld übrig bleibt, das nicht passend
// entnommen werden kann.
export function planWithdrawal(amount, bills, kleingeld) {
  const plan = (usableBills) => {
    const chosen = chooseBills(amount, usableBills);
    const billTotal = usableBills.reduce((sum, { key, val }) => sum + chosen[key] * val, 0);
    const coins = toCents(Math.min(amount - billTotal, kleingeld));
    return { chosen, coins, remaining: toCents(amount - billTotal - coins) };
  };

  const normal = plan(bills);
  const keepingFifty = plan(bills.map((bill) => (
      bill.val === 50 ? { ...bill, available: Math.max(0, bill.available - 1) } : bill
  )));
  return keepingFifty.remaining <= normal.remaining ? keepingFifty : normal;
}

// auf ganze Cent runden, damit keine Rundungsfehler übrig bleiben
export function toCents(amount) {
  return Math.round(amount * 100) / 100;
}
