/* Odd One Out — logical observation. Four pictures; tap the one that does not belong. */
(function () {
  // Question bank. The LAST item in each list is the odd one (positions are shuffled when shown).
  // Each game uses 3 easy + 3 medium + 2 hard; with 18 / 18 / 14 questions, no question repeats
  // within 5 games in a row on the same device.
  const BANK = {
    easy: [
      ["🍎", "🍌", "🍇", "🚗", "The car is not a fruit."],
      ["🐶", "🐱", "🐰", "🌳", "The tree is not an animal."],
      ["🚗", "🚌", "🚲", "🍕", "Pizza is not something you ride."],
      ["⚽", "🏀", "🎾", "🐟", "The fish is not a ball."],
      ["🌹", "🌻", "🌷", "🚀", "The rocket is not a flower."],
      ["✏️", "📏", "📚", "🐘", "The elephant does not belong in a school bag."],
      ["🍰", "🍩", "🍪", "🔨", "You can't eat a hammer!"],
      ["🐟", "🐠", "🐡", "✈️", "The plane does not live in water."],
      ["🎸", "🥁", "🎺", "🥕", "The carrot is not a musical instrument."],
      ["🍕", "🍔", "🌭", "🧦", "A sock is not food."],
      ["👕", "👖", "🧥", "🍉", "The watermelon is not clothing."],
      ["🐄", "🐖", "🐑", "🎈", "The balloon is not a farm animal."],
      ["🥕", "🥦", "🌽", "🎮", "The game controller is not a vegetable."],
      ["🚀", "✈️", "🚁", "🐌", "The snail can't fly."],
      ["🦁", "🐯", "🐻", "☂️", "The umbrella is not an animal."],
      ["🍦", "🍭", "🍫", "🔧", "A spanner is not a sweet."],
      ["🏠", "🏫", "🏥", "🐝", "The bee is not a building."],
      ["⌚", "⏰", "🕰️", "🍔", "The burger can't tell the time."]
    ],
    medium: [
      ["🐄", "🐖", "🐑", "🦁", "The lion is a wild animal. The others live on a farm."],
      ["🍎", "🍓", "🍒", "🍌", "The banana is yellow. The others are red fruits."],
      ["🚗", "🚕", "🚙", "⛵", "The boat goes on water. The others go on roads."],
      ["🐟", "🐙", "🦀", "🐫", "The camel lives in the desert. The others live in the sea."],
      ["🍏", "🥝", "🥦", "🍊", "The orange is not green."],
      ["🥛", "🧃", "☕", "🍞", "Bread is food. The others are drinks."],
      ["🐝", "🦋", "🐞", "🐦", "The bird is not an insect."],
      ["🥕", "🥦", "🥬", "🍓", "The strawberry is a fruit. The others are vegetables."],
      ["🎸", "🎻", "🪕", "🥁", "The drum has no strings."],
      ["🚲", "🛴", "🛵", "🚗", "The car has four wheels. The others have two."],
      ["🌞", "🔥", "🌶️", "🧊", "Ice is cold. The others are hot."],
      ["🐘", "🦒", "🦓", "🐧", "The penguin lives where it is cold. The others live in Africa."],
      ["🍋", "🌻", "🧀", "🍆", "The aubergine is purple. The others are yellow."],
      ["🐢", "🐌", "🦥", "🐆", "The cheetah is fast. The others are slow."],
      ["❄️", "⛄", "🧣", "🏖️", "The beach is for hot days. The others are for winter."],
      ["🐔", "🦆", "🦃", "🐈", "The cat is not a bird."],
      ["📱", "💻", "🖥️", "📖", "The book does not need electricity."],
      ["🦷", "👂", "👃", "🧤", "The glove is not a part of the body."]
    ],
    hard: [
      ["2", "4", "6", "9", "9 is odd. The others are even numbers."],
      ["3", "6", "9", "14", "14 is not in the 3 times table."],
      ["4", "9", "16", "20", "20 is not a square number (2×2, 3×3, 4×4)."],
      ["10", "20", "40", "35", "35 is not in the 10 times table."],
      ["5", "10", "15", "22", "22 is not in the 5 times table."],
      ["11", "22", "33", "45", "45 is not a double-digit repeat (11, 22, 33)."],
      ["7", "11", "13", "15", "15 is not a prime number (15 = 3 × 5)."],
      ["🐦", "🦅", "🦉", "🦇", "The bat is a mammal. The others are birds."],
      ["🐟", "🐠", "🦈", "🐋", "The whale is a mammal. The others are fish."],
      ["🐜", "🐝", "🐞", "🕷️", "The spider has 8 legs. Insects have 6."],
      ["🐊", "🐢", "🐍", "🐸", "The frog is an amphibian. The others are reptiles."],
      ["✏️", "🖍️", "🖊️", "📏", "The ruler can't write."],
      ["🚗", "🚌", "🚚", "🚂", "The train runs on rails. The others drive on roads."],
      ["🌞", "⭐", "🌙", "💡", "The light bulb is made by people. The others are in the sky."]
    ]
  };

  const isText = (s) => /^[0-9]+$/.test(s);

  TenX.game({
    id: "oddOneOut",
    title: "Odd One Out",
    rounds: "8 rounds: 3 easy, 3 medium, 2 hard.",
    howTo: [
      "Four pictures appear.",
      "Three of them belong together. One does <b>not</b> belong.",
      "Tap the odd one out!",
      "Hard rounds use numbers. Think about times tables and even and odd numbers."
    ],
    async play(ctx) {
      const cfg = ctx.cfg;
      const rounds = ctx.practice ? [cfg.practice] : cfg.rounds;
      const results = [], raw = [];

      // Choose questions, skipping ones used in recent games on this device.
      const used = TenX.recentlyUsed("oddOneOut", cfg.noRepeatPlays);
      const picked = { easy: [], medium: [], hard: [] };
      const need = {};
      rounds.forEach((r) => (need[r.level] = (need[r.level] || 0) + 1));
      for (const lvl of Object.keys(need)) {
        const all = BANK[lvl].map((q, i) => ({ id: `${lvl}-${i}`, q }));
        const fresh = ctx.shuffle(all.filter((x) => !used.has(x.id)));
        const old = ctx.shuffle(all.filter((x) => used.has(x.id)));
        picked[lvl] = fresh.concat(old).slice(0, need[lvl]);
      }
      if (!ctx.practice) TenX.rememberUsed("oddOneOut", Object.values(picked).flat().map((x) => x.id), cfg.noRepeatPlays);

      for (let ri = 0; ri < rounds.length; ri++) {
        const R = rounds[ri];
        const { id, q } = picked[R.level].shift();
        const items = q.slice(0, 4), why = q[4], odd = items[3];
        const order = ctx.shuffle(items);
        ctx.setRound(ri + 1, rounds.length, ctx.practice ? "Practice" : null);
        ctx.clearTimer();

        ctx.stage.innerHTML = `<div class="oo-wrap">
            <div class="oo-level ${R.level}">${R.level}</div>
            <div class="oo-grid" id="ooGrid">${order.map((it, i) =>
              `<button class="oo-tile pop ${isText(it) ? "num" : "emo"}" data-i="${i}" aria-label="${it}"><span>${it}</span></button>`).join("")}</div>
            <div class="oo-why" id="ooWhy"></div></div>`;
        const grid = ctx.stage.querySelector("#ooGrid");
        ctx.setMsg("Which one does not belong?");
        const t = ctx.timer(R.answer);
        const choice = await new Promise((res) => {
          const onTap = (e) => {
            const b = e.target.closest(".oo-tile");
            if (!b) return;
            grid.removeEventListener("click", onTap); res(+b.dataset.i);
          };
          grid.addEventListener("click", onTap);
          t.done.then(() => { grid.removeEventListener("click", onTap); res(null); });
        });
        t.stop();
        if (!ctx.alive()) throw new ctx.Aborted();

        const correct = choice !== null && order[choice] === odd;
        [...grid.children].forEach((b, i) => {
          b.disabled = true;
          if (order[i] === odd) b.classList.add("good");
          else if (i === choice) b.classList.add("bad");
          else b.classList.add("dim");
        });
        ctx.stage.querySelector("#ooWhy").innerHTML = `${correct ? "✅" : choice === null ? "⏰" : "❌"} ${why}`;
        if (correct) ctx.sound.ok(); else ctx.sound.bad();
        ctx.setMsg(correct ? "Correct! 🌟" : choice === null ? "Time's up!" : "Not quite!");

        const pct = correct ? 100 : 0;
        results.push({ label: `Round ${ri + 1}`, detail: `${R.level} · ${correct ? "correct" : choice === null ? "time up" : "wrong"}`, pct });
        raw.push({ id, level: R.level, items: order, odd, chosen: choice === null ? null : order[choice], correct, timeUsed: Math.round(t.elapsed() * 10) / 10 });
        await ctx.sleep(2600);
      }

      const right = results.filter((r) => r.pct === 100).length;
      return { scorePct: (right / results.length) * 100, rounds: results, raw };
    }
  });
})();
