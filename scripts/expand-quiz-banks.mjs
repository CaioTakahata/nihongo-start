import { writeFileSync } from 'fs'

const PQ = [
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

const GQ = [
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

const LQ = [
  'わたしは がくせいです。|Eu sou estudante.|Eu sou professor.,Você é estudante.,Eu sou brasileiro.',
  'きのう ともだちと えいがを みました。|Ontem vi um filme com um amigo.|Hoje vou ver um filme.,Ontem comi com um amigo.,Vi um amigo no cinema hoje.',
  'まいあさ ７じに おきます。|Acordo todo dia às 7h.|Durmo às 7h.,Acordo às 9h.,Saio às 7h.',
  'この りんごは ひとつ ひゃくえんです。|Esta maçã custa 100 ienes cada.|Esta maçã é grande.,Custa mil ienes.,Comprei duas maçãs.',
  'にほんごは むずかしいですが、おもしろいです。|Japonês é difícil, mas interessante.|Japonês é fácil.,Japonês é chato.,Não gosto de japonês.',
  'つくえの うえに ほんが にさつ あります。|Há 2 livros em cima da mesa.|Há 2 gatos na mesa.,O livro está embaixo.,Não há livros.',
  'えきは どこですか。|Onde fica a estação?|Que horas é o trem?,Quanto custa?,O que é isso?',
  'あした がっこうに いきません。|Amanhã não vou à escola.|Amanhã vou à escola.,Ontem não fui à escola.,Hoje não vou à escola.',
  'これは わたしの かばんです。|Esta é a minha bolsa.|Aquela é a bolsa.,É a bolsa dele.,Não é minha.',
  'いま さんじです。|Agora são 3 horas.|São 5 horas.,É segunda.,É de manhã.',
  'きょうは あついです。|Hoje está quente.|Ontem esteve frio.,Está frio.,Está chovendo.',
  'ともだちと ごはんを たべます。|Como com um amigo.|Como sozinho.,Bebo água.,Vou à escola.',
  'びょういんは みぎに あります。|O hospital fica à direita.|Fica à esquerda.,É longe.,Não há hospital.',
  'この シャツは たかいです。|Esta camisa é cara.|É barata.,É pequena.,É nova.',
  'まいにち でんしゃで かいしゃに いきます。|Todo dia vou à empresa de trem.|Vou de ônibus.,Não trabalho.,Fico em casa.',
  'あめが ふっていますから、うちに います。|Como está chovendo, fico em casa.|Vou sair.,Está sol.,Vou à escola.',
  'メニューを ください。|Por favor, o cardápio.|A conta, por favor.,Água, por favor.,É gostoso.',
  'しゅくだいを わすれました。|Esqueci a lição de casa.|Fiz a lição.,Não tenho aula.,Estudei bem.',
]

const RQ = [
  [
    'わたしの なまえは マリアです。ブラジルじんです。にほんごの がくせいです。まいにち にほんごを べんきょうします。',
    'マリアさんは どこの ひとですか。',
    'ブラジルじん',
    'にほんじん,ちゅうごくじん,アメリカじん',
  ],
  [
    'わたしの なまえは マリアです。ブラジルじんです。にほんごの がくせいです。まいにち にほんごを べんきょうします。',
    'マリアさんは まいにち なにを しますか。',
    'にほんごを べんきょうします',
    'えいがを みます,しごとを します,りょうりを つくります',
  ],
  [
    'きのうは にちようびでした。ともだちと デパートに いきました。ふくを かいました。そして、レストランで ひるごはんを たべました。',
    'きのう だれと デパートに いきましたか。',
    'ともだち',
    'かぞく,せんせい,ひとり',
  ],
  [
    'きのうは にちようびでした。ともだちと デパートに いきました。ふくを かいました。そして、レストランで ひるごはんを たべました。',
    'デパートで なにを かいましたか。',
    'ふく',
    'ほん,くつ,ごはん',
  ],
  [
    'わたしの いえは えきの ちかくに あります。いえの まえに こうえんが あります。こうえんに おおきい きが あります。',
    'いえの まえに なにが ありますか。',
    'こうえん',
    'えき,がっこう,びょういん',
  ],
  [
    'にちようびは あめでした。だから、うちで ほんを よみました。',
    'どうして うちで ほんを よみましたか。',
    'あめだったからです',
    'ひまだったからです,さむかったからです,ともだちが きたからです',
  ],
  [
    'まいあさ ７じに おきます。シャワーを あびて、パンを たべます。８じに うちを でます。',
    'なんじに うちを でますか。',
    '８じ',
    '７じ,９じ,６じ',
  ],
  [
    'たなかさんは かいしゃいんです。まいにち でんしゃで かいしゃに いきます。しごとが おわってから、うちへ かえります。',
    'たなかさんは なにで かいしゃに いきますか。',
    'でんしゃ',
    'バス,くるま,じてんしゃ',
  ],
  [
    'きょうは はれです。あついですから、みずを たくさん のみます。こうえんで さんぽを したいです。',
    'きょうの てんきは どうですか。',
    'はれ',
    'あめ,くもり,ゆき',
  ],
  [
    'スーパーで やさいと にくを かいました。それから、うちで ばんごはんを つくりました。',
    'スーパーで なにを かいましたか。',
    'やさいと にく',
    'パンと ミルク,ふく,ほん',
  ],
  [
    'みぎに ぎんこうが あります。ぎんこうの となりに ゆうびんきょくが あります。まっすぐ いってください。',
    'ぎんこうの となりに なにが ありますか。',
    'ゆうびんきょく',
    'びょういん,がっこう,えき',
  ],
]

const out = `export const PQ = ${JSON.stringify(PQ, null, 2)};

export const GQ = ${JSON.stringify(GQ, null, 2)};

export const LQ = ${JSON.stringify(LQ, null, 2)};

export const P1 = "わたしの なまえは マリアです。ブラジルじんです。にほんごの がくせいです。まいにち にほんごを べんきょうします。";
export const P2 = "きのうは にちようびでした。ともだちと デパートに いきました。ふくを かいました。そして、レストランで ひるごはんを たべました。";
export const P3 = "わたしの いえは えきの ちかくに あります。いえの まえに こうえんが あります。こうえんに おおきい きが あります。";
export const P4 = "にちようびは あめでした。だから、うちで ほんを よみました。";
export const P5 = "まいあさ ７じに おきます。シャワーを あびて、パンを たべます。８じに うちを でます。";

export const RQ = ${JSON.stringify(RQ, null, 2)};
`

writeFileSync('src/data/quiz-banks.js', out)
console.log('quiz banks', { PQ: PQ.length, GQ: GQ.length, LQ: LQ.length, RQ: RQ.length })
