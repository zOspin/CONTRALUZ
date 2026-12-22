/**
 * PROYECTOS EN OTROS IDIOMAS
 * ==========================
 * Frances, aleman, portugues, italiano, chino y japones. Los datos (nombre,
 * area, imagenes) viven en projects.js; aqui solo los textos. Lo que falte sale
 * del ingles (`*_en`). Escritas sin revision nativa.
 */

// Categoria y estado: en projects.js estan en espanol.
export const CATEGORIAS = {
  fr: { Cultural: 'Culturel', Residencial: 'Résidentiel', Educativo: 'Éducation', Interiorismo: 'Intérieur', Visualización: 'Visualisation' },
  de: { Cultural: 'Kultur', Residencial: 'Wohnen', Educativo: 'Bildung', Interiorismo: 'Innenarchitektur', Visualización: 'Visualisierung' },
  pt: { Cultural: 'Cultural', Residencial: 'Residencial', Educativo: 'Educacional', Interiorismo: 'Interiores', Visualización: 'Visualização' },
  it: { Cultural: 'Culturale', Residencial: 'Residenziale', Educativo: 'Istruzione', Interiorismo: 'Interni', Visualización: 'Visualizzazione' },
  zh: { Cultural: '文化', Residencial: '住宅', Educativo: '教育', Interiorismo: '室内设计', Visualización: '可视化' },
  ja: { Cultural: '文化施設', Residencial: '住宅', Educativo: '教育施設', Interiorismo: 'インテリア', Visualización: 'ビジュアライゼーション' },
};
export const ESTADOS = {
  fr: { 'En proyecto': 'En cours', Construido: 'Construit', Concurso: 'Concours' },
  de: { 'En proyecto': 'In Planung', Construido: 'Gebaut', Concurso: 'Wettbewerb' },
  pt: { 'En proyecto': 'Em projeto', Construido: 'Construído', Concurso: 'Concurso' },
  it: { 'En proyecto': 'In progetto', Construido: 'Costruito', Concurso: 'Concorso' },
  zh: { 'En proyecto': '设计中', Construido: '已建成', Concurso: '竞赛' },
  ja: { 'En proyecto': '進行中', Construido: '竣工', Concurso: 'コンペ' },
};

export const TEXTOS = {
  fr: {
    liuto: {
      location: 'Hong Kong, Chine',
      alt: 'Passerelle surélevée à travers la végétation vers un centre d’accueil éclairé sur la montagne',
      excerpt: 'Un centre d’accueil à flanc de montagne, suspendu entre la brume et la forêt.',
      description: [
        "Liuto s'implante sur la pente de l'Edwardian Garden, au sein du Kowloon-Canton Railway Museum de Hong Kong. Le programme — un centre d'accueil et un parc sportif — s'organise le long d'une passerelle surélevée qui traverse la végétation sans toucher le sol : le sentier existant est conservé et devient l'axe du projet.",
        "La toiture ondulée règle deux choses à la fois : elle protège de la mousson et laisse entrer la lumière exactement là où il faut. Elle offre aussi un geste formel à une topographie qui avait déjà son propre ordre. Un toit qui accompagne au lieu de s'imposer.",
        "Le projet traite l'infrastructure comme une expérience. Le visiteur n'entre pas dans un bâtiment : il entre dans un paysage qui se trouve contenir un bâtiment.",
      ],
    },
    'luz-de-hecate': {
      location: 'Forêt atlantique',
      alt: 'Maison en bois et pierre dans la forêt, toit à deux pans et lumière chaude au crépuscule',
      excerpt: 'Une maison qui se réfugie dans la forêt sans s’y cacher.',
      description: [
        "Trois volumes à toit à deux pans s'échelonnent sur la pente, suivant la chute du terrain. La maison ne s'adosse pas à la forêt : elle s'installe entre les arbres, et là où un arbre occupe la place prévue, la toiture se raccourcit pour laisser passer la cime.",
        "La matérialité est volontairement brute : bois d'eucalyptus huilé, pierre du site dans les murs de soutènement, et béton brut seulement là où il faut retenir le terrain.",
        "L'eau court. Une cascade construite sur l'affleurement rocheux le plus proche rafraîchit le patio et marque le parcours depuis l'entrée jusqu'à la maison, trois marches plus bas.",
      ],
    },
    spa: {
      location: 'Vallée de montagne',
      alt: 'Maison dans la forêt au crépuscule avec un éclairage chaud et une cheminée extérieure',
      excerpt: 'L’heure où la forêt cesse d’être un décor.',
      description: [
        "Spa a été conçu pour l'heure bleue. Le jour, la maison se cache parmi les arbres ; au crépuscule, quand l'enveloppe sombre disparaît, il ne reste que les points de lumière. Le projet se dessine à l'envers : d'abord l'éclairage, ensuite l'architecture.",
        "La toiture végétalisée de l'aile principale n'est pas décorative : elle stabilise la température intérieure et réduit la demande estimée de climatisation par rapport à une toiture classique.",
        "Le feu — un foyer extérieur en pierre — organise la vie au dehors. Tout le programme de convivialité se déploie autour de lui.",
      ],
    },
    preescolar: {
      alt: 'Patio intérieur d’une école maternelle avec des colonnes couvertes de végétation, des jeux et des enfants sous une toiture verte',
      excerpt: 'Une école pour la petite enfance organisée autour de patios qui laissent entrer la lumière et la pluie.',
      description: [
        "Le bâtiment s'ouvre vers l'intérieur. Une grande toiture à structure verte réunit classes, cantine et espaces de jeu autour de patios découpés dans le toit, par où entrent la lumière et le ciel.",
        "Les colonnes se couvrent de végétation et le jardin traverse l'intérieur : la limite entre classe et patio s'efface, et le parcours quotidien des enfants passe toujours par un espace baigné de lumière naturelle.",
        "Côté ville, le projet présente une façade légère et perméable, avec des claustras de brique qui filtrent la lumière et une place d'accès pensée pour l'attente des familles.",
      ],
    },
    kiralooro: {
      location: 'Sénégal',
      alt: 'Entrée d’une école en pisé au Sénégal au crépuscule, avec des volumes courbes et des palmiers',
      excerpt: 'Une école en terre au Sénégal où la lumière entre par le haut et l’ombre organise la journée.',
      description: [
        "Proposition de concours pour une école au Sénégal. Les murs en pisé apportent de l'inertie thermique et une couleur qui appartient au sol du lieu ; les toitures légères en bambou et tôle sont détachées des murs pour que l'air circule.",
        'Les classes s’ouvrent sur des patios et des potagers. Des claustras en bois règlent la lumière latérale et permettent de faire cours façades ouvertes.',
        "Dans l'espace spirituel, un cylindre de terre ne reçoit qu'une seule entrée de lumière zénithale : le lieu le plus silencieux de l'ensemble n'est fait que de mur, d'ombre et de ciel.",
      ],
    },
    'ana-frank': {
      alt: 'Bâtiment scolaire en bois avec un escalier extérieur orange, des jardins et des étudiants qui marchent',
      excerpt: 'Un campus en bois où les parcours en plein air font partie de la classe.',
      description: [
        "L'ensemble est construit en bois : structure, claustras et plafonds partagent le même matériau chaleureux, qui filtre la lumière et donne une échelle humaine aux volumes.",
        "Les circulations passent à l'extérieur. Escaliers ouverts, passerelles sur la toiture et un bassin bordé de bancs transforment les déplacements entre les cours en temps passé dehors.",
        "À l'intérieur, un grand vide sur plusieurs niveaux réunit les espaces d'étude et reçoit la lumière d'en haut : le cœur du bâtiment est aussi son espace le plus lumineux.",
      ],
    },
  },
  de: {
    liuto: {
      location: 'Hongkong, China',
      alt: 'Erhöhter Steg durch die Vegetation zu einem beleuchteten Besucherzentrum am Berg',
      excerpt: 'Ein Besucherzentrum am Berghang, schwebend zwischen Nebel und Wald.',
      description: [
        'Liuto liegt am Hang des Edwardian Garden im Kowloon-Canton Railway Museum in Hongkong. Das Programm – ein Besucherzentrum und ein Sportpark – reiht sich an einem erhöhten Steg auf, der die Vegetation quert, ohne den Boden zu berühren: Der bestehende Pfad bleibt erhalten und wird zur Achse des Projekts.',
        'Das gewellte Dach löst zwei Dinge zugleich: Es schützt vor dem Monsun und lässt Licht genau dort herein, wo es gebraucht wird. Zudem gibt es einer Topografie, die bereits ihre eigene Ordnung hatte, eine formale Geste zurück. Ein Dach, das begleitet, statt sich aufzudrängen.',
        'Das Projekt versteht Infrastruktur als Erlebnis. Der Besucher betritt kein Gebäude, sondern eine Landschaft, in der zufällig ein Gebäude steht.',
      ],
    },
    'luz-de-hecate': {
      location: 'Atlantischer Regenwald',
      alt: 'Haus aus Holz und Stein im Wald mit Satteldach und warmem Licht in der Dämmerung',
      excerpt: 'Ein Haus, das im Wald Schutz sucht, ohne sich zu verstecken.',
      description: [
        'Drei Baukörper mit Satteldach staffeln sich den Hang hinab und folgen dem Gefälle des Geländes. Das Haus lehnt sich nicht gegen den Wald: Es fügt sich zwischen die Bäume, und wo ein Baum am vorgesehenen Platz steht, verkürzt sich das Dach und lässt die Krone hindurch.',
        'Die Materialität ist bewusst roh: geöltes Eukalyptusholz, Stein vom Grundstück in den Stützmauern und Sichtbeton nur dort, wo das Gelände gehalten werden muss.',
        'Das Wasser fließt. Eine Kaskade über dem nächstgelegenen Felsvorsprung kühlt den Hof und markiert den Weg vom Eingang hinunter zum Haus, drei Stufen tiefer.',
      ],
    },
    spa: {
      location: 'Bergtal',
      alt: 'Haus im Wald in der Dämmerung mit warmem Kunstlicht und Außenkamin',
      excerpt: 'Die Stunde, in der der Wald aufhört, Kulisse zu sein.',
      description: [
        'Spa wurde für die blaue Stunde entworfen. Tagsüber verbirgt sich das Haus zwischen den Bäumen; in der Dämmerung, wenn die dunkle Hülle verschwindet, bleiben nur die Lichtpunkte. Das Projekt wird rückwärts gezeichnet: erst das Licht, dann die Architektur.',
        'Das Gründach des Hauptflügels ist keine Dekoration: Es stabilisiert die Innentemperatur und senkt den geschätzten Kühlbedarf gegenüber einem herkömmlichen Dach.',
        'Das Feuer – eine steinerne Außenfeuerstelle – ordnet das Leben im Freien. Das gesamte gemeinschaftliche Programm entfaltet sich um sie herum.',
      ],
    },
    preescolar: {
      alt: 'Innenhof einer Vorschule mit bewachsenen Stützen, Spielbereichen und Kindern unter einem Gründach',
      excerpt: 'Eine Schule für die frühe Kindheit, organisiert um Höfe, die Licht und Regen hereinlassen.',
      description: [
        'Das Gebäude öffnet sich nach innen. Ein großes Dach mit grüner Struktur versammelt Klassenräume, Speisesaal und Spielbereiche um Höfe, die in das Dach geschnitten sind und Licht und Himmel hereinlassen.',
        'Die Stützen sind bewachsen und der Garten zieht sich durch das Innere: Die Grenze zwischen Klassenzimmer und Hof verschwimmt, und der tägliche Weg der Kinder führt immer durch natürlich belichtete Räume.',
        'Zur Stadt hin zeigt sich das Projekt mit einer leichten, durchlässigen Fassade aus Ziegelgittern, die das Licht filtern, und einem Vorplatz, auf dem Familien warten können.',
      ],
    },
    kiralooro: {
      location: 'Senegal',
      alt: 'Eingang einer Stampflehmschule im Senegal in der Dämmerung, mit geschwungenen Baukörpern und Palmen',
      excerpt: 'Eine Lehmschule im Senegal, in der das Licht von oben kommt und der Schatten den Tag ordnet.',
      description: [
        'Wettbewerbsbeitrag für eine Schule im Senegal. Stampflehmwände bieten thermische Masse und eine Farbe, die zum Boden des Ortes gehört; leichte Dächer aus Bambus und Blech sitzen abgesetzt von den Wänden, damit die Luft zirkulieren kann.',
        'Die Klassenräume öffnen sich zu Höfen und Gemüsegärten. Holzgitter regulieren das seitliche Licht und erlauben Unterricht bei offenen Fassaden.',
        'Im spirituellen Raum erhält ein Lehmzylinder einen einzigen Lichteinfall von oben: Der stillste Ort der Anlage besteht nur aus Wand, Schatten und Himmel.',
      ],
    },
    'ana-frank': {
      alt: 'Schulgebäude aus Holz mit orangefarbener Außentreppe, Gärten und gehenden Schülern',
      excerpt: 'Ein Holzcampus, auf dem die Wege im Freien Teil des Unterrichts sind.',
      description: [
        'Die Anlage ist aus Holz gebaut: Tragwerk, Gitter und Decken teilen dasselbe warme Material, das das Licht filtert und den Baukörpern einen menschlichen Maßstab gibt.',
        'Die Erschließung liegt draußen. Offene Treppen, Stege auf dem Dach und ein Teich mit Bänken machen den Weg zwischen den Stunden zu Zeit im Freien.',
        'Innen versammelt ein großer, mehrgeschossiger Luftraum die Lernbereiche und erhält Licht von oben, sodass das Herz des Gebäudes auch sein hellster Raum ist.',
      ],
    },
  },
  pt: {
    liuto: {
      location: 'Hong Kong, China',
      alt: 'Passarela elevada entre a vegetação rumo a um centro de visitantes iluminado na montanha',
      excerpt: 'Um centro de visitantes na encosta da montanha, suspenso entre a névoa e a floresta.',
      description: [
        'Liuto se implanta na encosta do Edwardian Garden, dentro do Kowloon-Canton Railway Museum de Hong Kong. O programa — um centro de visitantes e um parque esportivo — se organiza ao longo de uma passarela elevada que atravessa a vegetação sem tocar o chão: a trilha existente é preservada e se torna o eixo do projeto.',
        'A cobertura ondulada resolve duas coisas ao mesmo tempo: protege da monção e deixa a luz entrar exatamente onde é preciso. Além disso, devolve um gesto formal a uma topografia que já tinha sua própria ordem. Um telhado que acompanha em vez de se impor.',
        'O projeto trata a infraestrutura como experiência. O visitante não entra em um edifício: entra em uma paisagem que, por acaso, tem um edifício dentro.',
      ],
    },
    'luz-de-hecate': {
      location: 'Mata Atlântica',
      alt: 'Casa de madeira e pedra na floresta, com telhado de duas águas e luz quente ao anoitecer',
      excerpt: 'Uma casa que se abriga na floresta sem se esconder.',
      description: [
        'Três volumes com telhado de duas águas se escalonam na encosta, seguindo a queda do terreno. A casa não se apoia contra a floresta: acomoda-se entre as árvores, e onde uma árvore ocupa o lugar previsto, a cobertura se encurta e deixa a copa atravessar o plano.',
        'A materialidade é deliberadamente crua: madeira de eucalipto tratada com óleo, pedra do próprio terreno nos muros de arrimo e concreto aparente só onde é preciso conter o terreno.',
        'A água corre. Uma cascata construída sobre o afloramento rochoso mais próximo refresca o pátio e marca o percurso do acesso até a casa, três degraus abaixo.',
      ],
    },
    spa: {
      location: 'Vale de montanha',
      alt: 'Casa na floresta ao entardecer com iluminação artificial quente e lareira externa',
      excerpt: 'A hora em que a floresta deixa de ser pano de fundo.',
      description: [
        'Spa foi projetado para a hora azul. De dia, a casa se esconde entre as árvores; ao entardecer, quando a envoltória escura desaparece, restam apenas os pontos de luz. O projeto é desenhado ao contrário: primeiro a iluminação, depois a arquitetura.',
        'A cobertura verde da ala principal não é decorativa: estabiliza a temperatura interna e reduz a demanda estimada de climatização em relação a uma cobertura convencional.',
        'O fogo — uma lareira externa de pedra — organiza a vida ao ar livre. Todo o programa de convivência se desenvolve ao redor dele.',
      ],
    },
    preescolar: {
      alt: 'Pátio interno de uma pré-escola com colunas cobertas de vegetação, brinquedos e crianças sob uma cobertura verde',
      excerpt: 'Uma escola para a primeira infância organizada em torno de pátios que deixam entrar a luz e a chuva.',
      description: [
        'O edifício se abre para dentro. Uma grande cobertura de estrutura verde reúne salas, refeitório e espaços de brincar ao redor de pátios recortados no telhado, por onde entram a luz e o céu.',
        'As colunas se cobrem de vegetação e o jardim atravessa o interior: o limite entre sala e pátio se dilui, e o percurso diário das crianças passa sempre por um espaço com luz natural.',
        'Para a cidade, o projeto se apresenta com uma fachada leve e permeável, com cobogós de tijolo que filtram a luz e uma praça de acesso pensada para a espera das famílias.',
      ],
    },
    kiralooro: {
      location: 'Senegal',
      alt: 'Acesso de uma escola de taipa no Senegal ao entardecer, com volumes curvos e palmeiras',
      excerpt: 'Uma escola de terra no Senegal onde a luz entra por cima e a sombra organiza o dia.',
      description: [
        'Proposta de concurso para uma escola no Senegal. As paredes de taipa dão massa térmica e uma cor que pertence ao solo do lugar; as coberturas leves de bambu e chapa ficam afastadas das paredes para que o ar circule.',
        'As salas se abrem para pátios e hortas. Treliças de madeira regulam a luz lateral e permitem dar aula com as fachadas abertas.',
        'No espaço espiritual, um cilindro de terra recebe uma única entrada de luz zenital: o lugar mais silencioso do conjunto é feito só de parede, sombra e céu.',
      ],
    },
    'ana-frank': {
      alt: 'Edifício educacional de madeira com escada externa laranja, jardins e estudantes caminhando',
      excerpt: 'Um campus de madeira onde os percursos ao ar livre fazem parte da sala de aula.',
      description: [
        'O conjunto é construído em madeira: estrutura, treliças e forros compartilham o mesmo material quente, que filtra a luz e dá escala humana aos volumes.',
        'As circulações vão para o exterior. Escadas abertas, passarelas sobre a cobertura e um espelho d’água com bancos transformam o deslocamento entre as aulas em tempo ao ar livre.',
        'Dentro, um grande vazio de vários níveis reúne as áreas de estudo e recebe luz de cima, para que o centro do edifício seja também seu espaço mais luminoso.',
      ],
    },
  },
  it: {
    liuto: {
      location: 'Hong Kong, Cina',
      alt: 'Passerella sopraelevata tra la vegetazione verso un centro visitatori illuminato sulla montagna',
      excerpt: 'Un centro visitatori sul fianco della montagna, sospeso tra la nebbia e il bosco.',
      description: [
        "Liuto sorge sul pendio dell'Edwardian Garden, all'interno del Kowloon-Canton Railway Museum di Hong Kong. Il programma — un centro visitatori e un parco sportivo — si organizza lungo una passerella sopraelevata che attraversa la vegetazione senza toccare il suolo: il sentiero esistente viene conservato e diventa l'asse del progetto.",
        'La copertura ondulata risolve due cose insieme: ripara dal monsone e lascia entrare la luce proprio dove serve. Inoltre restituisce un gesto formale a una topografia che aveva già un suo ordine. Un tetto che accompagna invece di imporsi.',
        "Il progetto tratta l'infrastruttura come esperienza. Il visitatore non entra in un edificio: entra in un paesaggio che si trova ad avere un edificio al suo interno.",
      ],
    },
    'luz-de-hecate': {
      location: 'Foresta atlantica',
      alt: 'Casa in legno e pietra nel bosco con tetto a due falde e luce calda al crepuscolo',
      excerpt: 'Una casa che si rifugia nel bosco senza nascondersi.',
      description: [
        "Tre volumi con tetto a due falde si dispongono sul pendio, seguendo l'andamento del terreno. La casa non si appoggia contro il bosco: si sistema tra gli alberi, e dove un albero occupa il posto previsto, la copertura si accorcia e lascia passare la chioma.",
        "La matericità è volutamente grezza: legno di eucalipto trattato a olio, pietra del sito nei muri di contenimento e calcestruzzo a vista solo dove serve sostenere il terreno.",
        "L'acqua scorre. Una cascata costruita sull'affioramento roccioso più vicino rinfresca il patio e segna il percorso dall'ingresso fino alla casa, tre gradini più in basso.",
      ],
    },
    spa: {
      location: 'Valle di montagna',
      alt: 'Casa nel bosco al tramonto con illuminazione artificiale calda e camino esterno',
      excerpt: 'L’ora in cui il bosco smette di essere sfondo.',
      description: [
        "Spa è stato progettato per l'ora blu. Di giorno la casa si nasconde tra gli alberi; al tramonto, quando l'involucro scuro scompare, restano solo i punti di luce. Il progetto si disegna al contrario: prima l'illuminazione, poi l'architettura.",
        "Il tetto verde dell'ala principale non è decorativo: stabilizza la temperatura interna e riduce il fabbisogno stimato di climatizzazione rispetto a una copertura convenzionale.",
        "Il fuoco — un focolare esterno in pietra — organizza la vita all'aperto. Tutto il programma di convivialità si sviluppa intorno a esso.",
      ],
    },
    preescolar: {
      alt: 'Cortile interno di una scuola dell’infanzia con colonne coperte di vegetazione, giochi e bambini sotto un tetto verde',
      excerpt: 'Una scuola per la prima infanzia organizzata intorno a cortili che lasciano entrare la luce e la pioggia.',
      description: [
        "L'edificio si apre verso l'interno. Una grande copertura con struttura verde riunisce aule, mensa e spazi gioco intorno a cortili ritagliati nel tetto, da cui entrano la luce e il cielo.",
        "Le colonne si coprono di vegetazione e il giardino attraversa l'interno: il confine tra aula e cortile si dissolve, e il percorso quotidiano dei bambini passa sempre per uno spazio con luce naturale.",
        "Verso la città, il progetto si presenta con una facciata leggera e permeabile, con grigliati in mattoni che filtrano la luce e una piazza d'ingresso pensata per l'attesa delle famiglie.",
      ],
    },
    kiralooro: {
      location: 'Senegal',
      alt: 'Ingresso di una scuola in terra battuta in Senegal al tramonto, con volumi curvi e palme',
      excerpt: 'Una scuola in terra in Senegal dove la luce entra dall’alto e l’ombra organizza la giornata.',
      description: [
        "Proposta di concorso per una scuola in Senegal. I muri in terra battuta danno massa termica e un colore che appartiene al suolo del luogo; le coperture leggere in bambù e lamiera restano staccate dai muri perché l'aria circoli.",
        'Le aule si aprono su cortili e orti. Grigliati in legno regolano la luce laterale e permettono di fare lezione con le facciate aperte.',
        "Nello spazio spirituale, un cilindro di terra riceve un'unica entrata di luce zenitale: il luogo più silenzioso del complesso è fatto solo di muro, ombra e cielo.",
      ],
    },
    'ana-frank': {
      alt: 'Edificio scolastico in legno con scala esterna arancione, giardini e studenti che camminano',
      excerpt: 'Un campus in legno dove i percorsi all’aperto fanno parte dell’aula.',
      description: [
        'Il complesso è costruito in legno: struttura, grigliati e controsoffitti condividono lo stesso materiale caldo, che filtra la luce e dà ai volumi una scala umana.',
        "I percorsi escono all'esterno. Scale aperte, passerelle sulla copertura e una vasca con panchine trasformano gli spostamenti tra le lezioni in tempo all'aria aperta.",
        "All'interno, un grande vuoto a più livelli riunisce le aree di studio e riceve luce dall'alto, perché il cuore dell'edificio sia anche il suo spazio più luminoso.",
      ],
    },
  },
  zh: {
    liuto: {
      location: '中国香港',
      alt: '穿过植被通往山上灯光明亮的游客中心的架空步道',
      excerpt: '一座位于山坡上的游客中心，悬浮于雾气与森林之间。',
      description: [
        'Liuto 坐落在香港九广铁路博物馆内爱德华花园的山坡上。游客中心与运动公园沿着一条架空步道布置，步道穿越植被而不触及地面：原有小径得以保留，并成为项目的轴线。',
        '起伏的屋顶同时解决两件事：抵御季风，并让光线恰好进入需要的地方。它还为原本已有秩序的地形带来一种形式上的回应。这是一座陪伴而非强加的屋顶。',
        '项目把基础设施当作一种体验。游客进入的不是一座建筑，而是一片恰好包含一座建筑的风景。',
      ],
    },
    'luz-de-hecate': {
      location: '大西洋森林',
      alt: '森林中的木石住宅，双坡屋顶，黄昏时透出温暖灯光',
      excerpt: '一座在森林中栖身而不躲藏的房子。',
      description: [
        '三个双坡屋顶的体量顺着地势沿坡跌落。房子没有背靠森林，而是安置在树木之间；当一棵树恰好位于预定位置时，屋顶便缩短，让树冠穿过。',
        '材料刻意保持粗犷：油处理的桉木、挡土墙使用场地本身的石材，清水混凝土只用于需要支撑土体的地方。',
        '水在流动。建在最近岩石露头上的瀑布为庭院降温，并标示出从入口到下方三级台阶处住宅的路径。',
      ],
    },
    spa: {
      location: '山谷',
      alt: '黄昏时分森林中的住宅，温暖的人工照明与室外壁炉',
      excerpt: '森林不再只是背景的那一刻。',
      description: [
        'Spa 为“蓝调时刻”而设计。白天，房子隐身于树林之间；黄昏时，深色外壳消失，只剩下点点灯光。这个项目是倒过来画的：先有照明，后有建筑。',
        '主翼的绿色屋顶并非装饰：它稳定室内温度，与普通屋顶相比降低了预计的制冷需求。',
        '火——一座室外石砌火塘——组织着户外生活。所有共处的功能都围绕它展开。',
      ],
    },
    preescolar: {
      alt: '幼儿园内院，覆盖植物的柱子、游乐区和绿色屋顶下的孩子们',
      excerpt: '一所围绕庭院组织的幼儿学校，庭院让光与雨进入。',
      description: [
        '建筑向内开放。一座绿色结构的大屋顶将教室、餐厅和游戏空间聚集在屋顶开出的庭院周围，光与天空从这里进入。',
        '柱子被植物覆盖，花园贯穿室内：教室与庭院的界限变得模糊，孩子们每天的路线总会经过自然采光的空间。',
        '面向城市，项目呈现为轻盈通透的立面，砖砌花格过滤光线，入口广场则为等候的家庭而设计。',
      ],
    },
    kiralooro: {
      location: '塞内加尔',
      alt: '黄昏时塞内加尔一所夯土学校的入口，弧形体量与棕榈树',
      excerpt: '塞内加尔的一所土建学校，光从上方进入，阴影组织一天的生活。',
      description: [
        '塞内加尔一所学校的竞赛方案。夯土墙提供热质量，并带有属于当地土壤的颜色；竹与金属板的轻质屋顶与墙体分离，让空气流通。',
        '教室朝向庭院与菜园开放。木格栅调节侧向光线，让教室可以在立面敞开的情况下上课。',
        '在精神空间中，一个土筒只接受一束顶光：整个建筑群中最安静的地方，只由墙、阴影与天空构成。',
      ],
    },
    'ana-frank': {
      alt: '带橙色室外楼梯的木结构教学楼，花园与行走的学生',
      excerpt: '一座木构校园，户外路径本身就是课堂的一部分。',
      description: [
        '整个建筑群以木材建造：结构、格栅与吊顶共享同一种温暖的材料，它过滤光线，并赋予体量以人的尺度。',
        '交通空间移到室外。开放楼梯、屋顶上的步道以及带长椅的水池，让课间的移动变成户外时光。',
        '室内，一个多层通高的大空间汇聚学习区域，并从上方采光，使建筑的中心也成为最明亮的空间。',
      ],
    },
  },
  ja: {
    liuto: {
      location: '中国・香港',
      alt: '植生の中を抜け、山の上の明かりの灯るビジターセンターへ向かう高架の遊歩道',
      excerpt: '霧と森のあいだに浮かぶ、山腹のビジターセンター。',
      description: [
        'Liuto は香港・九広鉄道博物館内、エドワーディアン・ガーデンの斜面に計画されています。ビジターセンターとスポーツパークは、地面に触れずに植生を横切る高架の遊歩道に沿って配置されます。既存の小道は保存され、プロジェクトの軸となります。',
        '波打つ屋根は二つのことを同時に解決します。モンスーンから守り、必要な場所に正確に光を取り込むこと。さらに、すでに独自の秩序をもっていた地形に、形としての応答を返します。押しつけるのではなく寄り添う屋根です。',
        'このプロジェクトはインフラを体験として扱います。訪れる人は建物に入るのではなく、たまたま建物を内に抱えた風景に入っていくのです。',
      ],
    },
    'luz-de-hecate': {
      location: '大西洋岸森林',
      alt: '森の中の木と石の住宅。切妻屋根と夕暮れの温かな光',
      excerpt: '隠れることなく、森に身を寄せる家。',
      description: [
        '切妻屋根の三つのボリュームが、地形の勾配に沿って斜面に段状に並びます。家は森に背を預けるのではなく、木々のあいだに収まります。予定した場所に木があれば、屋根を短くして樹冠を通します。',
        '素材はあえて荒々しく。オイル仕上げのユーカリ材、擁壁には敷地の石、そして土を支える必要がある場所にだけ打ち放しコンクリートを使います。',
        '水が流れます。最も近い岩の露頭につくられた滝が中庭を冷やし、入口から三段下の家までの道のりを示します。',
      ],
    },
    spa: {
      location: '山あいの谷',
      alt: '夕暮れの森の住宅。温かな照明と屋外の暖炉',
      excerpt: '森が背景であることをやめる時間。',
      description: [
        'Spa はブルーアワーのために設計されました。昼間、家は木々のあいだに隠れ、夕暮れに暗い外皮が消えると、光の点だけが残ります。このプロジェクトは逆から描かれました。まず照明、それから建築です。',
        '主棟の屋上緑化は装飾ではありません。室内温度を安定させ、一般的な屋根に比べて想定される冷房負荷を下げます。',
        '火、つまり石づくりの屋外の炉が、外での暮らしを組み立てます。人が集まるためのすべてのプログラムがその周りに広がります。',
      ],
    },
    preescolar: {
      alt: '植物に覆われた柱、遊び場、緑の屋根の下の子どもたちがいる幼稚園の中庭',
      excerpt: '光と雨を招き入れる中庭を中心に構成された、幼児のための学校。',
      description: [
        '建物は内側に開いています。緑の構造をもつ大きな屋根が、教室、食堂、遊びの空間を、屋根に切り抜かれた中庭のまわりに集めます。そこから光と空が入ってきます。',
        '柱は植物に覆われ、庭が室内を貫きます。教室と中庭の境界はあいまいになり、子どもたちの毎日の動線は常に自然光のある空間を通ります。',
        '街に対しては、光をやわらげるレンガの透かし積みによる軽やかで透過性のあるファサードと、家族が待つための前庭広場を設けています。',
      ],
    },
    kiralooro: {
      location: 'セネガル',
      alt: '夕暮れのセネガルの版築の学校の入口。曲線のボリュームとヤシの木',
      excerpt: '光が上から入り、影が一日を組み立てる、セネガルの土の学校。',
      description: [
        'セネガルの学校のコンペ案です。版築の壁は熱容量と、その土地の土に属する色をもたらします。竹と金属板の軽い屋根は、空気が流れるよう壁から離して架けられています。',
        '教室は中庭と菜園に開いています。木の格子が横からの光を調整し、ファサードを開けたまま授業ができます。',
        '祈りの空間では、土の円筒がただ一筋のトップライトを受けます。この施設で最も静かな場所は、壁と影と空だけでできています。',
      ],
    },
    'ana-frank': {
      alt: 'オレンジ色の外階段、庭、歩く学生たちのいる木造の教育施設',
      excerpt: '屋外を巡る道そのものが教室の一部になる、木のキャンパス。',
      description: [
        '施設は木でつくられています。構造、格子、天井が同じ温かな素材を共有し、光をやわらげ、ボリュームに人のスケールを与えます。',
        '動線は外に出ます。開放的な階段、屋上のブリッジ、ベンチのある池が、授業のあいだの移動を屋外で過ごす時間に変えます。',
        '内部では、複数階にわたる大きな吹き抜けが学習エリアを集め、上から光を受けます。建物の中心が、最も明るい空間にもなっています。',
      ],
    },
  },
};
