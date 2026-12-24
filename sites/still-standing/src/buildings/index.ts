import type { Building } from '../fold.ts';
import { crystal } from './crystal.ts';
import { hall } from './hall.ts';
import { nakagin } from './nakagin.ts';
import { penn } from './penn.ts';
import { singer } from './singer.ts';
/** One maker per card. The last card is blank. */
export const ALL: ((() => Building) | null)[] = [() => crystal(), () => penn(), () => singer(), () => hall(), () => nakagin(), null];
