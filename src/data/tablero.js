import { projects } from './projects';

/**
 * TABLERO: orden y forma de las fotos en la galeria de proyectos.
 * [proyecto, foto, forma]. foto 0 = portada (lleva el nombre); 1, 2, 3... = esa
 * foto de su `gallery`. Los proyectos que no esten aqui entran solos al final
 * de la primera tanda, con su portada.
 */
const FORMAS = {
  ancha: ['aspect-[3/2]', 0.667],
  foto: ['aspect-[4/3]', 0.75],
  cuadro: ['aspect-square', 1],
  retrato: ['aspect-[4/5]', 1.25],
  alta: ['aspect-[3/4]', 1.333],
  torre: ['aspect-[2/3]', 1.5],
  aguja: ['aspect-[9/16]', 1.778],
};

const PRIMERAS = [
  ['macarena', 0, 'cuadro'],
  ['casa-martinez', 0, 'foto'],
  ['casa-l', 7, 'alta'],
  ['liuto', 0, 'torre'],
  ['area-r', 0, 'retrato'],
  ['casa-l', 0, 'foto'],
  ['kiralooro', 3, 'aguja'],
  ['luz-de-hecate', 0, 'retrato'],
  ['azahar', 0, 'retrato'],
  ['casa-martinez', 7, 'alta'],
  ['kiralooro', 0, 'retrato'],
  ['area-r', 7, 'alta'],
  ['casa-rio', 0, 'retrato'],
  ['spa', 0, 'foto'],
  ['casa-martinez', 6, 'foto'],
  ['casa-j', 0, 'cuadro'],
  ['luz-de-hecate', 3, 'torre'],
  ['preescolar', 0, 'retrato'],
  ['casa-franco', 0, 'torre'],
  ['azahar', 2, 'foto'],
  ['ana-frank', 0, 'cuadro'],
  ['area-r', 5, 'alta'],
  ['bano-e', 0, 'retrato'],
  ['casa-martinez', 10, 'alta'],
  ['casa-l', 5, 'ancha'],
];

const RESTO = [
  ['macarena', 3, 'foto'],
  ['casa-l', 8, 'alta'],
  ['azahar', 5, 'cuadro'],
  ['casa-martinez', 12, 'foto'],
  ['area-r', 2, 'retrato'],
  ['luz-de-hecate', 5, 'foto'],
  ['casa-j', 3, 'retrato'],
  ['ana-frank', 3, 'alta'],
  ['casa-l', 6, 'cuadro'],
  ['casa-rio', 2, 'ancha'],
  ['preescolar', 5, 'cuadro'],
  ['area-r', 3, 'foto'],
  ['spa', 3, 'ancha'],
  ['bano-e', 2, 'retrato'],
  ['kiralooro', 2, 'ancha'],
  ['casa-franco', 2, 'retrato'],
  ['casa-martinez', 8, 'ancha'],
  ['liuto', 3, 'retrato'],
  ['macarena', 4, 'foto'],
  ['casa-l', 9, 'foto'],
];

const nuevos = projects
  .filter((p) => !PRIMERAS.some(([id, n]) => id === p.id && n === 0))
  .map((p) => [p.id, 0, 'retrato']);

export const TABLERO = [...PRIMERAS, ...nuevos, ...RESTO]
  .filter(([id, n]) => projects.some((p) => p.id === id && (n === 0 || p.gallery[n - 1])))
  .map(([id, n, forma]) => ({ clave: `${id}-${n}`, id, foto: n, aspect: FORMAS[forma][0], alto: FORMAS[forma][1] }));

/** Cuantas se ven antes de tocar "Ver mas". */
export const TANDA = PRIMERAS.length + nuevos.length;
