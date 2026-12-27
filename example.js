"use strict";

// Every number is a teaching fixture. Both arms share decision keys and labels.
const studies = {
  1: {
    question: "Does order composition add information?",
    setup: "A bid can contain 45 + 35 + 20 shares or 80 + 10 + 10. Both totals and counts match. The order-aware model also sees concentration and observed age. Compare otherwise identical logistic pipelines with shared regularization.",
    arms: ["Aggregate plus count", "Order-aware"],
    lesson: "Change the order-aware probability to match the count forecast. What uncertainty remains about which order will leave?",
    limit: "A negative gain describes these pipelines. It cannot measure an information-theoretic ceiling or reveal the number of traders.",
    pairs: [[[40, 20, 60, 30], [70, 25, 70, 40]]],
  },
  2: {
    question: "Can we beat a constant forecast?",
    setup: "Start with the training event rate. Apply a separate intercept adjustment to the constant and the count model using earlier calibration dates. The constant stays the same across all decisions. Use its slider to change that entire arm.",
    arms: ["Adjusted prevalence", "Aggregate plus count"],
    lesson: "Look for false alarms. A high loss probability can still precede a replenished level. A reliability plot needs many observations in each probability bin.",
    limit: "An intercept adjustment can move the constant to the calibration event rate. Report raw training prevalence separately. The example gives no evidence about calibration in a market.",
    pairs: [[[30, 30, 30, 30], [60, 15, 50, 25]]],
  },
  3: {
    question: "How much can a stale feed cost?",
    setup: "A message sent 60 ms before the decision is visible to the clean book. With 100 ms of latency it arrives 40 ms too late. Shift both feature cutoffs while keeping the original price and label. Reuse the frozen clean count model.",
    arms: ["Delayed 100 ms", "Clean count"],
    lesson: "Mark the delayed prefix unavailable. Watch both arms lose the same observation. A publication batch is a separate experiment with its own phase.",
    limit: "Coverage can change the measured cost. An unavailable row has a reason and never borrows the clean prediction. Other delays and batching are descriptive.",
    pairs: [[[35, 35, 50, 40], [60, 15, 50, 25]]],
  },
  4: {
    question: "Does masked pretraining help at 5% labels?",
    setup: "The scratch encoder gets 256 supervised updates. Its twin reconstructs three adjacent masked tokens in a 12-token past window for 128 updates, then trains on labels for 128. Both see the same 5% subset per seed. These are raw probabilities.",
    arms: ["Scratch", "Masked"],
    lesson: "Choose a seed and change one forecast. The score averages three paired loss differences per day. Averaging forecasts first would measure an ensemble.",
    limit: "Seeds 17, 41 and 83 share the same dates. They supply one paired date score together. The 25% and 100% examples and an equal-supervised-step comparison would be descriptive.",
    pairs: [
      [[30, 20, 50, 40], [60, 40, 50, 20]],
      [[70, 30, 55, 40], [45, 25, 80, 30]],
      [[50, 25, 50, 50], [55, 30, 45, 35]],
    ],
  },
  5: {
    question: "Will a larger source pool transfer?",
    setup: "Fit PEKAO alone and a pooled PEKAO, KGHM, PKNORLEN and PZU pipeline on shared source dates. Score both on the same untouched PKOBP keys. Each stock gets one quarter of pooled mass, divided equally over dates, then rows.",
    arms: ["PEKAO only", "Four sources"],
    lesson: "If the reference has 80 training rows, each pooled stock gets 20 units of solver weight. Across two dates each gets 10 per date. A date with five rows gives each row weight 2.",
    limit: "Fit medians, scales, regularization and calibration only on permitted source blocks. A matched-size sensitivity controls training count. It cannot isolate a causal effect of diversity. One target limits generalization.",
    pairs: [[[60, 30, 55, 35], [50, 20, 70, 25]]],
  },
};

function calculate(id, pairs, quantity, reset, delayedMissing) {
  const labels = [reset ? null : Number(2 * quantity <= 100), 0, 1, 0];
  const mask = labels.map((label, index) => label !== null && !(id === 3 && index === 0 && delayedMissing));
  const daily = [[0, 1, 2], [3]].map(indices => {
    const known = indices.filter(i => mask[i]);
    const losses = [0, 1].map(arm => {
      const totals = pairs.map(pair => known.reduce((sum, i) => sum + (pair[arm][i] / 100 - labels[i]) ** 2, 0));
      return totals.reduce((a, b) => a + b, 0) / (known.length * pairs.length);
    });
    return {count: known.length, losses, delta: losses[0] - losses[1]};
  });
  const gain = (daily[0].delta + daily[1].delta) / 2;
  const explanation = Math.abs(gain) < 1e-12 ? "The paired scores tie."
    : id === 3 ? (gain > 0 ? "Delay increases loss." : "Delay reduces loss in this example.")
    : (gain > 0 ? "The right forecast has lower loss." : "The left forecast has lower loss.");
  return {labels, mask, daily, gain, explanation};
}

function connectGuide() {
  const el = name => document.getElementById(name);
  let id;
  let pairs;
  const format = value => value.toFixed(5);
  const pairIndex = () => id === 4 ? el("seed").selectedIndex : 0;
  const seedNames = ["17", "41", "83"];

  function update() {
    const study = studies[id];
    const quantity = Number(el("quantity").value);
    const reset = el("reset").checked;
    const missing = id === 3 && el("missing").checked;
    const active = pairs[pairIndex()];
    const result = calculate(id, pairs, quantity, reset, missing);
    el("quantityValue").textContent = reset ? "Unknown" : quantity;
    el("quantity").disabled = reset;
    el("label").textContent = reset ? "A1 is unknown across a reset. Exclude it from both arms."
      : "A1 · " + (result.labels[0] ? "Depth loss (1)" : "No half-depth loss (0)") + " at the original price.";
    for (const [i, control] of ["left", "right"].entries()) {
      el(control).value = active[i][0];
      el(control).disabled = (i === 0 && missing) || (reset && !(i === 0 && id === 2));
      el(control + "Name").textContent = study.arms[i];
      el(control + "Value").textContent = i === 0 && missing ? "Unavailable" : active[i][0] + "%";
      el(control).setAttribute("aria-valuetext", active[i][0] + " percent");
    }
    el("gain").textContent = (result.gain > 1e-12 ? "+" : "") + format(Math.abs(result.gain) < 1e-12 ? 0 : result.gain);
    el("interpret").textContent = result.explanation;
    el("compact").textContent = "Fictional difference " + el("gain").textContent + " · " + result.explanation;
    el("daily").innerHTML = result.daily.map((date, j) =>
      `<tr><th scope="row">Day ${j ? "B" : "A"}</th><td>${date.count} / ${j ? 1 : 3}</td><td>${format(date.losses[0])}</td><td>${format(date.losses[1])}</td></tr>`
    ).join("");
    el("effects").textContent = study.arms[0] + " minus " + study.arms[1] + " · " +
      result.mask.filter(Boolean).length + " of 4 paired keys. " + (id === 4 ? "All three seeds contribute." : "");
    el("audit").textContent = reset ? "A1 has an unknown label after the reset."
      : missing ? "A1 has a known label and no delayed forecast. Both losses exclude A1."
      : `A1 worked example${id === 4 ? " · seed " + el("seed").value : ""}. Left (${active[0][0] / 100} − ${result.labels[0]})² = ${format((active[0][0]/100-result.labels[0])**2)}. Right (${active[1][0] / 100} − ${result.labels[0]})² = ${format((active[1][0]/100-result.labels[0])**2)}.`;
    el("seedNote").textContent = id === 4 ? "The seed selector edits one pair. The headline always includes all three pairs." : "";
    el("rows").innerHTML = pairs.map((pair, j) => `<table>
      <caption>${id === 4 ? "Seed " + seedNames[j] : "Generated keys"} · probabilities</caption>
      <thead><tr><th scope="col">Key</th><th scope="col">Label</th><th scope="col">Left</th><th scope="col">Right</th></tr></thead>
      <tbody>${result.labels.map((label, i) => `<tr><th scope="row">${["A1","A2","A3","B1"][i]}</th>
        <td>${label ?? "Unknown"}</td><td>${i === 0 && missing ? "Missing" : pair[0][i] + "%"}</td>
        <td>${pair[1][i]}%</td></tr>`).join("")}</tbody></table>`).join("");
  }

  function choose() {
    id = Number(document.querySelector('input[name="study"]:checked').value);
    const study = studies[id];
    pairs = study.pairs.map(pair => pair.map(arm => arm.slice()));
    el("seed").selectedIndex = 0;
    el("quantity").value = 40;
    el("reset").checked = el("missing").checked = false;
    el("question").textContent = study.question;
    el("setup").textContent = study.setup;
    el("contrast").textContent = study.arms.join(" minus ") + " Brier. " + study.lesson;
    el("limit").textContent = study.limit;
    el("seedControl").hidden = id !== 4;
    el("delayControl").hidden = id !== 3;
    update();
  }
  for (const [i, control] of ["left", "right"].entries()) {
    el(control).addEventListener("input", () => {
      const arm = pairs[pairIndex()][i];
      if (id === 2 && i === 0) arm.fill(Number(el(control).value));
      else arm[0] = Number(el(control).value);
      update();
    });
  }
  for (const name of ["quantity", "reset", "missing", "seed"]) el(name).addEventListener("input", update);
  document.querySelectorAll('input[name="study"]').forEach(input => input.addEventListener("change", choose));
  el("restore").addEventListener("click", choose);
  choose();
}

if (typeof module !== "undefined") module.exports = {calculate, studies};
if (typeof document !== "undefined") connectGuide();
