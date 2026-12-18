/**
 * Append N5 pack lessons + trail phases and rewrite quiz-banks merge.
 * Glosses/explanations are app-owned PT content.
 */
import { readFileSync, writeFileSync } from 'fs'
import { pathToFileURL } from 'url'

const { N5_VERBS } = await import(pathToFileURL('src/data/n5/verbs.js').href)
const { N5_NOUN_CHUNKS } = await import(pathToFileURL('src/data/n5/nouns.js').href)
const { N5_I_ADJ, N5_NA_ADJ } = await import(pathToFileURL('src/data/n5/adjectives.js').href)
const { N5_GRAMMAR_QUIZ } = await import(pathToFileURL('src/data/n5/grammar.js').href)
const { N5_CHOUKAI } = await import(pathToFileURL('src/data/n5/choukai.js').href)
const { N5_DOKKAI } = await import(pathToFileURL('src/data/n5/dokkai.js').href)

function rowsOf(list) {
  return list.map((x) => `${x.jp}|${x.r}|${x.pt}`).join(';')
}

// —— Expand lessons ——
const lessonsSrc = readFileSync('src/data/lessons-n5.js', 'utf8')
if (!lessonsSrc.includes('Verbos N5 (pacote completo')) {
  const half = Math.ceil(N5_VERBS.length / 2)
  const extra = []
  extra.push({
    t: 'Verbos N5 (pacote A)',
    b: '<p>Verbos de alta frequência do N5 na forma <b>ます</b>. Ouça, repita e use em frases curtas. Conteúdo organizado para a prova — glosses em português do app.</p>',
    v: rowsOf(N5_VERBS.slice(0, half)),
  })
  extra.push({
    t: 'Verbos N5 (pacote B)',
    b: '<p>Continue o pacote de verbos N5. Foque em contraste: <b>ます / ません / ました</b>.</p>',
    v: rowsOf(N5_VERBS.slice(half)),
  })
  extra.push({
    t: 'Adjetivos N5 (い e な)',
    b: '<p>Adjetivos <b>い</b> e <b>な</b> do N5. Lembre: い muda (〜くない / 〜かった); な usa な antes do substantivo.</p>',
    v: rowsOf([...N5_I_ADJ, ...N5_NA_ADJ]),
  })
  for (const chunk of N5_NOUN_CHUNKS) {
    extra.push({
      t: chunk.t,
      b: '<p>Bloco de substantivos do escopo N5. Revise em voz alta e depois treine na trilha / exercícios.</p>',
      v: chunk.rows.map((n) => `${n.jp}|${n.r}|${n.pt}`).join(';'),
    })
  }
  const patched = lessonsSrc.replace(/\];\s*$/, ',\n' + JSON.stringify(extra, null, 2).slice(1) + '\n')
  // JSON.stringify(extra) is [{...}] — we need , {...}, {...} before ];
  const inner = JSON.stringify(extra, null, 2)
    .replace(/^\[\s*/, '')
    .replace(/\s*\]\s*$/, '')
  const out = lessonsSrc.replace(/\];\s*$/, ',\n' + inner + '\n];\n')
  writeFileSync('src/data/lessons-n5.js', out)
  console.log('lessons appended', extra.length)
} else {
  console.log('lessons already expanded')
}

// Count lessons
const { LS } = await import(pathToFileURL('src/data/lessons-n5.js').href + '?t=' + Date.now())
const nLessons = LS.length
const verbA = 40
const verbB = 41
const adj = 42
const noun0 = 43
const nounEnd = noun0 + N5_NOUN_CHUNKS.length // exclusive
console.log({ nLessons, verbA, verbB, adj, noun0, nounEnd })

// —— quiz banks ——
const basePQ = [
  'わたし＿ ほんです。|の|の indica posse: わたしの ほん = meu livro',
  'ごはん＿ たべます。|を|を marca o objeto direto',
  'がっこう＿ いきます。|に|に indica o destino',
  'いえ＿ ごはんを たべます。|で|で indica o local da ação',
  'ともだち＿ えいがを みます。|と|と = com (ou e)',
  'わたし＿ がくせいです。(eu também)|も|も = também',
  'これ＿ なんですか。|は|は marca o tópico da frase',
  'つくえの うえ＿ ほんが あります。|に|existência de um lugar usa に',
  'バス＿ いきます。|で|で indica o meio de transporte',
  '８じ＿ おきます。|に|hora exata usa に',
  'みず＿ のみます。|を|を marca o objeto direto',
  'ねこ＿ すきです。|が|すき usa が para o que se gosta',
  '９じ＿ ５じまで はたらきます。|から|から = a partir de / de',
  'あした ともだち＿ あいます。|に|あいます usa に para a pessoa',
  'ほん＿ よみます。|を|objeto direto com を',
  'うち＿ べんきょうします。|で|local da ação com で',
  'せんせい＿ ききます。|に|perguntar a alguém usa に',
  'きょう＿ あついです。|は|tópico do dia com は',
  'えき＿ ちかくに あります。|の|の liga substantivos: えきの ちかく',
  'にほんご＿ わかります。|が|わかります usa が',
  'デパート＿ ふくを かいました。|で|local da compra com で',
  'うち＿ でます。|を|sair de um lugar usa を',
  'としょかん＿ ほんが あります。|に|existência no lugar com に',
  'ともだち＿ でんわを します。|に|ligar para alguém usa に',
]

const baseGQ = [
  'O negativo educado de たべます é?|たべません|たべない,たべました,たべませんでした|ます vira ません',
  'O passado educado de のみます é?|のみました|のみません,のんで,のみます|ます vira ました',
  'きのう がっこうに ＿。|いきました|いきます,いきません,いって|ontem pede o passado ました',
  'Forma て de かく:|かいて|かって,かんで,かきて|く vira いて',
  'Forma て de のむ:|のんで|のって,のいて,のみて|む vira んで',
  'Forma て de みる (grupo 2):|みて|みって,みいて,みるて|grupo 2: る vira て',
  'Forma ない de たべる:|たべない|たべらない,たべるない,たべなる|grupo 2: る vira ない',
  'Negativo de おおきい:|おおきくない|おおきいない,おおきいじゃない,おおきでない|い vira くない',
  'しずか＿ まち (cidade tranquila)|しずかな|しずかい,しずかの,しずかで|adjetivo な usa な antes de substantivo',
  'きのうは さむ＿ です。|かった|い,くない,だった|adjetivo い no passado: い vira かった',
  '3 pessoas se diz:|さんにん|さんひと,みっつ,さんこ|pessoas: ひとり, ふたり, さんにん',
  'Julho se diz:|しちがつ|ななつき,しがつ,ななかつ|7 no mês é しち',
  'つくえの した significa:|embaixo da mesa|em cima da mesa,atrás da mesa,ao lado da mesa|した = embaixo',
  'ふたり significa:|2 pessoas|2 coisas,2 folhas,2 anos|contador de pessoas',
  'いっしょに いきませんか。significa:|Quer ir junto?|Eu não fui junto,Não vou sozinho,Você foi?|ませんか = convite',
  'ねこが ＿。|います|あります,いきます,みます|animais usam います',
  'きょうは なんようびですか。significa:|Que dia da semana é hoje?|Que horas são?,Que dia do mês?,Onde é hoje?|なんようび = que dia da semana',
  'Forma て de いく:|いって|いいて,いんで,いくて|いく é irregular: いって',
  'たべたいです。significa:|Quero comer.|Comi.,Não como.,Vamos comer.|たい = querer fazer',
  'ほんを よんでください。significa:|Por favor, leia o livro.|Não leia.,Já li.,Vou comprar.|てください = pedido educado',
  'Negativo de しずかです:|しずかでは ありません|しずくない,しずかない,しずかません|adjetivo な no negativo educado',
  'もう ごはんを たべましたか。もう significa:|já|ainda,também,só|もう = já',
  'まだ です。まだ significa:|ainda|já,só,muito|まだ = ainda',
  'A は B より おおきいです。significa:|A é maior que B|A e B são iguais,B é maior,A é pequeno|より = do que',
  'くじから ごじまで。significa:|Das 9h às 5h|Só às 9h,Até as 9h,Depois das 5h|から…まで = de…até',
  'ほんが ほしいです。significa:|Quero um livro.|Quero ler.,Comprei um livro.,Não tenho livro.|ほしい = querer um objeto',
  'にほんごが できます。significa:|Sei / consigo japonês.|Estudo japonês.,Gosto de japonês.,Vou ao Japão.|できます = conseguir',
  '雨が ふっています。significa:|Está chovendo.|Choveu ontem.,Vai chover.,Não chove.|ています = em progresso',
]

const quizOut = `import { N5_CHOUKAI } from './n5/choukai.js'
import { N5_DOKKAI } from './n5/dokkai.js'
import { N5_GRAMMAR_QUIZ } from './n5/grammar.js'

export const PQ = ${JSON.stringify(basePQ, null, 2)};

export const GQ = ${JSON.stringify([...baseGQ, ...N5_GRAMMAR_QUIZ], null, 2)};

export const LQ = [
  ...N5_CHOUKAI,
];

export const P1 = "わたしの なまえは マリアです。ブラジルじんです。にほんごの がくせいです。まいにち にほんごを べんきょうします。";
export const P2 = "きのうは にちようびでした。ともだちと デパートに いきました。ふくを かいました。そして、レストランで ひるごはんを たべました。";
export const P3 = "わたしの いえは えきの ちかくに あります。いえの まえに こうえんが あります。こうえんに おおきい きが あります。";
export const P4 = "にちようびは あめでした。だから、うちで ほんを よみました。";
export const P5 = "まいあさ ７じに おきます。シャワーを あびて、パンを たべます。８じに うちを でます。";

export const RQ = [
  ...N5_DOKKAI,
];
`
writeFileSync('src/data/quiz-banks.js', quizOut)

// —— Append trail phases ——
const phasesPath = 'src/data/phases-n5.js'
let ph = readFileSync(phasesPath, 'utf8')
if (!ph.includes('聴解 Choukai')) {
  const gEnd = baseGQ.length + N5_GRAMMAR_QUIZ.length
  const add = `
  // —— Pacotes N5 (goi / bunpou / choukai / dokkai) ——
  { t: '語彙 · Verbos N5 A', e: '動', d: 'Pacote de verbos (1)', v: [${verbA}, ${verbB}], m: 'vvvvvvlllsss' },
  { t: '語彙 · Verbos N5 B', e: '詞', d: 'Pacote de verbos (2)', v: [${verbB}, ${verbB + 1}], m: 'vvvvvvlllsss' },
  { t: '語彙 · Adjetivos N5', e: '形', d: 'い e な', v: [${adj}, ${adj + 1}], m: 'vvvvvvlllsss' },
  { t: '語彙 · Substantivos 1–4', e: '名', d: 'Blocos de palavras N5', v: [${noun0}, ${noun0 + 4}], m: 'vvvvvvvvlllssss' },
  { t: '語彙 · Substantivos 5–8', e: '名', d: 'Blocos de palavras N5', v: [${noun0 + 4}, ${noun0 + 8}], m: 'vvvvvvvvlllssss' },
  { t: '語彙 · Substantivos 9–12', e: '名', d: 'Blocos de palavras N5', v: [${noun0 + 8}, ${noun0 + 12}], m: 'vvvvvvvvlllssss' },
  { t: '語彙 · Substantivos 13–16', e: '名', d: 'Blocos de palavras N5', v: [${noun0 + 12}, ${nounEnd}], m: 'vvvvvvvvlllssss' },
  { t: '文法 Bunpou reforço total', e: '文', d: 'Pontos gramaticais N5', v: [8, 20], p: [0, 24], g: [0, ${gEnd}], m: 'ggggggppppvvssrr' },
  { t: '聴解 Choukai 1', e: '聴', d: 'Audição — frases do dia a dia', v: [5, 36], m: 'ssssssssss' },
  { t: '聴解 Choukai 2', e: '解', d: 'Audição — mais frases', v: [20, ${nounEnd}], m: 'ssssssssssll' },
  { t: '読解 Dokkai 1', e: '読', d: 'Leitura — textos curtos', v: [5, 36], m: 'rrrrrrrr' },
  { t: '読解 Dokkai 2', e: '解', d: 'Leitura + vocabulário', v: [20, ${nounEnd}], m: 'rrrrrrvvss' },
  { t: 'Simulado JLPT N5 (áreas)', e: 'JLPT', d: '語彙・文法・聴解・読解・漢字', v: [0, ${Math.min(nLessons, nounEnd)}], p: [0, 24], g: [0, ${gEnd}], m: 'vvvvllllssssrrppggggkk' },
`
  ph = ph.replace(/\n\]\s*$/, ',\n' + add + ']\n')
  writeFileSync(phasesPath, ph)
  console.log('phases appended')
} else {
  console.log('phases already have choukai')
}

writeFileSync(
  'scripts/n5-lesson-index.json',
  JSON.stringify({ nLessons, verbA, verbB, adj, noun0, nounEnd, kanji: [36, 39] }, null, 2),
)
console.log('ok')
