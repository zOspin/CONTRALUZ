/**
 * COMPLEMENTOS: textos de la seccion "Como se construye un edificio", de la
 * autorizacion de datos del formulario y de los enlaces legales, en los 8
 * idiomas. LanguageContext los suma a cada diccionario.
 *
 * `obraFases`: cuatro fases, en el orden de FASES (sections/ComoSeConstruye.jsx).
 * `consent`: [antes del enlace, enlace a la politica de datos, despues].
 */
export const COMPLEMENTOS = {
  es: {
    obraFases: [
      { title: 'Suelo', text: 'Se traza la planta, se tallan terrazas y se funden los cimientos.', pide: ['Topografía', 'Estudio de suelos', 'Licencia'] },
      { title: 'Estructura', text: 'Dos módulos suben por separado, cada uno con su cubierta.', pide: ['Diseño estructural', 'Concreto', 'Acero'] },
      { title: 'Espacios', text: 'Entre los dos queda un vacío: el jardín interior que trae luz y aire.', pide: ['Piedra', 'Madera', 'Redes'] },
      { title: 'Fachada y luz', text: 'Llegan los vidrios, el agua y el verde, y la casa se enciende.', pide: ['Ventanería', 'Paisajismo', 'Iluminación'] },
    ],
    consent: ['Autorizo el uso de mis datos para responder esta solicitud, según la ', 'política de datos', '.'],
    errConsent: 'Para enviar el mensaje necesitamos tu autorización de datos.',
    legalTerms: 'Términos y condiciones',
    legalPrivacy: 'Política de datos y cookies',
    legalUpdated: 'Vigente desde',
    legalNote: '',
    whatsappAria: 'Escribir por WhatsApp',
  },
  en: {
    obraFases: [
      { title: 'Ground', text: 'The plan is marked out on the slope, terraces are cut and the foundations are poured.', pide: ['Survey', 'Soil study', 'Permit'] },
      { title: 'Structure', text: 'Two volumes rise separately, each with its own sloping roof.', pide: ['Structural design', 'Concrete', 'Steel'] },
      { title: 'Spaces', text: 'Between them lies a void: the inner garden that brings in light and air.', pide: ['Stone', 'Wood', 'Services'] },
      { title: 'Facade and light', text: 'Glass, water and greenery arrive, and the house lights up.', pide: ['Glazing', 'Landscaping', 'Lighting'] },
    ],
    consent: ['I authorize the use of my data to answer this request, under the ', 'data policy', '.'],
    errConsent: 'We need your data authorization to send the message.',
    legalTerms: 'Terms and conditions',
    legalPrivacy: 'Data and cookie policy',
    legalUpdated: 'In force since',
    legalNote: 'This is a translation. The Spanish version is the one that applies.',
    whatsappAria: 'Write to us on WhatsApp',
  },
  fr: {
    obraFases: [
      { title: 'Sol', text: 'On trace le plan, on taille des terrasses et on coule les fondations.', pide: ['Topographie', 'Étude de sol', 'Permis'] },
      { title: 'Structure', text: 'Deux volumes s’élèvent séparément, chacun sous son toit incliné.', pide: ['Étude structurelle', 'Béton', 'Acier'] },
      { title: 'Espaces', text: 'Entre les deux reste un vide : le jardin intérieur, source de lumière et d’air.', pide: ['Pierre', 'Bois', 'Réseaux'] },
      { title: 'Façade et lumière', text: 'Le verre, l’eau et le vert arrivent, et la maison s’allume.', pide: ['Vitrages', 'Paysage', 'Éclairage'] },
    ],
    consent: ["J'autorise l'utilisation de mes données pour répondre à cette demande, selon la ", 'politique de données', '.'],
    errConsent: 'Nous avons besoin de votre autorisation pour envoyer le message.',
    legalTerms: 'Conditions générales',
    legalPrivacy: 'Données et cookies',
    legalUpdated: 'En vigueur depuis',
    legalNote: 'Ce document est disponible en espagnol et en anglais. La version espagnole fait foi.',
    whatsappAria: 'Écrire sur WhatsApp',
  },
  de: {
    obraFases: [
      { title: 'Boden', text: 'Der Grundriss wird am Hang abgesteckt, Terrassen und Fundamente entstehen.', pide: ['Vermessung', 'Bodengutachten', 'Genehmigung'] },
      { title: 'Tragwerk', text: 'Zwei Baukörper wachsen getrennt, jeder mit eigenem Schrägdach.', pide: ['Statik', 'Beton', 'Stahl'] },
      { title: 'Räume', text: 'Dazwischen bleibt ein Leerraum: der Innengarten bringt Licht und Luft.', pide: ['Stein', 'Holz', 'Leitungen'] },
      { title: 'Fassade und Licht', text: 'Glas, Wasser und Grün kommen hinzu, und das Haus leuchtet auf.', pide: ['Verglasung', 'Garten', 'Beleuchtung'] },
    ],
    consent: ['Ich willige ein, dass meine Daten zur Beantwortung dieser Anfrage verwendet werden, gemäß der ', 'Datenschutzerklärung', '.'],
    errConsent: 'Zum Senden benötigen wir Ihre Einwilligung.',
    legalTerms: 'Nutzungsbedingungen',
    legalPrivacy: 'Datenschutz und Cookies',
    legalUpdated: 'Gültig seit',
    legalNote: 'Dieses Dokument gibt es auf Spanisch und Englisch. Maßgeblich ist die spanische Fassung.',
    whatsappAria: 'Über WhatsApp schreiben',
  },
  pt: {
    obraFases: [
      { title: 'Solo', text: 'Marca-se a planta na encosta, talham-se terraços e concretam-se as fundações.', pide: ['Topografia', 'Estudo do solo', 'Alvará'] },
      { title: 'Estrutura', text: 'Dois módulos sobem separados, cada um com sua cobertura inclinada.', pide: ['Projeto estrutural', 'Concreto', 'Aço'] },
      { title: 'Espaços', text: 'Entre os dois fica um vazio: o jardim interno que traz luz e ar.', pide: ['Pedra', 'Madeira', 'Redes'] },
      { title: 'Fachada e luz', text: 'Chegam o vidro, a água e o verde, e a casa se acende.', pide: ['Esquadrias', 'Paisagismo', 'Iluminação'] },
    ],
    consent: ['Autorizo o uso dos meus dados para responder a esta solicitação, conforme a ', 'política de dados', '.'],
    errConsent: 'Precisamos da sua autorização de dados para enviar a mensagem.',
    legalTerms: 'Termos e condições',
    legalPrivacy: 'Política de dados e cookies',
    legalUpdated: 'Em vigor desde',
    legalNote: 'Este documento está disponível em espanhol e inglês. Vale a versão em espanhol.',
    whatsappAria: 'Escrever pelo WhatsApp',
  },
  it: {
    obraFases: [
      { title: 'Suolo', text: 'Si traccia la pianta sul pendio, si tagliano terrazze e si gettano le fondazioni.', pide: ['Topografia', 'Studio del suolo', 'Permesso'] },
      { title: 'Struttura', text: 'Due volumi salgono separati, ognuno con il suo tetto inclinato.', pide: ['Progetto strutturale', 'Calcestruzzo', 'Acciaio'] },
      { title: 'Spazi', text: 'Tra i due resta un vuoto: il giardino interno che porta luce e aria.', pide: ['Pietra', 'Legno', 'Impianti'] },
      { title: 'Facciata e luce', text: 'Arrivano vetro, acqua e verde, e la casa si accende.', pide: ['Vetrate', 'Paesaggio', 'Illuminazione'] },
    ],
    consent: ["Autorizzo l'uso dei miei dati per rispondere a questa richiesta, secondo l'", 'informativa sui dati', '.'],
    errConsent: 'Per inviare il messaggio serve la tua autorizzazione.',
    legalTerms: 'Termini e condizioni',
    legalPrivacy: 'Dati e cookie',
    legalUpdated: 'In vigore dal',
    legalNote: 'Questo documento è disponibile in spagnolo e in inglese. Fa fede la versione spagnola.',
    whatsappAria: 'Scrivi su WhatsApp',
  },
  zh: {
    obraFases: [
      { title: '地基', text: '在山坡上放线，开凿台地，并浇筑基础。', pide: ['地形测量', '地质勘察', '施工许可'] },
      { title: '结构', text: '两个体量各自升起，各有一片斜屋顶。', pide: ['结构设计', '混凝土', '钢材'] },
      { title: '空间', text: '两者之间留出空隙：带来光与风的内庭花园。', pide: ['石材', '木材', '管线'] },
      { title: '立面与光', text: '玻璃、水与绿意到来，房子亮起灯光。', pide: ['门窗', '景观', '照明'] },
    ],
    consent: ['我同意根据', '数据政策', '使用我的数据以回复本次咨询。'],
    errConsent: '发送消息前需要您的数据授权。',
    legalTerms: '条款与条件',
    legalPrivacy: '数据与 Cookie 政策',
    legalUpdated: '生效日期',
    legalNote: '本文件提供西班牙语和英语版本，以西班牙语版本为准。',
    whatsappAria: '通过 WhatsApp 联系',
  },
  ja: {
    obraFases: [
      { title: '地盤', text: '斜面に間取りを写し、段々に削って基礎を打ちます。', pide: ['測量', '地盤調査', '建築許可'] },
      { title: '構造', text: '二つの棟が別々に立ち上がり、それぞれに傾斜屋根が載ります。', pide: ['構造設計', 'コンクリート', '鋼材'] },
      { title: '空間', text: '二棟の間に残る余白が、光と風を運ぶ中庭になります。', pide: ['石', '木', '配管と配線'] },
      { title: '外装と光', text: 'ガラスと水と緑が加わり、家に灯りがともります。', pide: ['窓', '造園', '照明'] },
    ],
    consent: ['', 'データポリシー', 'に基づき、このお問い合わせへの回答のために私のデータを使用することに同意します。'],
    errConsent: '送信にはデータ利用への同意が必要です。',
    legalTerms: '利用規約',
    legalPrivacy: 'データと Cookie のポリシー',
    legalUpdated: '施行日',
    legalNote: 'この文書はスペイン語版と英語版があります。スペイン語版が正本です。',
    whatsappAria: 'WhatsApp で連絡する',
  },
};
