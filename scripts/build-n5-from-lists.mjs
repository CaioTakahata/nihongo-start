/**
 * Build N5 study packs from extracted JLPT scope lists.
 * Glossário em PT original — não copia texto dos ebooks.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs'

const verbs = JSON.parse(readFileSync('scripts/pdf-extract/verbs.json', 'utf8'))
const nouns = JSON.parse(readFileSync('scripts/pdf-extract/nouns.json', 'utf8'))
const grammar = JSON.parse(readFileSync('scripts/pdf-extract/grammar.json', 'utf8'))

/** Minimal EN→PT for JLPT gloss fragments (factual meanings, not ebook prose). */
const GLOSS = {
  'to bathe, to shower': 'tomar banho',
  'to raise; to elevate': 'levantar / elevar',
  'to open': 'abrir',
  'to wash': 'lavar',
  'to be, to have': 'haver / ter (coisas)',
  'to walk': 'andar',
  'to play': 'brincar / jogar',
  'to meet': 'encontrar',
  'to exist (animate)': 'existir (seres vivos)',
  'to put; to place': 'colocar',
  'to go out; to leave': 'sair',
  'to enter': 'entrar',
  'to remember': 'lembrar',
  'to think': 'pensar',
  'to say': 'dizer',
  'to go': 'ir',
  'to need; to want': 'precisar',
  'to return home': 'voltar (para casa)',
  'to write': 'escrever',
  'to borrow': 'pedir emprestado',
  'to hear; to listen; to ask': 'ouvir / perguntar',
  'to cut': 'cortar',
  'to wear (clothes on upper body)': 'vestir (parte de cima)',
  'to come': 'vir',
  'to turn off': 'desligar',
  'to wait': 'esperar',
  'to polish; to grind': 'polir',
  'to see; to look; to watch': 'ver / assistir',
  'to have (a meal)': 'receber / comer (humilde)',
  'to show': 'mostrar',
  'to hold': 'segurar',
  'to use': 'usar',
  'to attach; to join': 'ligar / anexar',
  'to make; to produce': 'fazer / produzir',
  'to take (a photo)': 'tirar (foto)',
  'to take; to get': 'pegar / tirar',
  'to die': 'morrer',
  'to teach; to tell': 'ensinar / informar',
  'to wake up; to occur': 'acordar / acontecer',
  'to get up; to wake up': 'levantar-se',
  'to get angry': 'ficar com raiva',
  'to swim': 'nadar',
  'to push; to press': 'empurrar',
  'to remember; to learn by heart': 'memorizar',
  'to descend; to get off': 'descer / desembarcar',
  'to end; to finish': 'terminar',
  'to buy': 'comprar',
  'to return; to come back': 'devolver / voltar',
  'to write down': 'anotar',
  'to lend': 'emprestar',
  'to smoke (tobacco)': 'fumar',
  'to know': 'saber / conhecer',
  'to do': 'fazer',
  'to close; to shut': 'fechar',
  'to investigate; to check': 'investigar / conferir',
  'to sit': 'sentar',
  'to live; to reside': 'morar',
  'to eat': 'comer',
  'to ask; to inquire': 'perguntar',
  'to stand up': 'ficar de pé',
  'to depart; to leave': 'partir / sair',
  'to take (time/money)': 'levar (tempo/dinheiro)',
  'to arrive': 'chegar',
  'to sell': 'vender',
  'to sing': 'cantar',
  'to be born': 'nascer',
  'to work for; to be employed': 'trabalhar (em)',
  'to understand': 'entender',
  'to forget': 'esquecer',
  'to laugh; to smile': 'rir / sorrir',
  'to cross; to go across': 'atravessar',
  'to take (someone somewhere)': 'levar (alguém)',
  'to turn on': 'ligar (aparelho)',
  'to call out': 'chamar',
  'to read': 'ler',
  'to rest; to take a day off': 'descansar / faltar',
  'to be absent; to rest': 'descansar / faltar',
  'red; crimson; scarlet': 'vermelho',
  'autumn; fall': 'outono',
  'candy': 'doce / bala',
  'rain': 'chuva',
  'elder sister': 'irmã mais velha',
  'elder brother': 'irmão mais velho',
  'blue; azure': 'azul',
  'apartment': 'apartamento',
}

function ptOf(en) {
  if (!en) return ''
  if (GLOSS[en]) return GLOSS[en]
  const key = Object.keys(GLOSS).find((k) => en.toLowerCase().startsWith(k.toLowerCase().slice(0, 12)))
  if (key) return GLOSS[key]
  // light cleanup: keep short EN as last resort tagged
  let s = en.replace(/^to\s+/i, '').split(';')[0].split(',')[0].trim()
  const map = {
    open: 'abrir',
    close: 'fechar',
    eat: 'comer',
    drink: 'beber',
    go: 'ir',
    come: 'vir',
    see: 'ver',
    hear: 'ouvir',
    speak: 'falar',
    read: 'ler',
    write: 'escrever',
    buy: 'comprar',
    sell: 'vender',
    sleep: 'dormir',
    wake: 'acordar',
    study: 'estudar',
    work: 'trabalhar',
    play: 'brincar',
    walk: 'andar',
    run: 'correr',
    wait: 'esperar',
    meet: 'encontrar',
    live: 'morar',
    die: 'morrer',
    make: 'fazer',
    use: 'usar',
    take: 'pegar',
    give: 'dar',
    receive: 'receber',
    return: 'voltar',
    enter: 'entrar',
    exit: 'sair',
    sit: 'sentar',
    stand: 'ficar de pé',
    swim: 'nadar',
    sing: 'cantar',
    dance: 'dançar',
    laugh: 'rir',
    cry: 'chorar',
    wash: 'lavar',
    cut: 'cortar',
    wear: 'vestir',
    put: 'colocar',
    turn: 'virar',
    begin: 'começar',
    finish: 'terminar',
    teach: 'ensinar',
    learn: 'aprender',
    know: 'saber',
    think: 'pensar',
    remember: 'lembrar',
    forget: 'esquecer',
    understand: 'entender',
    need: 'precisar',
    want: 'querer',
    like: 'gostar',
    hate: 'odiar',
    red: 'vermelho',
    blue: 'azul',
    green: 'verde',
    yellow: 'amarelo',
    white: 'branco',
    black: 'preto',
    rain: 'chuva',
    snow: 'neve',
    wind: 'vento',
    sun: 'sol',
    moon: 'lua',
    star: 'estrela',
    water: 'água',
    fire: 'fogo',
    tree: 'árvore',
    flower: 'flor',
    book: 'livro',
    school: 'escola',
    student: 'estudante',
    teacher: 'professor(a)',
    friend: 'amigo(a)',
    family: 'família',
    mother: 'mãe',
    father: 'pai',
    house: 'casa',
    car: 'carro',
    train: 'trem',
    station: 'estação',
    hospital: 'hospital',
    bank: 'banco',
    store: 'loja',
    money: 'dinheiro',
    time: 'tempo',
    today: 'hoje',
    tomorrow: 'amanhã',
    yesterday: 'ontem',
    morning: 'manhã',
    night: 'noite',
    week: 'semana',
    month: 'mês',
    year: 'ano',
    food: 'comida',
    rice: 'arroz',
    meat: 'carne',
    fish: 'peixe',
    egg: 'ovo',
    tea: 'chá',
    coffee: 'café',
    milk: 'leite',
    bread: 'pão',
    apple: 'maçã',
    dog: 'cachorro',
    cat: 'gato',
    bird: 'pássaro',
    person: 'pessoa',
    man: 'homem',
    woman: 'mulher',
    child: 'criança',
    name: 'nome',
    country: 'país',
    language: 'idioma',
    japan: 'Japão',
    english: 'inglês',
    movie: 'filme',
    music: 'música',
    photo: 'foto',
    letter: 'carta',
    newspaper: 'jornal',
    magazine: 'revista',
    telephone: 'telefone',
    television: 'televisão',
    window: 'janela',
    door: 'porta',
    desk: 'mesa',
    chair: 'cadeira',
    bag: 'bolsa',
    shoes: 'sapatos',
    clothes: 'roupa',
    hat: 'chapéu',
    glasses: 'óculos',
    medicine: 'remédio',
    weather: 'clima',
    spring: 'primavera',
    summer: 'verão',
    winter: 'inverno',
    autumn: 'outono',
    fall: 'outono',
  }
  const low = s.toLowerCase()
  for (const [enW, ptW] of Object.entries(map)) {
    if (low === enW || low.startsWith(enW + ' ') || low.includes(enW)) return ptW
  }
  return s // fallback: short EN gloss until curated
}

function esc(s) {
  return String(s || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'")
}

function row(jp, r, pt) {
  return `${jp}|${r || ''}|${pt}`
}

// —— Verbs ——
const verbRows = verbs.map((v) => {
  const jp = v.masu || v.dict || v.r
  return row(jp, v.r, ptOf(v.m) || v.m)
})

// —— Nouns: chunk into thematic-ish alphabetical packs of ~25 ——
const nounClean = nouns
  .filter((n) => n.k || n.kj)
  .map((n) => ({
    jp: n.k || n.kj,
    r: n.r || '',
    pt: ptOf(n.m) || (n.m || '').split(';')[0].split(',')[0].trim(),
  }))

const nounChunks = []
for (let i = 0; i < nounClean.length; i += 28) {
  nounChunks.push(nounClean.slice(i, i + 28))
}

// —— Adjectives ——
const naAdj = [
  ['べんり', 'benri', 'conveniente'],
  ['だいじょうぶ', 'daijoubu', 'está bem'],
  ['だいすき', 'daisuki', 'adorar'],
  ['げんき', 'genki', 'saudável / animado'],
  ['へた', 'heta', 'ruim em'],
  ['ひま', 'hima', 'com tempo livre'],
  ['ほんとう', 'hontou', 'verdade'],
  ['いろいろ', 'iroiro', 'vários'],
  ['いや', 'iya', 'desagradável'],
  ['じょうぶ', 'joubu', 'resistente'],
  ['じょうず', 'jouzu', 'bom em'],
  ['けっこう', 'kekkou', 'bastante / ok'],
  ['きらい', 'kirai', 'não gostar'],
  ['きれい', 'kirei', 'bonito / limpo'],
  ['まっすぐ', 'massugu', 'reto / em frente'],
  ['にぎやか', 'nigiyaka', 'movimentado'],
  ['りっぱ', 'rippa', 'esplêndido'],
  ['しずか', 'shizuka', 'quieto'],
  ['すき', 'suki', 'gostar'],
  ['たぶん', 'tabun', 'talvez'],
  ['たいへん', 'taihen', 'puxado / difícil'],
  ['たいせつ', 'taisetsu', 'importante'],
  ['たくさん', 'takusan', 'muito / muitos'],
  ['ゆうめい', 'yuumei', 'famoso'],
]
const iAdj = [
  ['あつい', 'atsui', 'quente'],
  ['さむい', 'samui', 'frio'],
  ['あたたかい', 'atatakai', 'morno'],
  ['すずしい', 'suzushii', 'fresco'],
  ['あたらしい', 'atarashii', 'novo'],
  ['ふるい', 'furui', 'velho'],
  ['おおきい', 'ookii', 'grande'],
  ['ちいさい', 'chiisai', 'pequeno'],
  ['たかい', 'takai', 'alto / caro'],
  ['やすい', 'yasui', 'barato'],
  ['ながい', 'nagai', 'longo'],
  ['みじかい', 'mijikai', 'curto'],
  ['はやい', 'hayai', 'rápido / cedo'],
  ['おそい', 'osoi', 'lento / tarde'],
  ['おいしい', 'oishii', 'gostoso'],
  ['まずい', 'mazui', 'ruim (sabor)'],
  ['たのしい', 'tanoshii', 'divertido'],
  ['つまらない', 'tsumaranai', 'entediante'],
  ['むずかしい', 'muzukashii', 'difícil'],
  ['やさしい', 'yasashii', 'fácil / gentil'],
  ['いそがしい', 'isogashii', 'ocupado'],
  ['いい', 'ii', 'bom'],
  ['わるい', 'warui', 'mau'],
  ['すごい', 'sugoi', 'incrível'],
  ['ちかい', 'chikai', 'perto'],
  ['とおい', 'tooi', 'longe'],
  ['あまい', 'amai', 'doce'],
  ['からい', 'karai', 'picante'],
  ['おもい', 'omoi', 'pesado'],
  ['かるい', 'karui', 'leve'],
  ['ひろい', 'hiroi', 'amplo'],
  ['せまい', 'semai', 'estreito'],
  ['うれしい', 'ureshii', 'feliz'],
  ['かなしい', 'kanashii', 'triste'],
  ['おもしろい', 'omoshiroi', 'interessante'],
  ['あぶない', 'abunai', 'perigoso'],
  ['だいじ', 'daiji', 'importante'],
]

// —— Grammar points with original PT explanations (not ebook copy) ——
const GRAM_PT = {
  'cha ikenai / ja ikenai': { jp: 'ちゃいけない', tip: 'forma falada de “não pode / não deve”' },
  'da / desu': { jp: 'だ・です', tip: 'cópula: “é / são” (です é educado)' },
  dake: { jp: 'だけ', tip: 'somente / apenas' },
  darou: { jp: 'だろう', tip: 'provavelmente / acho que' },
  de: { jp: 'で', tip: 'local da ação, meio ou instrumento' },
  demo: { jp: 'でも', tip: 'mas / porém' },
  deshou: { jp: 'でしょう', tip: 'provavelmente (educado)' },
  donna: { jp: 'どんな', tip: 'que tipo de…?' },
  doushite: { jp: 'どうして', tip: 'por quê?' },
  douyatte: { jp: 'どうやって', tip: 'como / de que maneira?' },
  ga: { jp: 'が', tip: 'marca sujeito / contraste “mas”' },
  'ga arimasu': { jp: 'が あります', tip: 'existe (coisas)' },
  'ga hoshii': { jp: 'が ほしい', tip: 'quero (um objeto)' },
  'ga imasu': { jp: 'が います', tip: 'existe (pessoas/animais)' },
  'hou ga ii': { jp: 'ほうがいい', tip: 'é melhor / deveria' },
  'i-adjectives': { jp: 'い形容詞', tip: 'adjetivos que terminam em い' },
  ichiban: { jp: 'いちばん', tip: 'o mais…' },
  'issho ni': { jp: 'いっしょに', tip: 'juntos' },
  itsumo: { jp: 'いつも', tip: 'sempre' },
  'janai / dewa nai': { jp: 'じゃない', tip: 'não é (informal / educado)' },
  ka: { jp: 'か', tip: 'partícula de pergunta' },
  'ka~ka': { jp: 'か～か', tip: 'A ou B?' },
  kara: { jp: 'から', tip: 'de / desde / porque' },
  kata: { jp: 'かた', tip: 'jeito de fazer (〜かた)' },
  kedo: { jp: 'けど', tip: 'mas (falado)' },
  'keredo mo': { jp: 'けれども', tip: 'mas / embora' },
  mada: { jp: 'まだ', tip: 'ainda / ainda não' },
  'mada ~te imasen': { jp: 'まだ〜ていません', tip: 'ainda não fiz' },
  made: { jp: 'まで', tip: 'até' },
  'mae ni': { jp: 'まえに', tip: 'antes de / na frente de' },
  'masen ka': { jp: 'ませんか', tip: 'convite: “não quer…?”' },
  mashou: { jp: 'ましょう', tip: 'vamos…' },
  mashouka: { jp: 'ましょうか', tip: 'quer que eu…? / vamos?' },
  mo: { jp: 'も', tip: 'também' },
  mou: { jp: 'もう', tip: 'já / mais' },
  'na-adjectives': { jp: 'な形容詞', tip: 'adjetivos な' },
  naa: { jp: 'なあ', tip: 'ênfase / admiração (falado)' },
  naide: { jp: 'ないで', tip: 'sem fazer…' },
  'naide kudasai': { jp: 'ないでください', tip: 'por favor, não faça' },
  'naku temo ii': { jp: 'なくてもいい', tip: 'não precisa fazer' },
  nakucha: { jp: 'なくちゃ', tip: 'preciso (falado)' },
  'nakute wa ikenai': { jp: 'なくてはいけない', tip: 'é preciso / deve' },
  'nakute wa naranai': { jp: 'なくてはならない', tip: 'é preciso / deve' },
  naru: { jp: 'なる', tip: 'tornar-se' },
  ndesu: { jp: 'んです', tip: 'explica / enfatiza' },
  ne: { jp: 'ね', tip: 'né? / concorda?' },
  ni: { jp: 'に', tip: 'destino, hora, existência' },
  'ni iku': { jp: 'にいく', tip: 'ir fazer algo' },
  'ni suru': { jp: 'にする', tip: 'decidir por' },
  'ni/e': { jp: 'に／へ', tip: 'direção / destino' },
  no: { jp: 'の', tip: 'posse / ligação de nomes' },
  'no desu': { jp: 'のです', tip: 'explica / enfatiza (educado)' },
  'no ga heta': { jp: 'のが へた', tip: 'ser ruim em' },
  'no ga jouzu': { jp: 'のが じょうず', tip: 'ser bom em' },
  'no ga suki': { jp: 'のが すき', tip: 'gostar de fazer' },
  node: { jp: 'ので', tip: 'porque / já que' },
  'o / wo': { jp: 'を', tip: 'objeto direto' },
  'o kudasai': { jp: 'を ください', tip: 'por favor, me dê' },
  shikashi: { jp: 'しかし', tip: 'porém (escrito)' },
  sugiru: { jp: 'すぎる', tip: 'demais / excesso' },
  'ta koto ga aru': { jp: 'たことがある', tip: 'já fiz / já experimentei' },
  tai: { jp: 'たい', tip: 'querer fazer' },
  'tari~tari': { jp: 'たり〜たり', tip: 'fazer coisas como A e B' },
  'te aru': { jp: 'てある', tip: 'estado resultante (preparado)' },
  'te iru': { jp: 'ている', tip: 'está fazendo / estado atual' },
  'te kara': { jp: 'てから', tip: 'depois de fazer' },
  'te kudasai': { jp: 'てください', tip: 'por favor, faça' },
  'te wa ikenai': { jp: 'てはいけない', tip: 'não pode / proibido' },
  'temo ii desu': { jp: 'てもいいです', tip: 'pode / é permitido' },
  to: { jp: 'と', tip: 'e / com / citação' },
  toki: { jp: 'とき', tip: 'quando' },
  totemo: { jp: 'とても', tip: 'muito' },
  tsumori: { jp: 'つもり', tip: 'pretendo / planejo' },
  'wa - topic marker': { jp: 'は', tip: 'marca o tópico' },
  'wa ~yori... desu': { jp: 'は〜より…です', tip: 'A é mais … que B' },
  'wa dou desu ka': { jp: 'はどうですか', tip: 'que tal…? / como está…?' },
  ya: { jp: 'や', tip: 'A e B (lista incompleta)' },
  yo: { jp: 'よ', tip: 'ênfase: “viu?”' },
  'yori ~hou ga': { jp: 'より〜ほうが', tip: 'A mais que B' },
}

const gq = []
for (const g of grammar) {
  const key = g.r || ''
  const meta = GRAM_PT[key] || GRAM_PT[Object.keys(GRAM_PT).find((k) => key.includes(k)) || '']
  const jp = (meta && meta.jp) || g.jp || key
  const tip = (meta && meta.tip) || g.m || key
  // multiple choice: meaning in PT
  const wrong = ['sempre', 'nunca', 'somente ontem', 'objeto direto']
  gq.push(`${jp} significa aproximadamente:|${tip}|${wrong.filter((w) => w !== tip).slice(0, 3).join(',')}|${jp}: ${tip}`)
}

// —— Original choukai / dokkai (our sentences, not from ebooks) ——
const LQ = [
  'わたしは まいにち でんしゃで がっこうに いきます。|Todo dia vou à escola de trem.|Vou de ônibus.,Fico em casa.,Não estudo.',
  'きのう ともだちと えいがを みました。|Ontem vi um filme com um amigo.|Vou ver amanhã.,Li um livro.,Comi sozinho.',
  'この りんごは おいしいです。|Esta maçã é gostosa.|É cara.,É pequena.,Não gosto.',
  'びょういんは えきの ちかくに あります。|O hospital fica perto da estação.|É longe.,Não existe.,É uma escola.',
  'あした はれですから、こうえんに いきましょう。|Amanhã está sol, vamos ao parque.|Vamos ficar em casa.,Está chovendo.,É noite.',
  'すみません、メニューを ください。|Com licença, o cardápio por favor.|A conta.,Água.,É gostoso.',
  'もう しゅくだいを しましたか。|Você já fez a lição?|Ainda não.,Não tenho.,É difícil.',
  'まだ ひるごはんを たべていません。|Ainda não almocei.|Já comi.,Não tenho fome.,É jantar.',
  'にほんごが すこし わかります。|Entendo um pouco de japonês.|Não entendo nada.,Sou professor.,Moro no Japão.',
  'ドアを しめてください。|Por favor, feche a porta.|Abra a janela.,Sente-se.,Espere.',
  'でんわ番号を おしえてください。|Por favor, me diga o telefone.|Não ligue.,É caro.,Moro aqui.',
  'きょうは いそがしいです。|Hoje estou ocupado.|Estou livre.,Está frio.,É domingo.',
  'バスで いきましょうか。|Vamos de ônibus?|Vamos a pé.,Não vou.,É trem.',
  'かねが あまり ありません。|Não tenho muito dinheiro.|Sou rico.,Comprei tudo.,É barato.',
  'おてあらは あそこです。|O banheiro fica ali.|Aqui.,Não tem.,É a cozinha.',
  'せんせいに しつもんを します。|Vou perguntar ao professor.|Não entendo.,É teste.,Durmo.',
  'かぞくは よにんです。|Minha família tem 4 pessoas.|Somos 2.,Não tenho.,É grande.',
  'くつを ぬいでください。|Por favor, tire os sapatos.|Vista o casaco.,Entre.,Espere fora.',
]

const RQ = [
  [
    'たなかさんは かいしゃいんです。まいにち ちかてつで かいしゃに いきます。しごとが おわってから、スーパーで かいものを します。',
    'たなかさんは なにで かいしゃに いきますか。',
    'ちかてつ',
    'バス,くるま,あるいて',
  ],
  [
    'きのうは あめでした。だから、うちで ほんを よんだり、テレビを みたり しました。そとに いきませんでした。',
    'きのう そとに いきましたか。',
    'いいえ',
    'はい,たぶん,わかりません',
  ],
  [
    'この レストランの ラーメンは とても おいしいです。ねだんも やすくて、にぎやかです。どようびは 人が おおいです。',
    'どようびは どうですか。',
    '人が おおい',
    'しずか,やすみ,たかい',
  ],
  [
    'やまださんは がくせいです。まいあさ 六じに おきて、七じに うちを でます。がっこうは 九じから はじまります。',
    'がっこうは なんじから はじまりますか。',
    '九じ',
    '六じ,七じ,八じ',
  ],
  [
    'わたしの へやに つくえと いすと ベッドが あります。まどの そばに ほんだなが あります。ねこは いません。',
    'へやに ねこが いますか。',
    'いいえ',
    'はい,二ひき,そとに',
  ],
  [
    'あした ともだちの たんじょうびです。デパートで プレゼントを かいたいです。それから、レストランで ばんごはんを たべます。',
    'あした なにを しますか。',
    'プレゼントを かって、レストランで たべます',
    'がっこうに いきます,うちで ねます,しごとを します',
  ],
  [
    'えきの まえに コンビニが あります。コンビニの となりに ゆうびんきょくが あります。ぎんこうは むかいに あります。',
    'ゆうびんきょくは どこですか。',
    'コンビニの となり',
    'えきの なか,ぎんこうの うえ,とおい',
  ],
  [
    'けんさんは テニスが じょうずです。でも、うたが へたです。まいにち こうえんで れんしゅうします。',
    'けんさんは なにが じょうずですか。',
    'テニス',
    'うた,りょうり,にほんご',
  ],
]

// —— Write modules ——
mkdirSync('src/data/n5', { recursive: true })

const verbsJs = `/** Verbos N5 (escopo da prova). Glosses em PT — conteúdo próprio do app. */
export const N5_VERBS = ${JSON.stringify(
  verbs.map((v) => ({
    jp: v.masu || v.dict || v.r,
    dict: v.dict || '',
    r: v.r,
    pt: ptOf(v.m) || (v.m || '').split(';')[0],
  })),
  null,
  2,
)}

export function verbsAsLessonRows() {
  return N5_VERBS.map((v) => \`\${v.jp}|\${v.r}|\${v.pt}\`).join(';')
}
`

const nounChunkData = nounChunks.map((chunk, i) => ({
  id: i,
  t: 'Vocabulário N5 · bloco ' + (i + 1),
  rows: chunk.map((n) => ({ jp: n.jp, r: n.r, pt: n.pt })),
}))

const nounsJs =
  '/** Substantivos N5 em blocos para lições/trilha. */\n' +
  'export const N5_NOUN_CHUNKS = ' +
  JSON.stringify(nounChunkData, null, 2) +
  '\n\nexport function nounChunkRows(i) {\n' +
  '  const c = N5_NOUN_CHUNKS[i]\n' +
  "  if (!c) return ''\n" +
  "  return c.rows.map((n) => n.jp + '|' + n.r + '|' + n.pt).join(';')\n" +
  '}\n'

const adjJs = `/** Adjetivos N5 (い / な). */
export const N5_I_ADJ = ${JSON.stringify(
  iAdj.map(([jp, r, pt]) => ({ jp, r, pt })),
  null,
  2,
)}
export const N5_NA_ADJ = ${JSON.stringify(
  naAdj.map(([jp, r, pt]) => ({ jp, r, pt })),
  null,
  2,
)}

export function adjectivesAsRows() {
  return [...N5_I_ADJ, ...N5_NA_ADJ].map((a) => \`\${a.jp}|\${a.r}|\${a.pt}\`).join(';')
}
`

const gramJs = `/** Pontos de gramática N5 com explicações curtas em PT (originais do app). */
export const N5_GRAMMAR = ${JSON.stringify(
  Object.entries(GRAM_PT).map(([r, v]) => ({ r, jp: v.jp, tip: v.tip })),
  null,
  2,
)}

export const N5_GRAMMAR_QUIZ = ${JSON.stringify(gq, null, 2)}
`

const listenJs = `/** 聴解 choukai — frases originais do app para treino de audição. */
export const N5_CHOUKAI = ${JSON.stringify(LQ, null, 2)}
`

const readJs = `/** 読解 dokkai — textos curtos originais do app. */
export const N5_DOKKAI = ${JSON.stringify(RQ, null, 2)}
`

const catsJs = `/** Categorias de estudo N5 (estilo prova / Kanji Study). */
export const N5_CATEGORIES = [
  { id: 'goi', jp: '語彙', pt: 'Vocabulário', ico: '📖', d: 'Substantivos, verbos e adjetivos' },
  { id: 'bunpou', jp: '文法', pt: 'Gramática', ico: '📐', d: 'Partículas e estruturas N5' },
  { id: 'choukai', jp: '聴解', pt: 'Audição', ico: '👂', d: 'Ouvir e entender' },
  { id: 'dokkai', jp: '読解', pt: 'Leitura', ico: '📰', d: 'Textos curtos' },
  { id: 'kanji', jp: '漢字', pt: 'Kanji', ico: '漢', d: 'Leituras e significados' },
  { id: 'kaku', jp: '書く', pt: 'Escrita', ico: '✍', d: 'Traços de kana e kanji' },
]
`

const indexJs = `export { N5_CATEGORIES } from './categories.js'
export { N5_VERBS, verbsAsLessonRows } from './verbs.js'
export { N5_NOUN_CHUNKS, nounChunkRows } from './nouns.js'
export { N5_I_ADJ, N5_NA_ADJ, adjectivesAsRows } from './adjectives.js'
export { N5_GRAMMAR, N5_GRAMMAR_QUIZ } from './grammar.js'
export { N5_CHOUKAI } from './choukai.js'
export { N5_DOKKAI } from './dokkai.js'
`

writeFileSync('src/data/n5/verbs.js', verbsJs)
writeFileSync('src/data/n5/nouns.js', nounsJs)
writeFileSync('src/data/n5/adjectives.js', adjJs)
writeFileSync('src/data/n5/grammar.js', gramJs)
writeFileSync('src/data/n5/choukai.js', listenJs)
writeFileSync('src/data/n5/dokkai.js', readJs)
writeFileSync('src/data/n5/categories.js', catsJs)
writeFileSync('src/data/n5/index.js', indexJs)

console.log({
  verbs: verbs.length,
  nouns: nounClean.length,
  nounChunks: nounChunks.length,
  grammarQuiz: gq.length,
  choukai: LQ.length,
  dokkai: RQ.length,
})
