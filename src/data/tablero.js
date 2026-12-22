import { projects } from './projects';

/**
 * TABLERO: orden y forma de las portadas en la galeria de proyectos, una por
 * proyecto. Las demas fotos van solo en la pagina de cada proyecto. Los
 * proyectos que no esten aqui entran solos al final.
 */
const FORMAS = {
  foto: ['aspect-[4/3]', 0.75],
  cuadro: ['aspect-square', 1],
  retrato: ['aspect-[4/5]', 1.25],
  torre: ['aspect-[2/3]', 1.5],
};

const ORDEN = [
  ['macarena', 'cuadro'],
  ['casa-martinez', 'foto'],
  ['liuto', 'torre'],
  ['area-r', 'retrato'],
  ['casa-l', 'foto'],
  ['luz-de-hecate', 'retrato'],
  ['azahar', 'retrato'],
  ['kiralooro', 'retrato'],
  ['casa-rio', 'retrato'],
  ['spa', 'foto'],
  ['casa-j', 'cuadro'],
  ['preescolar', 'retrato'],
  ['casa-franco', 'torre'],
  ['ana-frank', 'cuadro'],
  ['casa-a', 'foto'],
  ['modulo-quindio', 'foto'],
  ['elk-track', 'retrato'],
  ['palm-manor', 'cuadro'],
  ['bar-jp', 'foto'],
  ['casa-n', 'cuadro'],
  ['casa-ng', 'cuadro'],
  ['edificio-a3', 'retrato'],
  ['sistina', 'cuadro'],
  ['casa-sp', 'retrato'],
  ['tower', 'foto'],
  ['santona', 'foto'],
  ['lavamanos', 'cuadro'],
  ['casa-g', 'cuadro'],
  ['casa-s', 'retrato'],
  ['paradiso', 'cuadro'],
  ['malaga', 'foto'],
];

const nuevos = projects.filter((p) => !ORDEN.some(([id]) => id === p.id)).map((p) => [p.id, 'retrato']);

export const TABLERO = [...ORDEN, ...nuevos].map(([id, forma]) => ({
  id,
  aspect: FORMAS[forma][0],
  alto: FORMAS[forma][1],
}));
