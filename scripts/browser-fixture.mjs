import { Simulation } from '../src/core/Simulation.ts';
import { SAVE_KEY, snapshot } from '../src/core/SaveManager.ts';

export async function seedGame(page, seed = 68142) {
  await page.addInitScript(
    ({ key, data }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, data);
    },
    { key: SAVE_KEY, data: JSON.stringify(snapshot(new Simulation(seed))) },
  );
}
