/**
 * EN PROCESO: disenos propios que todavia no tienen renders; se muestran con sus
 * bocetos y maquetas digitales. Cuando haya imagenes finales, cambiar las fotos
 * (public/proyectos/<id>-01.jpg...) y los textos.
 *
 * Cada idioma: [lugar, texto de la portada, frase, parrafo 1, parrafo 2].
 */
const LISTA = [
  {
    id: 'casa-a', name: 'Casa A', year: '2026', fotos: 6,
    es: ['San Jerónimo, Colombia', 'Maqueta blanca de una casa en volúmenes separados sobre un terreno inclinado', 'Una casa pensada como visor del paisaje.', 'El proyecto está en su primera etapa. Los bocetos buscan cómo enmarcar, abrir e integrar dos paisajes: el lejano, de montañas, y el cercano, de jardines.', 'Sobre la topografía del lote se comparan varias formas de repartir la casa: en volúmenes sueltos o alrededor de un patio circular.'],
    en: ['San Jerónimo, Colombia', 'White model of a house in separate volumes on a sloping site', 'A house conceived as a viewfinder for the landscape.', 'The project is in its first stage. The sketches look for ways to frame, open and blend two landscapes: the distant one, of mountains, and the near one, of gardens.', 'On the topography of the plot, several ways of laying out the house are compared: in loose volumes or around a circular courtyard.'],
    fr: ['San Jerónimo, Colombie', 'Maquette blanche d’une maison en volumes séparés sur un terrain en pente', 'Une maison pensée comme un viseur du paysage.', 'Le projet en est à sa première étape. Les croquis cherchent à cadrer, ouvrir et intégrer deux paysages : le lointain, de montagnes, et le proche, de jardins.', 'Sur la topographie du terrain, plusieurs répartitions de la maison sont comparées : en volumes libres ou autour d’un patio circulaire.'],
    de: ['San Jerónimo, Kolumbien', 'Weißes Modell eines Hauses in getrennten Baukörpern am Hang', 'Ein Haus als Sucher für die Landschaft.', 'Das Projekt steht am Anfang. Die Skizzen suchen, wie sich zwei Landschaften rahmen, öffnen und verbinden lassen: die ferne der Berge und die nahe der Gärten.', 'Auf der Topografie des Grundstücks werden mehrere Anordnungen verglichen: in lockeren Baukörpern oder um einen runden Hof.'],
    pt: ['San Jerónimo, Colômbia', 'Maquete branca de uma casa em volumes separados sobre um terreno inclinado', 'Uma casa pensada como visor da paisagem.', 'O projeto está em sua primeira etapa. Os croquis buscam como emoldurar, abrir e integrar duas paisagens: a distante, de montanhas, e a próxima, de jardins.', 'Sobre a topografia do terreno comparam-se várias formas de distribuir a casa: em volumes soltos ou ao redor de um pátio circular.'],
    it: ['San Jerónimo, Colombia', 'Modello bianco di una casa in volumi separati su un terreno in pendenza', 'Una casa pensata come mirino sul paesaggio.', 'Il progetto è nella sua prima fase. Gli schizzi cercano come incorniciare, aprire e integrare due paesaggi: quello lontano, di montagne, e quello vicino, di giardini.', 'Sulla topografia del lotto si confrontano vari modi di distribuire la casa: in volumi sciolti o attorno a un patio circolare.'],
    zh: ['哥伦比亚，圣赫罗尼莫', '坡地上由分散体量组成的住宅白色模型', '作为风景取景器的住宅。', '项目处于第一阶段。草图探索如何框取、打开并融合两种风景：远处的群山与近处的花园。', '在场地地形上比较了多种布局：分散的体量，或环绕圆形庭院。'],
    ja: ['コロンビア、サン・ヘロニモ', '傾斜地に分かれたボリュームで建つ家の白い模型', '風景のファインダーとしての家。', '計画は最初の段階です。遠くの山並みと近くの庭、二つの風景をどう切り取り、開き、つなぐかをスケッチで探っています。', '敷地の地形の上で、ばらしたボリュームや円形の中庭を囲む形など、複数の配置を比べています。'],
  },
  {
    id: 'modulo-quindio', name: 'Módulo Quindío', year: '2026', fotos: 3,
    es: ['Quindío, Colombia', 'Módulo elevado con cubierta en V, corredor y escalones de madera', 'Un módulo pequeño, levantado del suelo.', 'La cubierta en V se apoya en una estructura liviana y deja entrar luz por un lucernario. El módulo se levanta del terreno para tocarlo lo menos posible.', 'Adentro, el baño y la cocina se agrupan en un extremo y dejan libre el resto del espacio, que se abre a un corredor.'],
    en: ['Quindío, Colombia', 'Raised module with a V-shaped roof, porch and timber steps', 'A small module, lifted off the ground.', 'The V-shaped roof rests on a light structure and lets light in through a skylight. The module is raised to touch the land as little as possible.', 'Inside, bathroom and kitchen are grouped at one end and leave the rest of the space free, opening onto a porch.'],
    fr: ['Quindío, Colombie', 'Module surélevé avec toit en V, galerie et marches en bois', 'Un petit module, décollé du sol.', 'Le toit en V repose sur une structure légère et laisse entrer la lumière par une verrière. Le module est surélevé pour toucher le terrain le moins possible.', 'À l’intérieur, la salle de bains et la cuisine se regroupent à une extrémité et libèrent le reste de l’espace, ouvert sur une galerie.'],
    de: ['Quindío, Kolumbien', 'Aufgeständertes Modul mit V-Dach, Veranda und Holzstufen', 'Ein kleines Modul, vom Boden gehoben.', 'Das V-Dach ruht auf einer leichten Konstruktion und lässt Licht durch ein Oberlicht ein. Das Modul ist angehoben, um das Gelände so wenig wie möglich zu berühren.', 'Innen liegen Bad und Küche an einem Ende und lassen den übrigen Raum frei, der sich zu einer Veranda öffnet.'],
    pt: ['Quindío, Colômbia', 'Módulo elevado com cobertura em V, varanda e degraus de madeira', 'Um módulo pequeno, erguido do chão.', 'A cobertura em V se apoia em uma estrutura leve e deixa entrar luz por uma claraboia. O módulo se ergue do terreno para tocá-lo o mínimo possível.', 'Dentro, o banheiro e a cozinha se agrupam em uma ponta e deixam livre o resto do espaço, que se abre para uma varanda.'],
    it: ['Quindío, Colombia', 'Modulo sopraelevato con tetto a V, portico e gradini in legno', 'Un piccolo modulo, sollevato da terra.', 'Il tetto a V poggia su una struttura leggera e lascia entrare la luce da un lucernario. Il modulo è sollevato per toccare il terreno il meno possibile.', 'All’interno, bagno e cucina si raggruppano a un’estremità e lasciano libero il resto dello spazio, aperto su un portico.'],
    zh: ['哥伦比亚，金迪奥', '带V形屋顶、门廊与木台阶的架空模块', '离地而起的小型模块。', 'V形屋顶落在轻型结构上，光线从天窗进入。模块架空，尽量少触碰土地。', '室内将卫生间与厨房集中在一端，其余空间保持开放，并通向门廊。'],
    ja: ['コロンビア、キンディオ', 'V字屋根と縁側、木の階段を備えた高床のモジュール', '地面から持ち上げた小さなモジュール。', 'V字の屋根が軽い構造に載り、天窓から光を取り込みます。敷地にできるだけ触れないよう、床を持ち上げています。', '内部は浴室とキッチンを一端にまとめ、残りを広く空けて縁側へと開きます。'],
  },
];

const texto = (p, l) => ({ location: p[l][0], alt: p[l][1], excerpt: p[l][2], description: p[l].slice(3) });

export const enProceso = LISTA.map((p) => {
  const en = texto(p, 'en');
  const fotos = Array.from({ length: p.fotos }, (_, i) => `/proyectos/${p.id}-${String(i + 1).padStart(2, '0')}.jpg`);
  return {
    id: p.id,
    name: p.name,
    year: p.year,
    category: 'Residencial',
    category_en: 'Residential',
    status: 'En proyecto',
    status_en: 'In progress',
    span: 'half',
    cover: fotos[0],
    ...texto(p, 'es'),
    location_en: en.location,
    alt_en: en.alt,
    excerpt_en: en.excerpt,
    description_en: en.description,
    textos: Object.fromEntries(['fr', 'de', 'pt', 'it', 'zh', 'ja'].map((l) => [l, texto(p, l)])),
    gallery: fotos,
  };
});
