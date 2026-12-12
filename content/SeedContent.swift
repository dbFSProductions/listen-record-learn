import Foundation

/// Starter decks in Central (Barcelona) Catalan, built around cafés, work and
/// castells rather than a textbook's idea of a life.
///
/// `focusNote` names the specific sound each phrase drills. The recurring theme
/// is vowel reduction: in Central Catalan unstressed `a` and `e` both collapse
/// to a neutral schwa (ə), and unstressed `o` rises to `u`. Getting that wrong
/// is the single loudest tell that someone is reading Catalan as if it were
/// Spanish.
enum SeedContent {

    static var catalanStarterDecks: [Phrase] {
        sounds + greetings + cafe + tapes + market + work
            + castells + segon + pinya + arribada + ordres
            + catalanWords + intercanvi + nadal
    }

    /// Spanish, and the only seed content that isn't Catalan. Six decks that
    /// teach the past by its *shape* rather than by its conjugation tables —
    /// see the `pastLine` comment below for the argument. They carry
    /// `language: .spanish`, which is what files them in the Spanish library.
    ///
    /// `catalanPastDecks` says the same forty-eight sentences in Catalan and
    /// is declared with the rest of the Catalan content; the two sets are meant
    /// to stay sentence-for-sentence in step, so a card added to one wants a
    /// twin in the other.
    static var spanishPastDecks: [Phrase] {
        pastLine + pastDot + pastMixed
            + pastPerfectDeck + presentPerfectDeck + pastMixedAll
    }

    /// The rest of the grammar: ahead of now (the future and the conditional,
    /// which the gate asks about together — will, would, or already fixed) and
    /// the mood (the subjunctive, asked as fact, wish, doubt, or not yet).
    /// Same design as the past decks: the two languages say the same sixty-four
    /// sentences, the shape is what each card is *about*, and every deck
    /// carries an odd card or two so its name never answers the question.
    static var catalanGrammarDecks: [Phrase] {
        catalanFutureTomorrow + catalanFutureFixed
            + catalanConditionalSoft + catalanConditionalIf
            + catalanSubjunctiveWish + catalanSubjunctiveDoubt
            + catalanSubjunctiveNotYet + catalanSubjunctiveAll
            + pronounsHiEn + pronounsHoEl + pronounsLiEl + pronounsAll
            + quantLike + quantAmounts + quantAll
    }

    static var spanishGrammarDecks: [Phrase] {
        futureTomorrow + futureFixed
            + conditionalSoft + conditionalIf
            + subjunctiveWish + subjunctiveDoubt
            + subjunctiveNotYet + subjunctiveAll
    }

    static var allStarterDecks: [Phrase] {
        catalanStarterDecks + catalanPastDecks + catalanGrammarDecks
            + spanishPastDecks + spanishGrammarDecks
    }

    // MARK: - Sounds

    static let sounds: [Phrase] = [
        Phrase(
            text: "Setze jutges d'un jutjat mengen fetge d'un penjat.",
            translation: "Sixteen judges of a court eat the liver of a hanged man. (The classic Catalan tongue twister.)",
            deck: "Sounds",
            focusNote: "The whole point is the voiced 'j' / 'tj' — like the 's' in English 'measure', never the Spanish jota."
        ),
        Phrase(
            text: "Pa amb tomàquet",
            translation: "Bread with tomato",
            deck: "Sounds",
            focusNote: "Both unstressed a's are schwa: 'pə əm tuˈmakət'. The final -et is 'ət', not 'et'."
        ),
        Phrase(
            text: "Aquesta setmana",
            translation: "This week",
            deck: "Sounds",
            focusNote: "Six vowels, four of them schwa: 'əˈkɛstə səˈmanə'. Only the stressed ones keep their colour."
        ),
        Phrase(
            text: "Vull anar a Girona.",
            translation: "I want to go to Girona.",
            deck: "Sounds",
            focusNote: "'ll' is a palatal l (like 'million'), not a Spanish 'y'. Girona starts soft, like 'measure'."
        ),
        Phrase(
            text: "Vint-i-vuit ampolles",
            translation: "Twenty-eight bottles",
            deck: "Sounds",
            focusNote: "Catalan keeps final consonants Spanish would soften. Say the 't' in vuit."
        ),
        Phrase(
            text: "La Marta menja peix els dilluns.",
            translation: "Marta eats fish on Mondays.",
            deck: "Sounds",
            focusNote: "'La Marta' with the article before a name — very Catalan. Final -a of Marta is schwa."
        ),
    ]

    // MARK: - Every day

    /// The porter, the neighbours, the person behind every counter. Ported
    /// from the sister app Deb-o-lingo's Spanish course and rewritten for
    /// Catalan — the phrases are the same day, the focusNotes are not.
    static let greetings: [Phrase] = [
        Phrase(
            text: "Bon dia.",
            translation: "Good morning.",
            deck: "Salutacions",
            focusNote: "Two words, one breath: 'bun DI-ə'. The unstressed o of 'bon' rises to u and the final -a of 'dia' is schwa."
        ),
        Phrase(
            text: "Bona tarda.",
            translation: "Good afternoon.",
            deck: "Salutacions",
            focusNote: "'BO-nə TAR-ðə'. Both final a's are schwa, and the d is soft — tongue on the teeth, nearer the 'th' of 'father' than an English d."
        ),
        Phrase(
            text: "Com està?",
            translation: "How are you? (formal)",
            deck: "Salutacions",
            focusNote: "The 'vostè' form — right for the porter until he switches first. 'kum əs-TA': the o reduces to u, and the stressed à stays wide open."
        ),
        Phrase(
            text: "Molt bé, gràcies. I vostè?",
            translation: "Very well, thanks. And you?",
            deck: "Salutacions",
            focusNote: "'Molt bé' runs together and the t vanishes before the b: 'mol-BE'. 'Gràcies' is two syllables in speech: 'GRA-siəs'."
        ),
        Phrase(
            text: "Fins després!",
            translation: "See you later!",
            deck: "Salutacions",
            focusNote: "'fins dəs-PRES' — the e of 'des-' is unstressed so it is a schwa, and both s's are pronounced. This is how you leave anywhere."
        ),
        Phrase(
            text: "Quina calor que fa avui!",
            translation: "It's so hot today!",
            deck: "Salutacions",
            focusNote: "'Calor' is kə-LO: unstressed a to schwa, and the final r is silent in Central Catalan. Weather is most of doorman conversation."
        ),
        Phrase(
            text: "Quin fred!",
            translation: "So cold!",
            deck: "Salutacions",
            focusNote: "The final d devoices to a t: 'FRET'. Catalan says that consonant out loud where Spanish 'frío' has nothing at all."
        ),
        Phrase(
            text: "Què tal el cap de setmana?",
            translation: "How was the weekend?",
            deck: "Salutacions",
            focusNote: "'Setmana' drops its t in speech: 'səm-MA-nə', two schwas around one full a."
        ),
        Phrase(
            text: "Que tingui un bon dia.",
            translation: "Have a good day.",
            deck: "Salutacions",
            focusNote: "The polite send-off, in the vostè form. 'Tingui' is TIN-gi — the u is silent, it is only there to keep the g hard."
        ),
        Phrase(
            text: "Igualment.",
            translation: "Likewise — you too.",
            deck: "Salutacions",
            focusNote: "i-gwal-MEN, with the final t swallowed after the n. The reply when he wishes you a good day first."
        ),
        Phrase(
            text: "Moltes gràcies.",
            translation: "Thank you very much.",
            deck: "Salutacions",
            focusNote: "MOL-təs GRA-siəs. Both words end in that same unstressed -əs; neither e is a full e."
        ),
        Phrase(
            text: "De res.",
            translation: "You're welcome.",
            deck: "Salutacions",
            focusNote: "'də RES' — the e of 'de' is a schwa, the e of 'res' is stressed and open. Two tiny words, two different e's."
        ),
        Phrase(
            text: "Perdoni, no ho entenc.",
            translation: "Sorry, I don't understand.",
            deck: "Salutacions",
            focusNote: "'No ho' runs together as 'no-u'. 'Entenc' ends in the ng of English 'sing', not a hard k: ən-TENG."
        ),
        Phrase(
            text: "Pot repetir-ho, si us plau?",
            translation: "Can you repeat that, please?",
            deck: "Salutacions",
            focusNote: "'Repetir-ho' is rə-pə-TI-ru: the infinitive r goes silent and the -ho hooks on as a u. 'Si us plau' runs together."
        ),
        Phrase(
            text: "Parlo una mica de català.",
            translation: "I speak a little Catalan.",
            deck: "Salutacions",
            focusNote: "'Parlo' ends in u: PAR-lu. 'Català' is kə-tə-LA — two schwas, then one wide-open stressed a. The phrase that makes everyone patient with you."
        ),
    ]

    // MARK: - Cafés and going out

    static let cafe: [Phrase] = [
        Phrase(
            text: "Bon dia! Que em pot posar un tallat, si us plau?",
            translation: "Morning! Could you get me a cortado, please?",
            deck: "Cafès i sortir",
            focusNote: "'Tallat' is tə-LLAT — the palatal ll of 'million', then a crisp final t. 'Si us plau' runs into one word: sius-PLAU."
        ),
        Phrase(
            text: "Una canya i unes olives, gràcies.",
            translation: "A small beer and some olives, thanks.",
            deck: "Cafès i sortir",
            focusNote: "'gràcies' is two syllables in speech: 'GRA-siəs'."
        ),
        Phrase(
            text: "Que teniu menú del dia?",
            translation: "Do you have a set lunch menu?",
            deck: "Cafès i sortir",
            focusNote: "Starting a yes/no question with 'Que' is standard Catalan — keep the rising tone at the end."
        ),
        Phrase(
            text: "Per mi, l'amanida i el pollastre.",
            translation: "For me, the salad and the chicken.",
            deck: "Cafès i sortir",
            focusNote: "'l'amanida' elides into one word. 'll' in pollastre is that palatal l again."
        ),
        Phrase(
            text: "Que ens pots posar el compte, si us plau?",
            translation: "Could you bring us the bill, please?",
            deck: "Cafès i sortir",
            focusNote: "'ens' is barely there — 'əns'. Catalan weak pronouns are quick and unstressed."
        ),
        Phrase(
            text: "Està boníssim, de debò.",
            translation: "It's delicious, honestly.",
            deck: "Cafès i sortir",
            focusNote: "'de debò' — final ò is open and stressed. Let it ring."
        ),
        Phrase(
            text: "Quedem per fer un vermut diumenge?",
            translation: "Shall we meet for a vermouth on Sunday?",
            deck: "Cafès i sortir",
            focusNote: "'diumenge' is diu-MEN-jə, three syllables — the iu is one glide, not two beats — and the g is the soft j of 'measure'."
        ),
        Phrase(
            text: "Avui convido jo.",
            translation: "It's on me today.",
            deck: "Cafès i sortir",
            focusNote: "Unstressed o in 'convido' rises toward u: 'kumˈbiðu'."
        ),
        Phrase(
            text: "Un cafè amb llet, si us plau.",
            translation: "A coffee with milk, please.",
            deck: "Cafès i sortir",
            focusNote: "'Llet' opens with the palatal l of 'million', never a Spanish y. 'Amb' is barely there before a consonant: just 'əm'."
        ),
        Phrase(
            text: "Un cafè sol.",
            translation: "An espresso, black.",
            deck: "Cafès i sortir",
            focusNote: "'Sol' means the coffee comes alone. One clean o with no glide off the end, and a light forward l."
        ),
        Phrase(
            text: "Que em pot posar un descafeïnat?",
            translation: "Could I get a decaf?",
            deck: "Cafès i sortir",
            focusNote: "'Que em pot posar...?' is THE ordering formula — learn it once, order anything forever. The ï is its own syllable: dəs-kə-fə-i-NAT."
        ),
        Phrase(
            text: "Em pot cobrar, si us plau?",
            translation: "Can I pay, please?",
            deck: "Cafès i sortir",
            focusNote: "'Cobrar' loses its final r: ku-BRA. Said standing at the bar when you are ready to go."
        ),
        Phrase(
            text: "Un got d'aigua, si us plau.",
            translation: "A glass of water, please.",
            deck: "Cafès i sortir",
            focusNote: "'Got' keeps a crisp final t. 'Aigua' is AY-gwə — that last a is a schwa like every other unstressed one."
        ),
        Phrase(
            text: "Aigua amb gas... sense gas.",
            translation: "Sparkling water... still water.",
            deck: "Cafès i sortir",
            focusNote: "'Sense' is SEN-sə. You will be asked which one, every time — now you own both answers."
        ),
        Phrase(
            text: "Una copa de vi negre.",
            translation: "A glass of red wine.",
            deck: "Cafès i sortir",
            focusNote: "Red wine is 'negre', literally black, never 'vermell'. NE-grə, schwa on the end."
        ),
        Phrase(
            text: "Una copa de vi blanc... rosat.",
            translation: "A glass of white... of rosé.",
            deck: "Cafès i sortir",
            focusNote: "'Blanc' ends in a hard k sound: BLANK. Catalan pronounces that final consonant; Spanish hides it behind the -o of 'blanco'."
        ),
        Phrase(
            text: "Una copa de cava, si us plau.",
            translation: "A glass of cava, please.",
            deck: "Cafès i sortir",
            focusNote: "KA-βə — between vowels the v is a soft b in Central Catalan, and the final a is schwa. Arguably the most important sentence here."
        ),
        Phrase(
            text: "Que teniu taula per a dos?",
            translation: "Do you have a table for two?",
            deck: "Cafès i sortir",
            focusNote: "'Taula' is TAW-lə. Opening a yes/no question with 'Que' is standard Catalan — keep the tone rising at the end."
        ),
        Phrase(
            text: "Què em recomana?",
            translation: "What do you recommend?",
            deck: "Cafès i sortir",
            focusNote: "rə-ku-MA-nə: three unstressed vowels, three reductions — e to schwa, o to u, final a to schwa. Waiters love the question."
        ),
        Phrase(
            text: "Una altra, si us plau.",
            translation: "Another one, please.",
            deck: "Cafès i sortir",
            focusNote: "'Una altra' elides into 'u-NAL-trə'. 'Una altra' for a beer or a glass of wine, 'un altre' for a coffee."
        ),
    ]

    // MARK: - Tapes

    static let tapes: [Phrase] = [
        Phrase(
            text: "Unes braves, si us plau.",
            translation: "Some patatas bravas, please.",
            deck: "Tapes",
            focusNote: "'Unes' is U-nəs. The v is a b in Central Catalan: BRA-βəs, with the schwa in the ending."
        ),
        Phrase(
            text: "Una de truita.",
            translation: "One portion of tortilla.",
            deck: "Tapes",
            focusNote: "The potato omelette is 'truita' in Catalan: TRUY-tə. 'Una de...' works for anything on the board."
        ),
        Phrase(
            text: "Unes olives.",
            translation: "Some olives.",
            deck: "Tapes",
            focusNote: "u-LI-βəs — the first o is unstressed so it rises to u, the v softens to a b, and -es is schwa plus s."
        ),
        Phrase(
            text: "És per compartir.",
            translation: "It's for sharing.",
            deck: "Tapes",
            focusNote: "'És' is a clear open e. 'Compartir' drops its final r: kum-pər-TI. Four words that say you know how tapes work."
        ),
        Phrase(
            text: "De moment, res més.",
            translation: "Nothing else for now.",
            deck: "Tapes",
            focusNote: "'Moment' is mu-MEN: unstressed o to u, final t swallowed after the n. Buys you time before round two."
        ),
        Phrase(
            text: "M'ho pot posar per emportar?",
            translation: "Can you box this up for me to take away?",
            deck: "Tapes",
            focusNote: "'M'ho' is one syllable, 'mu'. 'Emportar' loses the final r: əm-pur-TA. THE sentence — worth overlearning until it is automatic."
        ),
        Phrase(
            text: "Em pot posar la resta per emportar?",
            translation: "Can I take the rest to go?",
            deck: "Tapes",
            focusNote: "'Resta' is RES-tə. For when it was too good to finish but too good to leave behind."
        ),
        Phrase(
            text: "Una caixa, si us plau.",
            translation: "A box, please.",
            deck: "Tapes",
            focusNote: "'Caixa' is KA-shə — 'ix' is the Catalan sh sound, nothing like a Spanish j."
        ),
        Phrase(
            text: "Me l'emporto.",
            translation: "I'll take it with me.",
            deck: "Tapes",
            focusNote: "It runs as one word, mə-ləm-POR-tu, with the final o a u. Also what you say in a shop once you have decided to buy the thing."
        ),
        Phrase(
            text: "Que teniu res per emportar?",
            translation: "Do you have anything to go?",
            deck: "Tapes",
            focusNote: "'Res' means 'anything' inside a question and 'nothing' in an answer. Clear open e, clear final s."
        ),
        Phrase(
            text: "Puc pagar amb targeta?",
            translation: "Can I pay by card?",
            deck: "Tapes",
            focusNote: "'Targeta' carries the voiced j of English 'measure': tər-ZHE-tə. Never the Spanish jota."
        ),
        Phrase(
            text: "Quant és?",
            translation: "How much is it?",
            deck: "Tapes",
            focusNote: "The t of 'quant' links straight onto the next word: 'kwan-TES'. For counters; at a table you ask for 'el compte' instead."
        ),
        Phrase(
            text: "Ha estat tot boníssim.",
            translation: "Everything was delicious.",
            deck: "Tapes",
            focusNote: "The h is silent and 'ha estat' runs together: 'a-əs-TAT'. The compliment every cook wants to hear."
        ),
        Phrase(
            text: "La propina està inclosa?",
            translation: "Is the tip included?",
            deck: "Tapes",
            focusNote: "pru-PI-nə — unstressed o to u again. Tipping here is small and optional, but the question earns you a smile."
        ),
        Phrase(
            text: "Adéu, fins aviat!",
            translation: "Bye — see you soon!",
            deck: "Tapes",
            focusNote: "'Adéu' stresses the é and ends in a clear w: ə-DEW. 'Aviat' is ə-βi-AT. Warmer than a plain adéu."
        ),
    ]

    // MARK: - The market

    static let market: [Phrase] = [
        Phrase(
            text: "Posi'm un quart de pernil.",
            translation: "A quarter kilo of ham, please.",
            deck: "El mercat",
            focusNote: "'Posi'm' is the counter-ordering word, the market cousin of 'em pot posar'. 'Pernil' is pər-NIL with a clear final l."
        ),
        Phrase(
            text: "Mig quilo de tomàquets.",
            translation: "Half a kilo of tomatoes.",
            deck: "El mercat",
            focusNote: "'Mig' ends in a tch sound: MITCH. 'Tomàquets' is tu-MA-kəts — the stressed à is the only full vowel in it."
        ),
        Phrase(
            text: "Em pot donar una barra de pa?",
            translation: "Can I get a baguette?",
            deck: "El mercat",
            focusNote: "'Barra' has the rolled rr, a quick drum-roll of the tongue. If it will not roll yet, a long tap passes."
        ),
        Phrase(
            text: "Una mica més, si us plau.",
            translation: "A bit more, please.",
            deck: "El mercat",
            focusNote: "'Mica' is MI-kə, 'més' has a closed é. For when they pause at the scale and look up at you."
        ),
        Phrase(
            text: "Així està bé.",
            translation: "That's fine like that.",
            deck: "El mercat",
            focusNote: "'Així' is ə-SHI — x doing the sh job again. The other answer to the scale-pause. You now control the scale."
        ),
        Phrase(
            text: "A quant va el tomàquet?",
            translation: "How much are the tomatoes (per kilo)?",
            deck: "El mercat",
            focusNote: "Prices by the kilo use 'a quant va...?'. The singular 'el tomàquet' means the produce, not one tomato."
        ),
        Phrase(
            text: "Res més, gràcies.",
            translation: "Nothing else, thanks.",
            deck: "El mercat",
            focusNote: "The answer to 'alguna cosa més?', which you will hear at every counter, every single time."
        ),
        Phrase(
            text: "Aquest, si us plau. No — aquell.",
            translation: "This one, please. No — that one.",
            deck: "El mercat",
            focusNote: "'Aquest' is ə-KET, the s silent. 'Aquell' ends in the palatal ll of 'million'. Pointing is allowed, expected and effective."
        ),
        Phrase(
            text: "M'ho pot tallar fi?",
            translation: "Can you slice it thin?",
            deck: "El mercat",
            focusNote: "'Tallar' has the palatal ll and drops its final r: tə-LLA. Essential for pernil and cheese, where thin is the whole point."
        ),
        Phrase(
            text: "Em pot donar una bossa?",
            translation: "Can I have a bag?",
            deck: "El mercat",
            focusNote: "'Bossa' is BO-sə — the double s stays sharp and unvoiced, unlike the buzzing single s of 'casa'."
        ),
        Phrase(
            text: "Està madur?",
            translation: "Is it ripe?",
            deck: "El mercat",
            focusNote: "mə-DU, soft d and a silent final r. For melons, avocados, and building trust with the fruit man."
        ),
        Phrase(
            text: "És per avui.",
            translation: "It's for eating today.",
            deck: "El mercat",
            focusNote: "'Avui' is ə-VUY, stressed on the end. Say when you will eat it and they will pick you the right one — this is the secret handshake."
        ),
        Phrase(
            text: "Quin està millor avui?",
            translation: "Which is best today?",
            deck: "El mercat",
            focusNote: "'Millor' has the palatal ll and a silent final r: mi-LLO. Vendors light up at this question."
        ),
        Phrase(
            text: "Fins dissabte.",
            translation: "See you Saturday.",
            deck: "El mercat",
            focusNote: "'Dissabte' is di-SAP-tə — the b hardens to a p before the t. Become a regular; it pays off in better tomatoes."
        ),
        Phrase(
            text: "Molt amable, gràcies!",
            translation: "Very kind of you — thanks!",
            deck: "El mercat",
            focusNote: "'Molt amable' links the t straight into the a: 'mol-tə-MA-blə'. The goodbye that makes them remember you tomorrow."
        ),
    ]

    // MARK: - Work

    static let work: [Phrase] = [
        Phrase(
            text: "Bon dia, com ha anat el cap de setmana?",
            translation: "Morning, how was your weekend?",
            deck: "Feina",
            focusNote: "'com ha anat' flows as one unit — the h is silent, the vowels link up."
        ),
        Phrase(
            text: "Tinc una reunió a les deu.",
            translation: "I have a meeting at ten.",
            deck: "Feina",
            focusNote: "'reunió' is four syllables with the stress right at the end: re-u-ni-Ó."
        ),
        Phrase(
            text: "Et passo el document aquest matí.",
            translation: "I'll send you the document this morning.",
            deck: "Feina",
            focusNote: "'Et' is a schwa — 'ət'. Don't give it a full English 'et'."
        ),
        Phrase(
            text: "Encara no ho tinc enllestit.",
            translation: "I haven't got it finished yet.",
            deck: "Feina",
            focusNote: "'ho' is just 'u'. 'enllestit' has the palatal ll in the middle."
        ),
        Phrase(
            text: "Estic fins dalt de feina.",
            translation: "I'm completely swamped with work.",
            deck: "Feina",
            focusNote: "Idiomatic — literally 'I'm up to the top of work'. Say it with feeling."
        ),
        Phrase(
            text: "Plego a les sis.",
            translation: "I finish work at six.",
            deck: "Feina",
            focusNote: "'plegar' for finishing work is very Catalan. This form is PLÈ-gu — stressed on the open è, with the final o a u."
        ),
        Phrase(
            text: "Ho deixem per la setmana vinent?",
            translation: "Shall we leave it for next week?",
            deck: "Feina",
            focusNote: "'deixem' — the 'ix' is a 'sh' sound. Rising question intonation at the end."
        ),
        Phrase(
            text: "Podem parlar-ne demà, si et va bé.",
            translation: "We can talk about it tomorrow, if that works for you.",
            deck: "Feina",
            focusNote: "'parlar-ne' — the attached pronoun keeps the stress on 'lar'."
        ),
    ]

    // MARK: - Castells

    static let castells: [Phrase] = [
        Phrase(
            text: "Força, equilibri, valor i seny.",
            translation: "Strength, balance, courage and good sense. (The castellers' motto.)",
            deck: "Castells",
            focusNote: "'seny' ends in a palatal n — like the 'ny' in canyon, and it's the whole word's character."
        ),
        Phrase(
            text: "De quina colla ets?",
            translation: "Which colla are you with?",
            deck: "Castells",
            focusNote: "'colla' has the palatal ll. Short, quick question — keep it light."
        ),
        Phrase(
            text: "Vaig a fer pinya.",
            translation: "I'm going to join the base.",
            deck: "Castells",
            focusNote: "'fer pinya' also means to pull together as a group — the metaphor everyone uses."
        ),
        Phrase(
            text: "Han descarregat el tres de vuit!",
            translation: "They completed the three-of-eight cleanly!",
            deck: "Castells",
            focusNote: "'descarregat' means dismantled successfully — the better result than merely 'carregat'."
        ),
        Phrase(
            text: "El castell ha fet llenya.",
            translation: "The tower collapsed. (Literally: it made firewood.)",
            deck: "Castells",
            focusNote: "'llenya' — palatal ll at the start and palatal ny at the end. Two of Catalan's signature sounds in one word."
        ),
        Phrase(
            text: "Em lligues la faixa, si us plau?",
            translation: "Could you tie my sash for me?",
            deck: "Castells",
            focusNote: "'lligues' starts with the palatal ll. The faixa is what supports your back and gives others a foothold."
        ),
        Phrase(
            text: "L'enxaneta ha fet l'aleta.",
            translation: "The enxaneta raised their hand at the top.",
            deck: "Castells",
            focusNote: "'enxaneta' — the 'x' is a 'sh' sound: 'ən-shə-NE-tə'."
        ),
        Phrase(
            text: "Anem a l'assaig dimarts a les vuit.",
            translation: "We're going to rehearsal on Tuesday at eight.",
            deck: "Castells",
            focusNote: "'assaig' ends in a 'tch' sound: 'ə-SATCH'."
        ),
        Phrase(
            text: "Avui hi ha diada a la plaça.",
            translation: "There's a castells event in the square today.",
            deck: "Castells",
            focusNote: "'hi ha' is just 'i a'. The ç in plaça is a plain s."
        ),
        Phrase(
            text: "Puja amb compte, eh?",
            translation: "Climb carefully, all right?",
            deck: "Castells",
            focusNote: "'Puja' has the soft j. That trailing 'eh?' is everywhere in spoken Catalan."
        ),
        Phrase(
            text: "Sóc de la Colla Castellera d'Horta.",
            translation: "I'm with the Colla Castellera d'Horta.",
            deck: "Castells",
            focusNote: "'Horta' starts with a silent h — 'ORR-tə'. 'Colla' has the palatal ll."
        ),
    ]

    // MARK: - Calling from segon
    //
    // Said upward from the tronc down to the pinya, usually over noise and the
    // gralles. These are short, loud and imperative on purpose: length is your
    // enemy up there. Commands aimed at the pinya as a group take the plural
    // (-eu) ending — estrenyeu, aguanteu, afluixeu.

    static let segon: [Phrase] = [
        Phrase(
            text: "Més a la dreta.",
            translation: "More to the right.",
            deck: "Castells · Segon",
            focusNote: "'Més' has a closed é; everything unstressed around it is schwa — 'mes ə lə DRE-tə'."
        ),
        Phrase(
            text: "Més a l'esquerra.",
            translation: "More to the left.",
            deck: "Castells · Segon",
            focusNote: "Open è and a rolled rr: 'əs-KWE-rrə'. Let the r ring or it sounds like 'esquera'."
        ),
        Phrase(
            text: "Un pèl més, només un pèl.",
            translation: "A touch more, just a touch.",
            deck: "Castells · Segon",
            focusNote: "'pèl' is an open è — wider than the é in 'més'. The two vowels in this phrase are deliberately different."
        ),
        Phrase(
            text: "Cap endavant.",
            translation: "Forward.",
            deck: "Castells · Segon",
            focusNote: "Runs together as one word: 'kap-ən-də-BAN'. The final t is barely there."
        ),
        Phrase(
            text: "Cap enrere.",
            translation: "Back.",
            deck: "Castells · Segon",
            focusNote: "'enrere' — 'ən-RE-rə'. Two r's, the first one rolled."
        ),
        Phrase(
            text: "Estrenyeu!",
            translation: "Squeeze in! (to the pinya)",
            deck: "Castells · Segon",
            focusNote: "The palatal ny, then stress right on the end: 'əs-trə-NYEU'. Shout it from the belly."
        ),
        Phrase(
            text: "Afluixeu una mica.",
            translation: "Loosen off a bit.",
            deck: "Castells · Segon",
            focusNote: "'ix' is a sh sound: 'ə-flu-SHEU'. Stress on the final syllable again."
        ),
        Phrase(
            text: "Aguanteu!",
            translation: "Hold!",
            deck: "Castells · Segon",
            focusNote: "'ə-gwən-TEU'. The gua is one quick glide, not two syllables."
        ),
        Phrase(
            text: "Més pit!",
            translation: "More chest! Push in more with your chest!",
            deck: "Castells · Pinya",
            focusNote: "Two short, stressed beats: MÉS PIT. Keep the final t in 'pit' crisp so the command cuts through the noise.",
            situation: "Inside a pinya, shouted to the person behind you when you need them to press forward more firmly with their chest.",
            usageNote: "In castells, 'donar pit' means using your chest to press into the back of the person ahead and keep the pinya compact. The clipped command is what you actually shout."
        ),
        Phrase(
            text: "Massa fort!",
            translation: "Too hard!",
            deck: "Castells · Segon",
            focusNote: "Two stressed syllables back to back. Keep it clipped — this one has to cut through noise."
        ),
        Phrase(
            text: "Prou, així està bé.",
            translation: "Enough, that's good there.",
            deck: "Castells · Segon",
            focusNote: "'així' is stressed on the í: 'ə-SHI'. The ix is a sh again."
        ),
        Phrase(
            text: "Ja estic. No et moguis.",
            translation: "I'm set. Don't move.",
            deck: "Castells · Segon",
            focusNote: "'moguis' has a hard g: 'MO-gis'. 'No et' contracts to roughly 'no-ət'."
        ),
        Phrase(
            text: "Espera, encara no.",
            translation: "Wait, not yet.",
            deck: "Castells · Segon",
            focusNote: "'encara' — 'ən-KA-rə'. Single tapped r in the middle, not rolled."
        ),
        Phrase(
            text: "Ara sí. Amunt!",
            translation: "Now. Up!",
            deck: "Castells · Segon",
            focusNote: "'Amunt' — 'ə-MUN', final t swallowed. This is the one that has to carry."
        ),
        Phrase(
            text: "Agafa'm el canell.",
            translation: "Grab my wrist.",
            deck: "Castells · Segon",
            focusNote: "'canell' ends in the palatal ll — 'kə-NELL', not 'ka-nel'."
        ),
        Phrase(
            text: "La mà una mica més amunt.",
            translation: "Hand a bit higher.",
            deck: "Castells · Segon",
            focusNote: "'mà' is a full open a — one of the few a's here that isn't a schwa."
        ),
    ]

    // MARK: - Down in the pinya
    //
    // Contrafort and laterals: what gets said around you at the base, where
    // you can't see much and everything arrives as a shouted instruction.

    static let pinya: [Phrase] = [
        Phrase(
            text: "Avui vaig de contrafort.",
            translation: "I'm going in as contrafort today.",
            deck: "Castells · Pinya",
            focusNote: "'vaig' ends in a 'tch' sound: 'batch'. 'contrafort' keeps its final t."
        ),
        Phrase(
            text: "Avui faig de lateral.",
            translation: "I'm a lateral today.",
            deck: "Castells · Pinya",
            focusNote: "'faig' rhymes with 'vaig' — same 'tch' ending."
        ),
        Phrase(
            text: "On em poso?",
            translation: "Where do I go?",
            deck: "Castells · Pinya",
            focusNote: "Four quick syllables, rising at the end: on-əm-PO-zu. The final o of 'poso' is a u."
        ),
        Phrase(
            text: "Aquí falta un contrafort.",
            translation: "We're a contrafort short here.",
            deck: "Castells · Pinya",
            focusNote: "'falta un' links into 'FAL-tə-un' — Catalan runs vowels together across words."
        ),
        Phrase(
            text: "Dona'm la mà.",
            translation: "Give me your hand.",
            deck: "Castells · Pinya",
            focusNote: "'Dona'm' — the attached pronoun keeps stress on DO. 'mà' stays open and long."
        ),
        Phrase(
            text: "Agafa't bé.",
            translation: "Get a proper grip.",
            deck: "Castells · Pinya",
            focusNote: "'bé' is a closed é. Short and firm."
        ),
        Phrase(
            text: "Feu força cap endins.",
            translation: "Push inward.",
            deck: "Castells · Pinya",
            focusNote: "The ç in 'força' is a plain s: 'FOR-sə'."
        ),
        Phrase(
            text: "Tothom a lloc.",
            translation: "Everyone in position.",
            deck: "Castells · Pinya",
            focusNote: "'Tothom' — silent h, 'tu-TOM'. 'lloc' opens with the palatal ll and ends on a hard k."
        ),
        Phrase(
            text: "Silenci, que ja toquen.",
            translation: "Quiet, the gralles are starting.",
            deck: "Castells · Pinya",
            focusNote: "'toquen' — hard k, unstressed final e is schwa: 'TO-kən'."
        ),
        Phrase(
            text: "Ja pugen.",
            translation: "They're going up.",
            deck: "Castells · Pinya",
            focusNote: "Soft j, like the s in 'measure': 'PU-jən'."
        ),
        Phrase(
            text: "Ja baixen, aguanteu!",
            translation: "They're coming down, hold!",
            deck: "Castells · Pinya",
            focusNote: "'baixen' — the ix is sh: 'BA-shən'. This is the moment the pinya must not soften."
        ),
        Phrase(
            text: "No afluixeu fins que baixin del tot.",
            translation: "Don't loosen until they're all the way down.",
            deck: "Castells · Pinya",
            focusNote: "Long one — keep it flowing rather than word by word. 'del tot' is the emphatic bit."
        ),
        Phrase(
            text: "Compte amb el cap!",
            translation: "Mind your head!",
            deck: "Castells · Pinya",
            focusNote: "'Compte' has a silent p: 'KOM-tə'. Urgent and short."
        ),
    ]

    // MARK: - Arriving at rehearsal
    //
    // The five minutes before anything gets built. All informal (tu), because
    // that's the register of a colla — nobody at an assaig is using vostè.
    //
    // Worth knowing throughout this deck: in Central Catalan the letter v is
    // pronounced the same as b. Vacances is 'bacances', veig is 'betch'.

    static let arribada: [Phrase] = [
        Phrase(
            text: "Ei, bones! Com anem?",
            translation: "Hey, hi! How's it going?",
            deck: "Castells · Arribada",
            focusNote: "'Bones' is the standard casual Catalan hello — 'BO-nəs'. Far more natural here than 'Hola'."
        ),
        Phrase(
            text: "Què tal? Com ha anat la setmana?",
            translation: "How are you? How's your week been?",
            deck: "Castells · Arribada",
            focusNote: "'Què' is an open è. 'com ha anat' runs together — silent h, the vowels link straight through."
        ),
        Phrase(
            text: "Quant de temps! Feia dies que no et veia.",
            translation: "Long time! I haven't seen you in ages.",
            deck: "Castells · Arribada",
            focusNote: "'veia' is 'BE-yə' — that v is a b. 'Quant de temps' compresses to 'kwan-də-TEMS'."
        ),
        Phrase(
            text: "Molt bé, i tu?",
            translation: "Really well, and you?",
            deck: "Castells · Arribada",
            focusNote: "'Molt' drops its t before bé: 'mol-BE'. Rising tone on 'i tu'."
        ),
        Phrase(
            text: "Anar fent, ja saps.",
            translation: "Getting by, you know how it is.",
            deck: "Castells · Arribada",
            focusNote: "The classic Catalan non-answer. 'ə-NA FEN' — final consonants swallowed, said with a shrug."
        ),
        Phrase(
            text: "Vaig tirant.",
            translation: "I'm getting along all right.",
            deck: "Castells · Arribada",
            focusNote: "'Vaig' is 'batch' — v as b, final ig as tch. Then ti-RAN, with the gerund's final t gone. Very common."
        ),
        Phrase(
            text: "Estic fet pols, molta feina aquesta setmana.",
            translation: "I'm shattered, loads of work this week.",
            deck: "Castells · Arribada",
            focusNote: "'fet pols' literally 'made dust' — properly idiomatic. 'aquesta' is 'ə-KES-tə'."
        ),
        Phrase(
            text: "Què tal les vacances?",
            translation: "How were your holidays?",
            deck: "Castells · Arribada",
            focusNote: "'vacances' begins with a b sound: 'bə-KAN-səs'. Three schwas in one word."
        ),
        Phrase(
            text: "On vau anar?",
            translation: "Where did you go?",
            deck: "Castells · Arribada",
            focusNote: "'vau' is 'bau'. Short question, clear rise at the end."
        ),
        Phrase(
            text: "Vam estar una setmana a Menorca.",
            translation: "We spent a week in Menorca.",
            deck: "Castells · Arribada",
            focusNote: "'Vam' is 'bam'. 'una setmana a' links into one run of vowels — don't chop it up."
        ),
        Phrase(
            text: "Que bé! Quina enveja.",
            translation: "Lovely! I'm jealous.",
            deck: "Castells · Arribada",
            focusNote: "'enveja' is 'əm-BE-jə' — b for the v, and a soft j like the s in 'measure'."
        ),
        Phrase(
            text: "I la família, tot bé?",
            translation: "And the family, all good?",
            deck: "Castells · Arribada",
            focusNote: "'família' is stressed on the í: 'fə-MI-li-ə'."
        ),
        Phrase(
            text: "Arribo tard? Ja heu començat?",
            translation: "Am I late? Have you started?",
            deck: "Castells · Arribada",
            focusNote: "'heu' is just 'eu' — silent h. 'començat' has the ç as a plain s."
        ),
        Phrase(
            text: "Avui som pocs, no?",
            translation: "There aren't many of us today, are there?",
            deck: "Castells · Arribada",
            focusNote: "That trailing 'no?' does the work of an English tag question. Keep it light and rising."
        ),
        Phrase(
            text: "Feia temps que no véns.",
            translation: "You haven't been in a while.",
            deck: "Castells · Arribada",
            focusNote: "'véns' has a closed é and starts with a b sound: 'BENS'."
        ),
        Phrase(
            text: "Vaig a canviar-me.",
            translation: "I'm going to get changed.",
            deck: "Castells · Arribada",
            focusNote: "'canviar-me' is 'kəm-bi-A-mə' — the v again as b, stress on the A."
        ),
        Phrase(
            text: "Has portat la faixa?",
            translation: "Did you bring your sash?",
            deck: "Castells · Arribada",
            focusNote: "'Has' is just 'əs'. 'faixa' has the sh sound: 'FA-shə'."
        ),
        Phrase(
            text: "Ens veiem la setmana que ve.",
            translation: "See you next week.",
            deck: "Castells · Arribada",
            focusNote: "'Ens veiem' is 'əns bə-YEM'. 'que ve' closes it off — again, v as b."
        ),
        Phrase(
            text: "Adéu, fins dimarts!",
            translation: "Bye, see you Tuesday!",
            deck: "Castells · Arribada",
            focusNote: "'dimarts' loses the t in speech: 'di-MARS'."
        ),
    ]

    // MARK: - Orders shouted at you
    //
    // Comprehension, not production. You will never say these — you need to
    // recognise them instantly, over noise, first time, while under load.
    //
    // Given in the plural (-eu, -a't → -eu, us) because they're aimed at the
    // whole colla. A tècnic correcting one person switches to the singular:
    // recupereu → recupera, gireu → gira, aguanteu → aguanta. Learn the plural
    // and the singular will be obvious.
    //
    // The focus notes here describe what each one sounds like *shouted at
    // speed*, which is not the same as how it looks written down.

    static let ordres: [Phrase] = [
        Phrase(
            text: "Força!",
            translation: "Push! / Strength!",
            deck: "Castells · Ordres",
            focusNote: "'FOR-sə' — the ç is a plain s. The single most-shouted word in castells."
        ),
        Phrase(
            text: "Aguanteu!",
            translation: "Hold!",
            deck: "Castells · Ordres",
            focusNote: "'ə-gwən-TEU'. Compresses to almost 'gwan-TEU' when it's yelled."
        ),
        Phrase(
            text: "Recupereu!",
            translation: "Recover your position!",
            deck: "Castells · Ordres",
            focusNote: "'rə-ku-pə-REU'. Four syllables that collapse to about two at volume — listen for the -EU ending."
        ),
        Phrase(
            text: "Colzes amunt!",
            translation: "Elbows up!",
            deck: "Castells · Ordres",
            focusNote: "'KOL-zəs ə-MUN'. The final t of amunt disappears entirely."
        ),
        Phrase(
            text: "Les mans més amunt!",
            translation: "Hands higher!",
            deck: "Castells · Ordres",
            focusNote: "Often cut to just 'Més amunt!' — recognise the short form too."
        ),
        Phrase(
            text: "Els peus més a prop del coll!",
            translation: "Feet closer to the neck!",
            deck: "Castells · Ordres",
            focusNote: "'coll' ends in the palatal ll. Frequently shortened to just 'Al coll!'"
        ),
        Phrase(
            text: "Peus endavant!",
            translation: "Feet forward!",
            deck: "Castells · Ordres",
            focusNote: "'peus ən-də-BAN'. Runs as one word — don't wait for a gap that never comes."
        ),
        Phrase(
            text: "Gireu els braços!",
            translation: "Twist your arms!",
            deck: "Castells · Ordres",
            focusNote: "Soft g like 'measure': 'ji-REU'. 'braços' has the ç as s: 'BRA-sus'."
        ),
        Phrase(
            text: "Tireu-vos enrere!",
            translation: "Lean back!",
            deck: "Castells · Ordres",
            focusNote: "'TI-reu-bus ən-RE-rə'. Often just 'Enrere!' on its own."
        ),
        Phrase(
            text: "El cap avall!",
            translation: "Head down!",
            deck: "Castells · Ordres",
            focusNote: "'avall' ends in the palatal ll: 'ə-BALL'. Note it's a b sound for that v."
        ),
        Phrase(
            text: "Braços estirats!",
            translation: "Arms straight!",
            deck: "Castells · Ordres",
            focusNote: "'BRA-sus əs-ti-RATS'. Stress lands hard on the last syllable."
        ),
        Phrase(
            text: "Esquena recta!",
            translation: "Back straight!",
            deck: "Castells · Ordres",
            focusNote: "'əs-KE-nə REK-tə'. Rolled r at the start of recta."
        ),
        Phrase(
            text: "Estrenyeu!",
            translation: "Squeeze in! / Tighten the pinya!",
            deck: "Castells · Ordres",
            focusNote: "'əs-trə-NYEU'. You'll hear this one more than almost anything else."
        ),
        Phrase(
            text: "No us mogueu!",
            translation: "Don't move!",
            deck: "Castells · Ordres",
            focusNote: "'no us mu-GEU' — hard g. Runs together into roughly 'nous-mu-GEU'."
        ),
        Phrase(
            text: "Quiets!",
            translation: "Still! / Freeze!",
            deck: "Castells · Ordres",
            focusNote: "'ki-ETS'. Two syllables, sharp. Means stop everything immediately."
        ),
        Phrase(
            text: "A lloc!",
            translation: "Into position!",
            deck: "Castells · Ordres",
            focusNote: "'ə-LLOK' — palatal ll, hard k. Very short, easy to miss in noise."
        ),
        Phrase(
            text: "Falta pinya aquí!",
            translation: "We need more people in the base here!",
            deck: "Castells · Ordres",
            focusNote: "'FAL-tə PI-nyə ə-KI'. The ny is palatal, the aquí is stressed at the end."
        ),
        Phrase(
            text: "A poc a poc!",
            translation: "Slowly!",
            deck: "Castells · Ordres",
            focusNote: "'ə-pok-ə-POK'. Said to slow a climb that's running away."
        ),
        Phrase(
            text: "Silenci!",
            translation: "Quiet!",
            deck: "Castells · Ordres",
            focusNote: "'si-LEN-si' — the final i is barely voiced. Means the castell is about to go up."
        ),
        Phrase(
            text: "Amunt!",
            translation: "Up!",
            deck: "Castells · Ordres",
            focusNote: "'ə-MUN'. The call to climb. Short, and everything follows from it."
        ),
        Phrase(
            text: "Respireu!",
            translation: "Breathe!",
            deck: "Castells · Ordres",
            focusNote: "'rəs-pi-REU'. Shouted when the pinya is tensing up and holding its breath."
        ),
    ]

    // MARK: - Catalan · the shape of the past

    /// The same six decks as the Spanish ones, saying the same forty-eight
    /// sentences. That is deliberate and not a copy-paste: the sentence is the
    /// constant, and what changes across the two libraries is the machinery
    /// the language uses to put it in the past — which is the one thing these
    /// decks exist to drill.
    ///
    /// Catalan's dot is the part worth knowing about. Everyday spoken Catalan
    /// does not say *aní* or *menjà*; it says **vaig anar**, **vaig menjar** —
    /// the auxiliary `vaig · vas · va · vam · vau · van` in front of the plain
    /// infinitive. The one-word preterite exists and is what the grammars call
    /// the *passat simple*, but it is a literary form, so a learner who drills
    /// it says sentences no one around them says. Every dot in these decks is
    /// therefore periphrastic, and the focusNotes teach the auxiliary as the
    /// sound that marks a dot the way -é and -ó do in Spanish.
    ///
    /// The line is the near-twin: -ava and -ia, against Spanish's -aba and
    /// -ía. Catalan has fewer exceptions than Spanish does — *anar* is regular
    /// here (anava, not Spanish's iba), and **ser → era** is effectively the
    /// only verb that escapes the two endings, which the cards say out loud.
    static var catalanPastDecks: [Phrase] {
        catalanPastLine + catalanPastDot + catalanPastMixed
            + catalanPastPerfect + catalanPresentPerfect + catalanPastAll
    }

    /// The imperfect: -ava and -ia, and a deck of stretches.
    static let catalanPastLine: [Phrase] = [
        Phrase(
            text: "Abans treballava des de casa.",
            translation: "I used to work from home.",
            deck: "Passat · La línia",
            focusNote: "trə-bə-LLA-və — three schwas around the one full A, and the ll is the palatal one with the tongue flat on the roof of the mouth.",
            aspect: .line,
            aspectNote: "'Abans' with no end date on it is a stretch, not an event. The -ava is the line."
        ),
        Phrase(
            text: "Estava cansat i no volia sortir.",
            translation: "I was tired and I didn't want to go out.",
            deck: "Passat · La línia",
            focusNote: "əs-TA-və and vu-LI-ə: the unstressed o of volia rises to u. 'Sortir' loses its final r — sur-TI.",
            aspect: .line,
            aspectNote: "Two states, neither with an edge. Both are lines."
        ),
        Phrase(
            text: "No m'agradava gens el cafè sol.",
            translation: "I didn't like black coffee at all.",
            deck: "Passat · La línia",
            focusNote: "ə-grə-DA-və: schwa, schwa, stress, schwa. 'Gens' opens on the soft voiced j of 'measure'.",
            usageNote: "'Un cafè sol' is what you order for a plain black coffee — 'cafè negre' is the bean, not the drink.",
            aspect: .line,
            aspectNote: "How things stood, over years. -ava, so a line."
        ),
        Phrase(
            text: "Els dissabtes anàvem al mercat.",
            translation: "On Saturdays we used to go to the market.",
            deck: "Passat · La línia",
            focusNote: "ə-NA-vəm, stressed on the -NA-. 'Mercat' ends on a hard t, and the final t is the sound these decks keep asking for.",
            aspect: .line,
            aspectNote: "'Els dissabtes' is a habit, and habits have no edges. Note that Catalan's anar is regular in the line — anàvem, where Spanish jumps to íbamos."
        ),
        Phrase(
            text: "Feia molta calor aquell dia.",
            translation: "It was very hot that day.",
            deck: "Passat · La línia",
            focusNote: "'Feia' is FÉ-ə, two syllables. 'Aquell' ends on the palatal ll — hold the tongue there, don't let it slide into a y.",
            usageNote: "Calor is feminine in Catalan, so it is molta calor — not molt.",
            aspect: .line,
            aspectNote: "Weather is scenery, and scenery is a line — even when the day it describes is one closed day. 'Feia' is the line without an -ava."
        ),
        Phrase(
            text: "Mentre cuinava, escoltava la ràdio.",
            translation: "While I was cooking, I listened to the radio.",
            deck: "Passat · La línia",
            focusNote: "cui-NA-və and əs-cul-TA-və — the unstressed o of escoltava rises to u. Two -ava endings in a row.",
            aspect: .line,
            aspectNote: "Two lines running side by side, neither of them with an edge."
        ),
        Phrase(
            text: "Ahir vaig acabar molt tard.",
            translation: "I finished very late yesterday.",
            deck: "Passat · La línia",
            focusNote: "'Vaig' is BATCH — the ig is the hard tx sound. Then ə-kə-BA: the r of acabar is silent.",
            aspect: .dot,
            aspectNote: "The odd one in this deck. Yesterday is a shut box, and Catalan says its dots with vaig plus the plain verb."
        ),
        Phrase(
            text: "El cap de setmana passat no vam sortir perquè plovia.",
            translation: "Last weekend we didn't go out because it was raining.",
            deck: "Passat · La línia",
            focusNote: "'Vam sortir' is bam-sur-TI, both r's gone. plu-VI-ə raises the o to u.",
            aspect: .both,
            aspectNote: "The rain was already running when the decision not to go out landed in it. Vam is the dot, -ia is the line."
        ),
    ]

    /// The preterite, which in spoken Catalan is `vaig` and friends in front of
    /// the plain verb. The hard cases are in on purpose — years in England and
    /// a whole night are both still dots.
    static let catalanPastDot: [Phrase] = [
        Phrase(
            text: "Ahir a la nit vaig anar a dormir molt tard.",
            translation: "I went to bed very late last night.",
            deck: "Passat · El punt",
            focusNote: "'Vaig anar' is batch-ə-NA and 'dormir' is dur-MI — both infinitives drop the final r. 'Nit' keeps its hard t.",
            aspect: .dot,
            aspectNote: "Last night is shut. One going-to-bed, one dot — and the dot is spelled vaig + the plain verb."
        ),
        Phrase(
            text: "Se'm va caure el mòbil.",
            translation: "I dropped my phone.",
            deck: "Passat · El punt",
            focusNote: "'Se'm va' runs as one lump, səm-bə. MÒ-bil has an open o and the stress on the front.",
            usageNote: "Catalan puts it as 'the phone fell on me' — the se'm is what makes it an accident rather than something you did.",
            aspect: .dot,
            aspectNote: "One instant with both ends shut."
        ),
        Phrase(
            text: "El tren va arribar amb vint minuts de retard.",
            translation: "The train arrived twenty minutes late.",
            deck: "Passat · El punt",
            focusNote: "'Va arribar' is bə-rri-BA — the rr is rolled and the final r is silent. 'Retard' ends on a hard t.",
            aspect: .dot,
            aspectNote: "The train arrives once. Twenty minutes is how late it was, not how long it took."
        ),
        Phrase(
            text: "Vaig viure molts anys a Anglaterra.",
            translation: "I lived in England for many years.",
            deck: "Passat · El punt",
            focusNote: "'Vaig viure' is batch-BIU-rə — Catalan's v is a b. 'Anglaterra' rolls its rr and ends on a schwa.",
            aspect: .dot,
            aspectNote: "Years and years, and still a dot: you left, so both ends are shut. Length is not what decides."
        ),
        Phrase(
            text: "Vam anar a Girona el cap de setmana passat.",
            translation: "We went to Girona last weekend.",
            deck: "Passat · El punt",
            focusNote: "The g of Girona is the soft voiced j, not the throaty Spanish one. 'Vam anar a' is three vowels leaning on each other: bam-ə-NA-ə.",
            aspect: .dot,
            aspectNote: "A weekend with both ends shut. One trip, one dot."
        ),
        Phrase(
            text: "Què et va dir?",
            translation: "What did he say to you?",
            deck: "Passat · El punt",
            focusNote: "'Què et' elides into one syllable, KÈT, and 'dir' loses its r — DI. Four words, three syllables.",
            aspect: .dot,
            aspectNote: "One thing said, once."
        ),
        Phrase(
            text: "No vaig poder dormir en tota la nit.",
            translation: "I couldn't sleep all night.",
            deck: "Passat · El punt",
            focusNote: "pu-DE dur-MI — two infinitives in a row and both drop their r.",
            aspect: .dot,
            aspectNote: "A whole night, and still a dot: the night is over, so the box is shut."
        ),
        Phrase(
            text: "Estava en una reunió i no ho vaig veure.",
            translation: "I was in a meeting and I didn't see it.",
            deck: "Passat · El punt",
            focusNote: "rə-u-ni-Ó ends on the stressed open o. 'No ho' is NO-u, and 'veure' ends on a schwa.",
            aspect: .both,
            aspectNote: "The meeting was running — the line — and the not-seeing is the dot inside it."
        ),
    ]

    /// The three-way test, and the deck that matters most: nothing in the name
    /// tells you the answer.
    static let catalanPastMixed: [Phrase] = [
        Phrase(
            text: "M'estava dutxant quan va sonar el timbre.",
            translation: "I was in the shower when the doorbell rang.",
            deck: "Passat · Punt o línia",
            focusNote: "du-TXANT has the hard tx of 'match'. 'Timbre' ends on a schwa — TIM-brə.",
            aspect: .both,
            aspectNote: "The shower is the line and the bell is the dot cutting across it. This is the past continuous case."
        ),
        Phrase(
            text: "T'anava a trucar, però em vaig adormir.",
            translation: "I was going to call you, but I fell asleep.",
            deck: "Passat · Punt o línia",
            focusNote: "tə-NA-və leans the t' onto the a. 'Trucar' and 'adormir' both end on a silent r.",
            aspect: .both,
            aspectNote: "The intention was running when sleep cut it off. Catalan's anar is regular in the line — anava, where Spanish has iba."
        ),
        Phrase(
            text: "Ahir va ploure tot el dia.",
            translation: "It rained all day yesterday.",
            deck: "Passat · Punt o línia",
            focusNote: "'Va ploure' is bə-PLOU-rə — the ou is one glide and the final e a schwa. 'Tot el' runs together as TO-təl.",
            aspect: .dot,
            aspectNote: "All day, and a dot: yesterday is a closed box, so what happened inside it is closed too. Where Spanish stretches into estuvo lloviendo, Catalan just says va ploure."
        ),
        Phrase(
            text: "Quan vam arribar, no hi havia ningú.",
            translation: "When we arrived, there was nobody there.",
            deck: "Passat · Punt o línia",
            focusNote: "'Hi havia' is i-ə-VI-ə — the h is silent and everything unstressed is a schwa. 'Ningú' is stressed on the end.",
            usageNote: "Worth keeping apart: 'hi havia' is haver's own imperfect, the line; 'havia arribat' would be the pluperfect.",
            aspect: .both,
            aspectNote: "Arriving is the dot; the empty room was already the case, so it is the line."
        ),
        Phrase(
            text: "De petit no menjava verdura.",
            translation: "As a child I didn't eat vegetables.",
            deck: "Passat · Punt o línia",
            focusNote: "mən-JA-və opens on the soft voiced j. 'Verdura' and 'petit' both end the way they look — a schwa and a hard t.",
            aspect: .line,
            aspectNote: "A childhood-long state of affairs. No edges, so a line."
        ),
        Phrase(
            text: "La vaig conèixer fa deu anys.",
            translation: "I met her ten years ago.",
            deck: "Passat · Punt o línia",
            focusNote: "cu-NE-shə: the ix is a sh and the final r goes. 'Deu anys' links the u straight into the a.",
            aspect: .dot,
            aspectNote: "Meeting someone happens once. Ten years ago is a shut box."
        ),
        Phrase(
            text: "Abans quedàvem aquí cada divendres.",
            translation: "We used to meet here every Friday.",
            deck: "Passat · Punt o línia",
            focusNote: "kə-DA-vəm, stress on the à. 'Divendres' ends on a schwa plus s.",
            aspect: .line,
            aspectNote: "'Cada divendres' is a habit, and a habit is a line however long ago it stopped."
        ),
        Phrase(
            text: "Aquell estiu vaig tocar en un grup.",
            translation: "That summer I played in a band.",
            deck: "Passat · Punt o línia",
            focusNote: "'Vaig tocar' is batch-tu-KA — the o rises to u and the final r is silent. 'Grup' ends on a hard p.",
            aspect: .dot,
            aspectNote: "A whole summer, and a dot: 'aquell estiu' puts a box round it. Length is not what decides."
        ),
    ]

    /// The pluperfect: `havia` and friends plus the participle. Catalan's
    /// participles end -at, -ut and -it where Spanish has -ado and -ido, and
    /// that is most of what there is to learn here.
    static let catalanPastPerfect: [Phrase] = [
        Phrase(
            text: "Quan vaig arribar, ja se n'havien anat.",
            translation: "When I arrived, they had already left.",
            deck: "Passat · Abans d'allò",
            focusNote: "'Se n'havien' is one run of schwas — sə-nə-VI-ən — with the h silent, as it always is.",
            aspect: .pastPerfect,
            aspectNote: "Their leaving was over before you got there. Your arrival is the moment; the leaving sits behind it."
        ),
        Phrase(
            text: "No vaig poder entrar perquè havia perdut les claus.",
            translation: "I couldn't get in because I had lost my keys.",
            deck: "Passat · Abans d'allò",
            focusNote: "ə-VI-ə pər-DUT ends on a hard t. 'Claus' finishes with the u gliding into the s.",
            aspect: .pastPerfect,
            aspectNote: "Losing them came first, being locked out second. -ut is the participle, where Spanish would have -ido."
        ),
        Phrase(
            text: "No havia vist mai una cosa així.",
            translation: "I had never seen anything like it.",
            deck: "Passat · Abans d'allò",
            focusNote: "'Vist' ends on a hard st. ə-SHI is stressed on the í with a sh in the middle.",
            aspect: .pastPerfect,
            aspectNote: "Nothing here names the moment it is measured against — only that everything up to it was empty. That is why the shape is an event before *the* event, not before a dot."
        ),
        Phrase(
            text: "Ja havíem sopat quan vas trucar.",
            translation: "We had already had dinner when you called.",
            deck: "Passat · Abans d'allò",
            focusNote: "ə-VI-əm su-PAT — the o of sopat rises to u. 'Vas trucar' is bəs-tru-KA.",
            aspect: .pastPerfect,
            aspectNote: "Dinner was finished before the phone rang."
        ),
        Phrase(
            text: "Quan vam sortir, ja havia parat de ploure.",
            translation: "When we left, it had already stopped raining.",
            deck: "Passat · Abans d'allò",
            focusNote: "pə-RAT with a single tapped r, then PLOU-rə — the ou is one glide and the final e is a schwa.",
            aspect: .pastPerfect,
            aspectNote: "The rain stopped first; you went out into what it left behind."
        ),
        Phrase(
            text: "No ho sabia perquè ningú m'ho havia dit.",
            translation: "I didn't know because nobody had told me.",
            deck: "Passat · Abans d'allò",
            focusNote: "'No ho' is NO-u and 'm'ho' is MU. sə-BI-ə and ə-VI-ə rhyme.",
            aspect: .pastPerfect,
            aspectNote: "The moment this is measured against is a line — not knowing — and not a dot at all. This is the card the old name got wrong."
        ),
        Phrase(
            text: "Ahir vaig perdre les claus.",
            translation: "Yesterday I lost my keys.",
            deck: "Passat · Abans d'allò",
            focusNote: "PER-drə ends on a schwa, not a full e. 'Les claus' is ləs-KLAUS.",
            aspect: .dot,
            aspectNote: "Nothing behind it — just the loss, on a day that is shut."
        ),
        Phrase(
            text: "De jove treballava en un bar.",
            translation: "When I was young I worked in a bar.",
            deck: "Passat · Abans d'allò",
            focusNote: "'Jove' opens on the soft voiced j and ends on a schwa. trə-bə-LLA-və.",
            aspect: .line,
            aspectNote: "A stretch of years with no edges. The line, not an event before anything."
        ),
    ]

    /// Four minimal pairs, and the pairs are the whole deck. Catalan draws the
    /// today/before-today line at least as hard as peninsular Spanish does, and
    /// unlike Spanish it draws it the same way everywhere Catalan is spoken.
    static let catalanPresentPerfect: [Phrase] = [
        Phrase(
            text: "Avui he menjat massa.",
            translation: "I've eaten too much today.",
            deck: "Passat · Avui o ahir",
            focusNote: "'He' is just E, short. mən-JAT has the soft j and a hard final t.",
            aspect: .presentPerfect,
            aspectNote: "'Avui' has now inside it, so the bracket is still open."
        ),
        Phrase(
            text: "Ahir vaig menjar massa.",
            translation: "I ate too much yesterday.",
            deck: "Passat · Avui o ahir",
            focusNote: "mən-JA — the r of menjar goes. 'Massa' keeps a hard double s.",
            aspect: .dot,
            aspectNote: "Same sentence, shut box. Change avui to ahir and Catalan changes the whole verb with it: he menjat becomes vaig menjar."
        ),
        Phrase(
            text: "Aquesta setmana he treballat molt.",
            translation: "I've worked a lot this week.",
            deck: "Passat · Avui o ahir",
            focusNote: "trə-bə-LLAT ends on a hard t. 'Molt' does too — the l is barely there.",
            aspect: .presentPerfect,
            aspectNote: "This week is not over, so now is still inside it."
        ),
        Phrase(
            text: "La setmana passada vaig treballar molt.",
            translation: "I worked a lot last week.",
            deck: "Passat · Avui o ahir",
            focusNote: "trə-bə-LLA with no t on the end and no r either — the participle and the infinitive differ by exactly that t.",
            aspect: .dot,
            aspectNote: "'Passada' shuts the bracket, and a shut bracket is a dot."
        ),
        Phrase(
            text: "Aquest matí he parlat amb ella.",
            translation: "I've spoken to her this morning.",
            deck: "Passat · Avui o ahir",
            focusNote: "mə-TI drops the s of aquest before it. pər-LAT ends on a hard t.",
            aspect: .presentPerfect,
            aspectNote: "This morning is still today, so it stays in the bracket."
        ),
        Phrase(
            text: "Ahir a la nit vaig parlar amb ella.",
            translation: "I spoke to her last night.",
            deck: "Passat · Avui o ahir",
            focusNote: "pər-LA: the infinitive's final r is silent, so it differs from the participle parlat by exactly that t. 'Amb ella' runs as am-BE-llə.",
            aspect: .dot,
            aspectNote: "Last night ended and today began. Outside the bracket."
        ),
        Phrase(
            text: "Enguany hem viatjat poc.",
            translation: "We haven't travelled much this year.",
            deck: "Passat · Avui o ahir",
            focusNote: "ən-GWANY ends on the palatal ny. vi-ə-JAT has the soft j and a hard t.",
            usageNote: "'Enguany' is the everyday Catalan for this year. 'Aquest any' is understood, but flatter and more written.",
            aspect: .presentPerfect,
            aspectNote: "The year still has now in it, so the line reaches you."
        ),
        Phrase(
            text: "L'any passat vam viatjar poc.",
            translation: "We didn't travel much last year.",
            deck: "Passat · Avui o ahir",
            focusNote: "'L'any' is LANY with the palatal ny. vi-ə-JA drops the final r.",
            aspect: .dot,
            aspectNote: "Last year is shut. Same sentence, other side of the bracket."
        ),
    ]

    /// Every shape in one deck, which is the only place the full question gets
    /// asked: `aspectChoices` offers what the queue contains, so this is the
    /// deck where all five buttons appear.
    static let catalanPastAll: [Phrase] = [
        Phrase(
            text: "Avui hem fet un bon assaig.",
            translation: "We've had a good rehearsal today.",
            deck: "Passat · Tot junt",
            focusNote: "'Hem fet' is əm-FET — silent h, hard final t. 'Assaig' ends on the same hard tx sound vaig does: ə-SATCH.",
            aspect: .presentPerfect,
            aspectNote: "'Avui' keeps the bracket open, so the line reaches now."
        ),
        Phrase(
            text: "Quan vaig arribar ja havien començat.",
            translation: "When I arrived they had already started.",
            deck: "Passat · Tot junt",
            focusNote: "ə-VI-ən cu-mən-SAT — the ç is a plain s and the o rises to u.",
            aspect: .pastPerfect,
            aspectNote: "Your arrival is the dot; the start is the event sitting behind it."
        ),
        Phrase(
            text: "Estava llegint quan va marxar la llum.",
            translation: "I was reading when the power went out.",
            deck: "Passat · Tot junt",
            focusNote: "llə-JIN opens on the palatal ll and has the soft j, and the gerund's final t is silent. 'Llum' ends on a hummed m.",
            usageNote: "'Marxar la llum' is how a power cut is said out loud; the light left.",
            aspect: .both,
            aspectNote: "The reading is the line and the power cut is the dot across it. This is the past continuous case."
        ),
        Phrase(
            text: "Feia fred i no hi havia ningú al carrer.",
            translation: "It was cold and there was nobody in the street.",
            deck: "Passat · Tot junt",
            focusNote: "'Fred' ends on a hard t. cə-RRE rolls the rr and drops the final r.",
            aspect: .line,
            aspectNote: "Pure scenery, twice over. 'Havia' here is the line — haver's own imperfect — not a perfect."
        ),
        Phrase(
            text: "Dilluns passat vaig anar al metge.",
            translation: "Last Monday I went to the doctor.",
            deck: "Passat · Tot junt",
            focusNote: "di-LLUNS opens on the palatal ll. 'Metge' is MED-jə — the tg is a soft j.",
            aspect: .dot,
            aspectNote: "A named, finished day. One visit, one dot."
        ),
        Phrase(
            text: "Ja has esmorzat?",
            translation: "Have you had breakfast yet?",
            deck: "Passat · Tot junt",
            focusNote: "'Has' is AS with a silent h, and əz-mur-ZAT raises the o to u and ends hard.",
            usageNote: "Catalan writes no opening question mark — the rise in your voice is the whole of it.",
            aspect: .presentPerfect,
            aspectNote: "'Ja' asks how things stand right now, which is what keeps it inside the bracket."
        ),
        Phrase(
            text: "Vam estar dues hores esperant.",
            translation: "We waited for two hours.",
            deck: "Passat · Tot junt",
            focusNote: "'Dues hores' is DU-əz-Ò-rəs with the h silent. əs-pə-RAN — a gerund's final t goes, the way amunt's and evident's do.",
            aspect: .dot,
            aspectNote: "Two hours with both ends shut. Length never decides it — edges do."
        ),
        Phrase(
            text: "No hi vaig anar perquè no m'havien convidat.",
            translation: "I didn't go because they hadn't invited me.",
            deck: "Passat · Tot junt",
            focusNote: "'No hi vaig anar' is no-i-batch-ə-NA. cum-bi-DAT raises the o and ends hard.",
            aspect: .pastPerfect,
            aspectNote: "Not being invited came before not going. The reason sits one step further back."
        ),
    ]

    // MARK: - Catalan · ahead of now

    /// The plain future: -ré on the whole infinitive, and a deck of promises
    /// and forecasts. Two odd cards — a plan in the diary, which is said in the
    /// present, and a wish, which is the conditional — so the deck's name never
    /// answers its own question.
    static let catalanFutureTomorrow: [Phrase] = [
        Phrase(
            text: "Demà et trucaré.",
            translation: "I'll call you tomorrow.",
            deck: "Futur · Demà",
            focusNote: "tru-kə-RÉ: the stress runs to the last syllable, which is the future's home. 'Demà' is də-MÀ, schwa first.",
            aspect: .will,
            aspectNote: "A promise about a moment ahead of now. The Catalan future is the whole infinitive with the ending on the end: trucar + é."
        ),
        Phrase(
            text: "Aquesta tarda plourà.",
            translation: "It'll rain this afternoon.",
            deck: "Futur · Demà",
            focusNote: "plow-RÀ: one syllable, then the stressed -RÀ. 'Aquesta' is ə-KÉS-tə and 'tarda' is TAR-də.",
            aspect: .will,
            aspectNote: "A forecast is the future at its plainest: ahead, and you're saying it'll come. Ploure + à."
        ),
        Phrase(
            text: "Tindrem temps.",
            translation: "We'll have time.",
            deck: "Futur · Demà",
            focusNote: "tin-DRÉM: tenir shortens to tindr- before the ending. 'Temps' says its s and swallows the p — TÉMS.",
            aspect: .will,
            aspectNote: "Tenir is one of the handful that shorten before the ending — tindré, tindràs, tindrà — but the ending is the same -rem."
        ),
        Phrase(
            text: "Seré a l'assaig a les vuit.",
            translation: "I'll be at the rehearsal at eight.",
            deck: "Futur · Demà",
            focusNote: "sə-RÉ, then ə lə-SATX — the ig of assaig is the tx sound. 'Vuit' is one syllable, BUIT, with the v said as b.",
            aspect: .will,
            aspectNote: "Catalan says where you'll be with ser, not estar: seré a l'assaig. The future ending on ser is the same -ré."
        ),
        Phrase(
            text: "Demà vaig al mercat.",
            translation: "Tomorrow I'm going to the market.",
            deck: "Futur · Demà",
            focusNote: "'Vaig' is BATCH — the ig is the hard tx. mər-KAT ends on the hard t.",
            aspect: .now,
            aspectNote: "The odd one out. A plan already in the diary is said in the present — and 'vaig a anar' is Spanish wearing a Catalan hat: in Catalan, vaig a only ever means you are on your way somewhere."
        ),
        Phrase(
            text: "Tot anirà bé, no pateixis.",
            translation: "It'll be fine, don't worry.",
            deck: "Futur · Demà",
            focusNote: "ə-ni-RÀ: anar keeps its whole shape in the future. pə-TÉ-shis — the x is the sh of 'shoe'.",
            aspect: .will,
            aspectNote: "Anirà is the future — ahead, and promised. (No pateixis is a subjunctive doing the negative command; the Subjuntiu decks come back to it.)",
            indicative: "no pateixis → no pateixes"
        ),
        Phrase(
            text: "M'encantaria venir, però no puc.",
            translation: "I'd love to come, but I can't.",
            deck: "Futur · Demà",
            focusNote: "mən-kən-tə-RI-ə: four soft syllables round the stressed RI. 'Puc' ends on a hard c.",
            aspect: .would,
            aspectNote: "The odd one out: -ria is the conditional — a wish in a world where you could. The 'but' is the giveaway."
        ),
        Phrase(
            text: "Deuen ser les deu.",
            translation: "It must be about ten o'clock.",
            deck: "Futur · Demà",
            focusNote: "DÉ-wən, then SÉ with the r silent. 'Deu' is DÉW, one syllable.",
            aspect: .now,
            aspectNote: "A guess about now, and Catalan makes it with deure + the plain verb — deuen ser. 'Seran les deu' is Spanish showing through."
        ),
    ]

    /// Present or future, in pairs: a thing in the diary is said in the
    /// present, a guess or a hope about what's ahead is the future. Four pairs
    /// and nothing else, because the sentences are otherwise near-identical and
    /// the diary is the whole of what decides it.
    static let catalanFutureFixed: [Phrase] = [
        Phrase(
            text: "Demà tinc assaig.",
            translation: "I have rehearsal tomorrow.",
            deck: "Futur · Ja està decidit",
            focusNote: "də-MÀ TINK ə-SATX: tinc ends on a hard k, assaig on the tx.",
            aspect: .now,
            aspectNote: "In the diary already, so it's the present. English says 'I have', and so does Catalan."
        ),
        Phrase(
            text: "La setmana que ve tindré més temps.",
            translation: "I'll have more time next week.",
            deck: "Futur · Ja està decidit",
            focusNote: "sət-MA-nə kə BÉ: 've' is said as be. tin-DRÉ, then TÉMS with its p swallowed.",
            aspect: .will,
            aspectNote: "Not in the diary — a guess about how things will stand. Tindré, the future."
        ),
        Phrase(
            text: "El tren surt a les set.",
            translation: "The train leaves at seven.",
            deck: "Futur · Ja està decidit",
            focusNote: "SURT keeps both the r and the t. 'Set' is SÈT, the e open.",
            aspect: .now,
            aspectNote: "A timetable is as fixed as a thing gets, so the present: surt, not sortirà."
        ),
        Phrase(
            text: "El tren arribarà tard.",
            translation: "The train will be late.",
            deck: "Futur · Ja està decidit",
            focusNote: "ə-rri-bə-RÀ: a rolled rr, then the stress on the end. 'Tard' ends on a t sound — TART.",
            aspect: .will,
            aspectNote: "Nobody's diary says late. A guess about what's ahead, so the future."
        ),
        Phrase(
            text: "A l'estiu anem a Sicília.",
            translation: "We're going to Sicily in the summer.",
            deck: "Futur · Ja està decidit",
            focusNote: "ə ləs-TIW ə-NÉM ə si-SI-li-ə: estiu ends on a w-glide, and Sicília is stressed on the SI.",
            aspect: .now,
            aspectNote: "Booked, so present. 'Anem a' here is going *to* a place — the only thing anem a ever means in Catalan."
        ),
        Phrase(
            text: "Un dia parlaré bé el català.",
            translation: "One day I'll speak Catalan properly.",
            deck: "Futur · Ja està decidit",
            focusNote: "pər-lə-RÉ BÉ: two schwas and then the stressed é. kə-tə-LÀ — two schwas again, and all the weight on the last syllable.",
            aspect: .will,
            aspectNote: "A hope about a day with no date on it, so the future: parlar + é."
        ),
        Phrase(
            text: "El concert comença a les nou.",
            translation: "The concert starts at nine.",
            deck: "Futur · Ja està decidit",
            focusNote: "kun-SÈRT: the o rises to u, the final t is said. ku-MÉN-sə. 'Nou' is NÒW.",
            aspect: .now,
            aspectNote: "On the poster, so the present: comença. Its guess-twin would be començarà."
        ),
        Phrase(
            text: "Si plou, no sortirem.",
            translation: "If it rains, we won't go out.",
            deck: "Futur · Ja està decidit",
            focusNote: "si PLÒW, nu sur-ti-RÉM: the o of no rises to u, and sortirem lands on the -RÉM.",
            aspect: .will,
            aspectNote: "A real 'if' — it may well rain — takes the present after si and the future after it. Its unreal twin, si plogués … no sortiríem, is in the Condicional decks."
        ),
    ]

    // MARK: - Catalan · would

    /// The conditional as a softener: the -ria that turns an order into a
    /// request and a fact into advice. One promise in among them, because a
    /// promise is the future and the deck should not answer itself.
    static let catalanConditionalSoft: [Phrase] = [
        Phrase(
            text: "Voldria un cafè, si us plau.",
            translation: "I'd like a coffee, please.",
            deck: "Condicional · M'agradaria",
            focusNote: "bul-DRI-ə: voler shortens to voldr-, the o rises to u, and the v is a b. 'Si us plau' runs together as one word.",
            aspect: .would,
            aspectNote: "Would, as a softener: the conditional makes an order into a request. Voler shortens to voldr- and takes the line's ending, -ia."
        ),
        Phrase(
            text: "Podries parlar més a poc a poc?",
            translation: "Could you speak more slowly?",
            deck: "Condicional · M'agradaria",
            focusNote: "pu-DRI-əs: poder shortens to podr-, the o rises to u. 'A poc a poc' is ə-POK-ə-POK, both o's open and full.",
            aspect: .would,
            aspectNote: "A polite 'could you' is the conditional of poder — podries. It asks about a world where you might, which is why it's softer than pots."
        ),
        Phrase(
            text: "Hi aniria, però tinc assaig.",
            translation: "I would go, but I have rehearsal.",
            deck: "Condicional · M'agradaria",
            focusNote: "'Hi aniria' is i-ə-ni-RI-ə — the hi hooks on in front, and anar keeps its whole shape. 'Assaig' ends on the tx.",
            aspect: .would,
            aspectNote: "The 'but' says which world you're in: the going is the one that isn't happening. Anar + ia."
        ),
        Phrase(
            text: "Hauries de descansar.",
            translation: "You should rest.",
            deck: "Condicional · M'agradaria",
            focusNote: "əw-RI-əs də dəs-kən-SÀ: haver shortens to haur-, and descansar drops its final r.",
            aspect: .would,
            aspectNote: "'Should' is the conditional of haver de — the softened form of 'you have to'. Hauries de, then the plain verb."
        ),
        Phrase(
            text: "Seria millor anar-hi d'hora.",
            translation: "It'd be better to go early.",
            deck: "Condicional · M'agradaria",
            focusNote: "sə-RI-ə mi-LLÓ: millor lands on the end with the palatal ll and a silent r. 'Anar-hi' is ə-NAR-i — the r comes back when a pronoun hangs off it.",
            aspect: .would,
            aspectNote: "Advice framed as a would: seria, the conditional of ser. Softer than és millor."
        ),
        Phrase(
            text: "Ho faré demà, t'ho prometo.",
            translation: "I'll do it tomorrow, I promise.",
            deck: "Condicional · M'agradaria",
            focusNote: "'Ho faré' is u-fə-RÉ — ho is a bare u. 'T'ho prometo' is tu-pru-MÈ-tu, both o's rising to u.",
            aspect: .will,
            aspectNote: "The odd one out: a promise is the future, not the conditional. Faré — ahead, and meant."
        ),
        Phrase(
            text: "Et faria res tancar la finestra?",
            translation: "Would you mind closing the window?",
            deck: "Condicional · M'agradaria",
            focusNote: "ət fə-RI-ə RRÈS: res opens on a rolled r. tən-KÀ drops its r; fi-NÉS-trə is stressed on the NÉS.",
            usageNote: "'Et fa res…?' is the everyday 'do you mind…?' — literally 'does it do you anything'.",
            aspect: .would,
            aspectNote: "Fer in the conditional — faria — because you're asking about a world where they might mind."
        ),
        Phrase(
            text: "M'estimaria més quedar-me a casa.",
            translation: "I'd rather stay at home.",
            deck: "Condicional · M'agradaria",
            focusNote: "məs-ti-mə-RI-ə MÉS: the stress lands on -RI-, then a full més. 'Quedar-me' keeps its r — kə-DAR-mə — because -me hangs off it.",
            usageNote: "'M'estimo més' is the idiomatic Catalan for 'I prefer' — estimar-se més, to hold something dearer.",
            aspect: .would,
            aspectNote: "Preference put as a would — estimaria — because you're picking between worlds."
        ),
    ]

    /// The unreal if: si + the past subjunctive, and the conditional after it.
    /// The pairing is the whole deck, and the one real if in it — present after
    /// si, future after — is the odd card that keeps the question honest.
    static let catalanConditionalIf: [Phrase] = [
        Phrase(
            text: "Si tingués temps, aprendria a tocar el piano.",
            translation: "If I had time, I'd learn the piano.",
            deck: "Condicional · Si tingués",
            focusNote: "tin-GUÉS with a hard g and the stress on the end. ə-prən-DRI-ə — aprendre shortens to aprendr-.",
            aspect: .would,
            aspectNote: "An unreal if: the si-clause takes the past subjunctive (tingués) and the answer takes the conditional. That pairing is the whole deck.",
            indicative: "tingués → tinc"
        ),
        Phrase(
            text: "Si plogués, no sortiríem.",
            translation: "If it rained, we wouldn't go out.",
            deck: "Condicional · Si tingués",
            focusNote: "plu-GUÉS: the o rises to u, the g is hard. sur-ti-RI-əm, stressed on the RI.",
            aspect: .would,
            aspectNote: "The unreal twin of si plou, no sortirem. Plogués in the if, sortiríem in the answer: two endings that always travel together.",
            indicative: "plogués → plou"
        ),
        Phrase(
            text: "Si vens d'hora, farem un cafè.",
            translation: "If you come early, we'll have a coffee.",
            deck: "Condicional · Si tingués",
            focusNote: "si BÉNS DÒ-rə: vens is said with a b, and d'hora is one word with the h silent. fə-RÉM.",
            aspect: .will,
            aspectNote: "The odd one out: a real if — you may well come — so the present after si and the future after it. Vens, farem."
        ),
        Phrase(
            text: "El compraria si fos més barat.",
            translation: "I'd buy it if it were cheaper.",
            deck: "Condicional · Si tingués",
            focusNote: "kum-prə-RI-ə: the o rises to u. 'Fos' is one short syllable, FOS. bə-RAT ends on a hard t.",
            aspect: .would,
            aspectNote: "Fos is ser in the past subjunctive — the if lives in a world where it's cheaper, and the buying is the would that follows.",
            indicative: "fos → és"
        ),
        Phrase(
            text: "Què faries al meu lloc?",
            translation: "What would you do in my place?",
            deck: "Condicional · Si tingués",
            focusNote: "KÈ fə-RI-əs: the question word has an open e. 'Lloc' opens on the palatal ll and shuts on a hard c.",
            aspect: .would,
            aspectNote: "A hypothetical with the if left unsaid — 'if you were me'. Faries, the conditional of fer."
        ),
        Phrase(
            text: "Si fos tu, hi aniria.",
            translation: "If I were you, I'd go.",
            deck: "Condicional · Si tingués",
            focusNote: "si FOS TU, i ə-ni-RI-ə: the hi is a bare i in front of aniria.",
            aspect: .would,
            aspectNote: "The if that can never be true, so the past subjunctive — fos — and the conditional after it.",
            indicative: "fos → ets"
        ),
        Phrase(
            text: "Podríem anar a la platja si fa sol.",
            translation: "We could go to the beach if it's sunny.",
            deck: "Condicional · Si tingués",
            focusNote: "pu-DRI-əm, stressed on the DRI. 'Platja' is PLAD-jə — the tj is the j of 'judge'. 'Sol' has an open o, SÒL.",
            aspect: .would,
            aspectNote: "A suggestion, so the conditional — podríem — even though the if is a real one (fa sol, present). The would is softening here, not supposing."
        ),
        Phrase(
            text: "M'hauria agradat anar-hi.",
            translation: "I'd have liked to go.",
            deck: "Condicional · Si tingués",
            focusNote: "məw-RI-ə ə-grə-DAT: hauria is the conditional of haver, and agradat ends on a hard t. ə-NAR-i.",
            aspect: .would,
            aspectNote: "The would, one step back in time: hauria + agradat is 'would have'. Same -ria, on haver."
        ),
    ]

    // MARK: - Catalan · the mood

    /// A wish or a push: you want it, and it's someone else's to do. Vull que,
    /// cal que, espero que, tant de bo — and then the -i forms. The odd cards
    /// are the infinitive (vull venir: same person, no que, no subjunctive) and
    /// one doubt, so the deck's name is not the answer.
    static let catalanSubjunctiveWish: [Phrase] = [
        Phrase(
            text: "Vull que vinguis a l'assaig.",
            translation: "I want you to come to the rehearsal.",
            deck: "Subjuntiu · Vull que",
            focusNote: "BULL kə BIN-guis: vull ends on the palatal ll, vinguis has a hard g and is front-stressed. Both v's are b.",
            aspect: .wish,
            aspectNote: "You want it and it's someone else's to do: vull que, then the subjunctive. Venir → vingui, vinguis.",
            indicative: "vinguis → vens"
        ),
        Phrase(
            text: "Vull venir a l'assaig.",
            translation: "I want to come to the rehearsal.",
            deck: "Subjuntiu · Vull que",
            focusNote: "BULL bə-NI: venir drops its final r, and the v is a b.",
            aspect: .fact,
            aspectNote: "The odd one out. The wanting and the coming are the same person, so there's no que and no subjunctive — just the infinitive. Vull venir, never vull que vingui."
        ),
        Phrase(
            text: "Espero que et recuperis aviat.",
            translation: "I hope you get better soon.",
            deck: "Subjuntiu · Vull que",
            focusNote: "əs-PÈ-ru kət rə-ku-PÉ-ris: stressed on the PÉ, with the unstressed vowels softened. 'Aviat' is ə-vi-AT, ending on a hard t.",
            aspect: .wish,
            aspectNote: "A hope is a wish about someone else's body: espero que + subjunctive. Recuperar-se → et recuperis.",
            indicative: "et recuperis → et recuperes"
        ),
        Phrase(
            text: "Cal que siguis aquí a les vuit.",
            translation: "We need you to be here at eight.",
            deck: "Subjuntiu · Vull que",
            focusNote: "KAL kə SI-guis: sigui is ser's subjunctive and takes a hard g. ə-KÍ lands on the í, and vuit is BUIT.",
            aspect: .wish,
            aspectNote: "Cal que is a push — 'it's necessary that' — and pushes take the subjunctive. Ser → sigui, siguis.",
            indicative: "siguis → ets"
        ),
        Phrase(
            text: "M'agradaria que sopéssim junts.",
            translation: "I'd like us to have dinner together.",
            deck: "Subjuntiu · Vull que",
            focusNote: "su-PÉ-sim: the past subjunctive's -éssim, stressed on the É. 'Junts' loses its t between the n and the s — JUNS, with the j of 'measure'.",
            aspect: .wish,
            aspectNote: "A wish for someone else's doing, so the subjunctive — and because the wanting is a would (m'agradaria), the subjunctive steps back a tense with it: sopéssim, not sopem.",
            indicative: "sopéssim → sopem"
        ),
        Phrase(
            text: "Tant de bo plogui.",
            translation: "Let's hope it rains.",
            deck: "Subjuntiu · Vull que",
            focusNote: "TAN də BÒ: the t of tant is swallowed before de. PLÒ-gui with a hard g.",
            usageNote: "'Tant de bo' is the Catalan for ojalá — literally 'so much of good'.",
            aspect: .wish,
            aspectNote: "A wish flung at the weather: tant de bo takes the subjunctive on its own, no que needed. Ploure → plogui.",
            indicative: "plogui → plou"
        ),
        Phrase(
            text: "Digues-li que em truqui.",
            translation: "Tell him to call me.",
            deck: "Subjuntiu · Vull que",
            focusNote: "DI-gəz-li: digues is the imperative of dir. Then kəm TRU-ki, where the qu keeps the hard k in front of the i.",
            aspect: .wish,
            aspectNote: "A message you push through someone: 'tell him to' is dir + que + subjunctive. Trucar → truqui, spelled with qu to keep the k.",
            indicative: "truqui → truca"
        ),
        Phrase(
            text: "No crec que sigui bona idea.",
            translation: "I don't think it's a good idea.",
            deck: "Subjuntiu · Vull que",
            focusNote: "nu KRÈK kə SI-gui: the o of no rises to u, crec ends on a hard c. BÒ-nə i-DÈ-ə.",
            aspect: .doubt,
            aspectNote: "The odd one out here — a doubt, not a wish. No crec que pulls the subjunctive as hard as vull que does, but for the other reason: you're not sure it's so.",
            indicative: "sigui → és"
        ),
    ]

    /// A doubt or a feeling: you're not sure it's so, or you're reacting to it.
    /// Built as pairs where it can be — crec que té raó beside no crec que
    /// vingui, estic segur beside dubto — because the no is the whole of what
    /// decides it. One card where the twins part company: potser takes the
    /// indicative in Catalan and the subjunctive in Spanish.
    static let catalanSubjunctiveDoubt: [Phrase] = [
        Phrase(
            text: "No crec que vingui.",
            translation: "I don't think he'll come.",
            deck: "Subjuntiu · No crec que",
            focusNote: "nu KRÈK kə BIN-gui: the o of no rises to u before the stressed word, and crec ends on a hard c.",
            aspect: .doubt,
            aspectNote: "Denied belief is a doubt, so the subjunctive: no crec que vingui. The sentence is about the future and the subjunctive is still the present one.",
            indicative: "vingui → ve"
        ),
        Phrase(
            text: "Crec que té raó.",
            translation: "I think he's right.",
            deck: "Subjuntiu · No crec que",
            focusNote: "KRÈK kə TÉ rrə-Ó: raó opens on a rolled r and lands on the ó.",
            aspect: .fact,
            aspectNote: "The odd one out. Crec que without the no is a fact as far as you're concerned, so the indicative: té. Take the no off and the subjunctive goes with it."
        ),
        Phrase(
            text: "M'alegro que hagis vingut.",
            translation: "I'm glad you've come.",
            deck: "Subjuntiu · No crec que",
            focusNote: "mə-LÉ-gru kə A-jis bin-GUT: the h is silent, the g of hagis before i is the soft j of 'measure', and vingut ends on a hard t.",
            aspect: .doubt,
            aspectNote: "A feeling about something that has happened: the subjunctive, one step back — hagis vingut, the perfect subjunctive. The fact isn't in doubt; you're reacting to it.",
            indicative: "hagis vingut → has vingut"
        ),
        Phrase(
            text: "És una llàstima que no puguis quedar-te.",
            translation: "It's a shame you can't stay.",
            deck: "Subjuntiu · No crec que",
            focusNote: "LLÀS-ti-mə opens on the palatal ll; PU-guis has a hard g. 'Quedar-te' keeps its r — kə-DAR-tə — because -te hangs off it.",
            aspect: .doubt,
            aspectNote: "A feeling — a shame — about a fact, and feelings take the subjunctive: poder → pugui, puguis.",
            indicative: "puguis → pots"
        ),
        Phrase(
            text: "Potser està tancat.",
            translation: "Maybe it's closed.",
            deck: "Subjuntiu · No crec que",
            focusNote: "put-SÉ: the o rises to u and the r is silent. əs-TÀ, then tən-KAT on a hard t.",
            aspect: .fact,
            aspectNote: "The second odd one, and a trap for anyone coming from Spanish: Catalan's potser takes the plain indicative — potser està. Its Spanish twin, quizá esté, goes subjunctive."
        ),
        Phrase(
            text: "És normal que estiguis nerviós abans d'un concert.",
            translation: "It's normal to be nervous before a concert.",
            deck: "Subjuntiu · No crec que",
            focusNote: "nur-MAL kəs-TI-guis: estar's subjunctive has a hard g in it. nər-vi-ÓS lands on the ó; kun-SÈRT says its final t.",
            aspect: .doubt,
            aspectNote: "A judgement on a fact — 'it's normal that' — and judgements take the subjunctive: estigui, estiguis.",
            indicative: "estiguis → estàs"
        ),
        Phrase(
            text: "Dubto que els quedin taules.",
            translation: "I doubt they have any tables left.",
            deck: "Subjuntiu · No crec que",
            focusNote: "DUP-tu: the b is unvoiced to a p before the t, and the o rises to u. KÉ-din is front-stressed; TÀW-ləs.",
            aspect: .doubt,
            aspectNote: "Dubtar is doubt by name: dubto que + subjunctive. Quedar → quedi, quedin.",
            indicative: "quedin → queden"
        ),
        Phrase(
            text: "Estic segur que anirà bé.",
            translation: "I'm sure it'll go well.",
            deck: "Subjuntiu · No crec que",
            focusNote: "əs-TIK sə-GU: estic ends on a hard k, and segur drops its final r the way madur does. ə-ni-RÀ BÉ.",
            aspect: .fact,
            aspectNote: "The third odd one: certainty is a fact, so the indicative — and a future one, anirà. Being sure is the opposite of doubting, and the mood says so."
        ),
    ]

    /// Not yet: a moment that hasn't come — quan, abans que, perquè, fins que,
    /// tret que — and English hides every one of them in a plain present. The
    /// minimal pair is the first two cards: quan arribi (tonight) against quan
    /// arribo (every night).
    static let catalanSubjunctiveNotYet: [Phrase] = [
        Phrase(
            text: "Quan arribi a casa, et trucaré.",
            translation: "When I get home, I'll call you.",
            deck: "Subjuntiu · Quan arribi",
            focusNote: "kwən ə-RRI-bi: arribi is stressed on the RRI, with a rolled rr. 'Casa' is KA-zə. Then tru-kə-RÉ.",
            aspect: .notYet,
            aspectNote: "The getting home hasn't happened yet, so quan takes the subjunctive: arribi. The calling is a plain future. English hides all of this in 'when I get'.",
            indicative: "arribi → arribo"
        ),
        Phrase(
            text: "Quan arribo a casa, sopo.",
            translation: "When I get home, I have dinner.",
            deck: "Subjuntiu · Quan arribi",
            focusNote: "kwən ə-RRI-bu: the final o rises to u. SÓ-pu, the same.",
            aspect: .fact,
            aspectNote: "The odd one out, and the pair of the card above. This is a habit — it happens every night — so quan takes the ordinary present: arribo. Not-yet is what made the other one subjunctive; this one is every night."
        ),
        Phrase(
            text: "Truca'm abans que marxis.",
            translation: "Call me before you leave.",
            deck: "Subjuntiu · Quan arribi",
            focusNote: "TRU-kəm, then ə-BANS kə MAR-shis — the x is the sh of 'shoe'.",
            aspect: .notYet,
            aspectNote: "The leaving is still ahead, so abans que takes the subjunctive: marxar → marxis. Abans que always does; there's no fact version of it.",
            indicative: "marxis → marxes"
        ),
        Phrase(
            text: "Et deixaré una nota perquè ho sàpigues.",
            translation: "I'll leave you a note so you know.",
            deck: "Subjuntiu · Quan arribi",
            focusNote: "də-shə-RÉ: the x is the sh of 'shoe'. 'Ho sàpigues' is u SÀ-pi-gəs — a bare u, then saber's subjunctive stressed on the SÀ.",
            usageNote: "Perquè with the subjunctive means 'so that'; with the indicative it means 'because'. Same word, two moods, two meanings.",
            aspect: .notYet,
            aspectNote: "Purpose is always not-yet — the knowing is what the note is for — so perquè takes the subjunctive: sàpigues. Perquè + indicative would mean 'because'.",
            indicative: "sàpigues → saps"
        ),
        Phrase(
            text: "No surto fins que no pari de ploure.",
            translation: "I'm not going out until it stops raining.",
            deck: "Subjuntiu · Quan arribi",
            focusNote: "nu SUR-tu, then FINS kə nu PA-ri — the second no is said, quietly. PLÒW-rə.",
            usageNote: "The second no is Catalan's expletive no after fins que — it isn't a negative, and people say it.",
            aspect: .notYet,
            aspectNote: "The stopping hasn't come, so fins que takes the subjunctive: parar → pari.",
            indicative: "pari → para"
        ),
        Phrase(
            text: "Hi anirem així que acabi l'assaig.",
            translation: "We'll go as soon as the rehearsal finishes.",
            deck: "Subjuntiu · Quan arribi",
            focusNote: "i ə-ni-RÉM ə-SHÍ kə ə-KA-bi: així has the sh sound and lands on the í; acabi is stressed on the KA.",
            aspect: .notYet,
            aspectNote: "As soon as points at a moment that hasn't arrived, so acabar → acabi. The going is the future.",
            indicative: "acabi → acaba"
        ),
        Phrase(
            text: "Vindré tret que plogui.",
            translation: "I'll come unless it rains.",
            deck: "Subjuntiu · Quan arribi",
            focusNote: "bin-DRÉ: venir shortens to vindr-, and the v is a b. 'Tret que' is TRÈT kə, both t's crisp. PLÒ-gui.",
            usageNote: "'Tret que' and 'llevat que' are both 'unless'; 'si no plou' is the everyday way round it.",
            aspect: .notYet,
            aspectNote: "Unless is a door that hasn't shut yet — tret que takes the subjunctive: ploure → plogui.",
            indicative: "plogui → plou"
        ),
        Phrase(
            text: "Ho faré quan tingui temps.",
            translation: "I'll do it when I have time.",
            deck: "Subjuntiu · Quan arribi",
            focusNote: "u fə-RÉ kwən TIN-gui TÉMS: tingui is front-stressed with a hard g, and temps swallows its p.",
            aspect: .notYet,
            aspectNote: "Having time is a moment that hasn't come, so quan takes tingui. Tenir → tingui, with the same -ngu- as vingui.",
            indicative: "tingui → tinc"
        ),
        /// Asked for from the phone — "I hear this a lot" — and the ninth card
        /// in a deck of eight, because it is the one not-yet you hear most:
        /// the stock answer to "when shall we…?".
        Phrase(
            text: "Quan vulguis.",
            translation: "Whenever you like.",
            deck: "Subjuntiu · Quan arribi",
            focusNote: "kwan BUL-guis: the v is a b, the g is hard, and the stress is on the first syllable. Quan is one syllable.",
            usageNote: "The stock answer to 'when shall we…?' — on its own, or hung on a verb: vine quan vulguis, truca'm quan vulguis.",
            aspect: .notYet,
            aspectNote: "A moment left for the other person to pick, so it hasn't come: quan takes the subjunctive. Voler → vulgui, vulguis, with the same -gu- as puguis and vinguis.",
            indicative: "vulguis → vols"
        ),
    ]

    /// All four at once, two of each, in no order the name gives away. The deck
    /// that matters most, for the reason Tot junt does in the past.
    static let catalanSubjunctiveAll: [Phrase] = [
        Phrase(
            text: "Vull que ho sàpiga.",
            translation: "I want him to know.",
            deck: "Subjuntiu · Tot junt",
            focusNote: "BULL kə u SÀ-pi-gə: ho is a bare u, and sàpiga is stressed on the SÀ.",
            aspect: .wish,
            aspectNote: "A push: you want the knowing, and it's his to do. Saber → sàpiga.",
            indicative: "sàpiga → sap"
        ),
        Phrase(
            text: "Sé que vindrà.",
            translation: "I know he'll come.",
            deck: "Subjuntiu · Tot junt",
            focusNote: "SÉ kə bin-DRÀ: the v is a b, and the future lands on the à.",
            aspect: .fact,
            aspectNote: "Knowing is a fact, so the indicative — the future, vindrà. Compare espero que vingui: hoping is a wish, knowing isn't."
        ),
        Phrase(
            text: "Em sap greu que no puguis venir.",
            translation: "I'm sorry you can't come.",
            deck: "Subjuntiu · Tot junt",
            focusNote: "əm SAP GRÈW: sap ends on a hard p, greu is one syllable with an open e. PU-guis, then bə-NI with the r gone.",
            usageNote: "'Em sap greu' is the everyday Catalan 'I'm sorry' — literally 'it tastes bad to me'.",
            aspect: .doubt,
            aspectNote: "A feeling about a fact: em sap greu que + subjunctive. Poder → puguis.",
            indicative: "puguis → pots"
        ),
        Phrase(
            text: "En parlarem quan arribis.",
            translation: "We'll talk when you arrive.",
            deck: "Subjuntiu · Tot junt",
            focusNote: "əm pər-lə-RÉM: the en is a bare schwa-m before the p. kwən ə-RRI-bis with a rolled rr.",
            aspect: .notYet,
            aspectNote: "Arriving hasn't happened yet, so quan takes arribis. The talking is the future.",
            indicative: "arribis → arribes"
        ),
        Phrase(
            text: "És evident que és el millor.",
            translation: "It's clear he's the best.",
            deck: "Subjuntiu · Tot junt",
            focusNote: "əz ə-vi-DÉN: evident loses its final t after the n. mi-LLÓ, the r silent and the ll palatal.",
            aspect: .fact,
            aspectNote: "Evidence is a fact: és evident que takes the indicative. Its shadow, no és evident que sigui, would flip it."
        ),
        Phrase(
            text: "Necessito que m'ajudis.",
            translation: "I need you to help me.",
            deck: "Subjuntiu · Tot junt",
            focusNote: "nə-sə-SI-tu kə mə-JU-dis: the j is the voiced sound of 'measure', and ajudis is stressed on the JU.",
            aspect: .wish,
            aspectNote: "A push: the helping is someone else's to do. Ajudar → ajudi, ajudis.",
            indicative: "m'ajudis → m'ajudes"
        ),
        Phrase(
            text: "No crec que sigui tan lluny.",
            translation: "I don't think it's that far.",
            deck: "Subjuntiu · Tot junt",
            focusNote: "SI-gui with a hard g; LLUNY opens on the palatal ll and shuts on the ny of 'canyon'.",
            aspect: .doubt,
            aspectNote: "A doubt: no crec que, and ser → sigui. Take the no off and it's crec que és.",
            indicative: "sigui → és"
        ),
        Phrase(
            text: "Avisa'm abans que decideixis.",
            translation: "Let me know before you decide.",
            deck: "Subjuntiu · Tot junt",
            focusNote: "ə-VI-zəm: the s between vowels is a z. də-si-DÉ-shis, with the sh of 'shoe' at the end.",
            aspect: .notYet,
            aspectNote: "Deciding is still ahead, so abans que takes the subjunctive: decidir → decideixis.",
            indicative: "decideixis → decideixes"
        ),
    ]


    // MARK: - Catalan · the little words

    /// The weak pronouns, drilled as *which little word*. Catalan conversation
    /// is hard to parse for one reason above all others: hi, en, ho, el/la and
    /// li stand in for a place, an amount, an idea, a thing or a person, and
    /// jump in front of the verb. English has "there" and "it" and puts them
    /// after; two of these (hi, en) have no English at all. So the gate asks
    /// which one before it shows the sentence — the English says what is
    /// being stood in for, `standsFor` names it on the verdict, and the
    /// `focusNote`s do double duty as ever: *ho* is said "u" in Barcelona,
    /// which is the loudest single tell that someone is reading rather than
    /// speaking. Catalan-only, with no Spanish twin: Spanish has lo/la/le and
    /// neither hi nor en, so the sentences could not be twins.
    ///
    /// Three paired decks and a mixed one, eight cards each, every one a
    /// sentence from this learner's week — the assaig, the colla, the band —
    /// and each paired deck carrying one odd card so its name never answers
    /// the question.
    static let pronounsHiEn: [Phrase] = [
        Phrase(
            text: "Hi vaig cada dijous.",
            translation: "I go there every Thursday.",
            deck: "Pronoms · Hi o en",
            focusNote: "i BATCH KA-də di-JÒUS: hi is a bare 'ee', vaig ends on the ch of 'church', and dijous has the soft j of 'measure'.",
            situation: "Someone asks whether you ever go to the assaig.",
            aspect: .hi,
            aspectNote: "A place you go to — a l'assaig — becomes hi, and hi jumps in front of the verb. English says 'there' afterwards; Catalan says hi before.",
            standsFor: "a l'assaig"
        ),
        Phrase(
            text: "No hi penso gaire.",
            translation: "I don't think about it much.",
            deck: "Pronoms · Hi o en",
            focusNote: "no i PÈN-su GAI-rə: penso ends in u, gaire on a schwa. Three unstressed vowels, all of them softened.",
            aspect: .hi,
            aspectNote: "Pensar takes en — pensar en això — and a phrase with en in front becomes hi, not en. The odd pair to hold onto: en-phrases go to hi, de-phrases go to en.",
            standsFor: "en això"
        ),
        Phrase(
            text: "En vull dos, si us plau.",
            translation: "I'd like two, please.",
            deck: "Pronoms · Hi o en",
            focusNote: "ən BULL DOS: en is a schwa, and the ll of vull is the lli of 'million', never a plain l.",
            situation: "At the stall, pointing.",
            aspect: .en,
            aspectNote: "An amount of something already named — two of them — is en. Say dos on its own and the stallholder waits for the noun; en vull dos is complete.",
            standsFor: "dos (d'aquests)"
        ),
        Phrase(
            text: "No en tinc.",
            translation: "I haven't got any.",
            deck: "Pronoms · Hi o en",
            focusNote: "no ən TINK: tinc ends on a hard k, and there is no vowel after it.",
            aspect: .en,
            aspectNote: "'Any' with nothing after it — no change, no time, no cash — is en. English drops the noun and says 'any'; Catalan drops it and says en.",
            standsFor: "de canvi / de diners"
        ),
        Phrase(
            text: "N'hi ha molts.",
            translation: "There are lots of them.",
            deck: "Pronoms · Hi o en",
            focusNote: "NI A MOLS: n'hi runs together as 'ni', ha is a bare a, and the t of molts vanishes — MOLS.",
            situation: "How many castellers turn up on a Thursday.",
            aspect: .en,
            aspectNote: "Hi ha is 'there is', and the hi is nailed on. The moving part is the n' — 'of them' — so this is an en card wearing a hi. Before a vowel en becomes n'.",
            standsFor: "de castellers"
        ),
        Phrase(
            text: "Hi serem a les set.",
            translation: "We'll be there at seven.",
            deck: "Pronoms · Hi o en",
            focusNote: "i sə-RÈM ə ləs SET: serem is stressed on the end, and the vowel before it is a schwa.",
            aspect: .hi,
            aspectNote: "The square, the bar, the local — a place you will be at is hi. Note the order: hi, then the verb, then the time.",
            standsFor: "a la plaça"
        ),
        Phrase(
            text: "En parlem demà.",
            translation: "We'll talk about it tomorrow.",
            deck: "Pronoms · Hi o en",
            focusNote: "ən pər-LÈM də-MÀ: two schwas before two stressed syllables, and demà lands on the à.",
            aspect: .en,
            aspectNote: "Parlar takes de — parlar d'això — and a phrase with de in front becomes en. Compare pensar en → hi: the preposition the verb takes decides the pronoun.",
            standsFor: "d'això"
        ),
        Phrase(
            text: "Ho sé.",
            translation: "I know.",
            deck: "Pronoms · Hi o en",
            focusNote: "u SÉ: ho is said 'u' in Central Catalan — not 'ho', not 'o'. Two syllables, the second with a closed é.",
            aspect: .ho,
            aspectNote: "The odd one out. Not a place, not an amount, not a de-phrase: a whole idea — the thing you know — and a whole idea is ho.",
            standsFor: "això / que…"
        ),
    ]

    static let pronounsHoEl: [Phrase] = [
        Phrase(
            text: "Ho entenc.",
            translation: "I understand.",
            deck: "Pronoms · Ho o el",
            focusNote: "u ən-TENG: ho is 'u', and entenc ends on ng with a k after it — like 'tank' without the vowel.",
            aspect: .ho,
            aspectNote: "What you understand is everything that was just said — an idea, not a thing — so it is ho. Catalan says the object out; English leaves 'I understand' bare.",
            standsFor: "això que dius"
        ),
        Phrase(
            text: "El conec de la colla.",
            translation: "I know him from the colla.",
            deck: "Pronoms · Ho o el",
            focusNote: "əl ku-NÈK də lə KO-lyə: conec ends on a hard k, and colla has the lli of 'million'.",
            aspect: .el,
            aspectNote: "A particular person — en Pere — is el. Him, her, it, them: a thing you could point at takes el, la, els or les.",
            standsFor: "en Pere"
        ),
        Phrase(
            text: "La veig cada dia.",
            translation: "I see her every day.",
            deck: "Pronoms · Ho o el",
            focusNote: "lə BETCH KA-də DI-ə: the v of veig is a b, and it ends on the ch of 'church'.",
            aspect: .el,
            aspectNote: "Her — la Marta — is la, the feminine of el. Same job as el conec: a particular person stood in for.",
            standsFor: "la Marta"
        ),
        Phrase(
            text: "No ho sabia.",
            translation: "I didn't know that.",
            deck: "Pronoms · Ho o el",
            focusNote: "no u sə-BI-ə: ho is 'u' again, and sabia is stressed on the i with a schwa either side.",
            aspect: .ho,
            aspectNote: "'That' meaning the fact you have just been told is a whole idea, so ho. Compare la sabia — that would be knowing a particular song or answer.",
            standsFor: "que…"
        ),
        Phrase(
            text: "Els porto jo.",
            translation: "I'll bring them.",
            deck: "Pronoms · Ho o el",
            focusNote: "əls PÒR-tu JÒ: porto ends in u, and jo has the soft j of 'measure' — never a Spanish h.",
            situation: "Who brings the sandwiches to the assaig.",
            aspect: .el,
            aspectNote: "Them — els entrepans — is els, the plural of el. Jo at the end is the stress: I'll bring them, not someone else.",
            standsFor: "els entrepans"
        ),
        Phrase(
            text: "Ja ho faré.",
            translation: "I'll do it.",
            deck: "Pronoms · Ho o el",
            focusNote: "ja u fə-RÉ: ja has the soft j, ho is 'u', and faré is stressed on the end.",
            aspect: .ho,
            aspectNote: "'It' here is a task somebody has described — an idea, not an object — so ho. Ja in front softens it: I'll get to it.",
            standsFor: "això que em demanes"
        ),
        Phrase(
            text: "Les tinc a casa.",
            translation: "I've got them at home.",
            deck: "Pronoms · Ho o el",
            focusNote: "ləs TINK ə KA-zə: the s between vowels in casa is a z.",
            aspect: .el,
            aspectNote: "Them — les claus — is les, the feminine plural. Four forms for one job: el, la, els, les follow the noun's gender and number.",
            standsFor: "les claus"
        ),
        Phrase(
            text: "Hi anem junts?",
            translation: "Shall we go together?",
            deck: "Pronoms · Ho o el",
            focusNote: "i ə-NÈM JUNS: the t of junts drops, and junts has the soft j.",
            aspect: .hi,
            aspectNote: "The odd one out. The English has no 'there' in it, and the Catalan needs one: you are going to a place, and a place is hi.",
            standsFor: "a l'assaig"
        ),
    ]

    static let pronounsLiEl: [Phrase] = [
        Phrase(
            text: "Li dic que sí.",
            translation: "I'll tell him yes.",
            deck: "Pronoms · Li o el",
            focusNote: "li DIK kə SI: four short syllables, dic ending on a hard k.",
            aspect: .li,
            aspectNote: "You tell something *to* someone: dir a algú. The person it is said to is li, whatever you say. Never el dic.",
            standsFor: "a en Joan"
        ),
        Phrase(
            text: "L'ajudo amb la pinya.",
            translation: "I help him with the pinya.",
            deck: "Pronoms · Li o el",
            focusNote: "lə-JU-du əm lə PI-nyə: l'ajudo runs into one word with the soft j, and the b of amb is silent.",
            aspect: .el,
            aspectNote: "Ajudar takes the person straight, like English 'help him' — so el, elided to l' before the vowel. A trap the other way from trucar.",
            standsFor: "en Joan"
        ),
        Phrase(
            text: "Li truco després.",
            translation: "I'll ring her later.",
            deck: "Pronoms · Li o el",
            focusNote: "li TRU-ku dəs-PRÉS: truco ends in u, després is stressed on the end and keeps its s.",
            aspect: .li,
            aspectNote: "The trap in the other direction. English rings *her*; Catalan rings *to her* — trucar a algú — so it is li, never la truco.",
            standsFor: "a la Marta"
        ),
        Phrase(
            text: "El veig a l'assaig.",
            translation: "I'll see him at the assaig.",
            deck: "Pronoms · Li o el",
            focusNote: "əl BETCH ə lə-SATCH: two ch endings, and a l'assaig runs together as one word.",
            aspect: .el,
            aspectNote: "Veure takes the person straight: you see him, not to him. A particular person, seen — el.",
            standsFor: "en Pere"
        ),
        Phrase(
            text: "Els porto el cafè.",
            translation: "I'll bring them the coffee.",
            deck: "Pronoms · Li o el",
            focusNote: "əls PÒR-tu əl kə-FÈ: cafè is stressed on the è, open like 'fair'.",
            situation: "The band, after the soundcheck.",
            aspect: .li,
            aspectNote: "Els here is *to them* — the plural of li — and the coffee is what gets brought. The one place the two sets share a form: els is both 'them' and 'to them', and only the sentence tells you which.",
            standsFor: "als músics"
        ),
        Phrase(
            text: "Li agrada molt.",
            translation: "She likes it a lot.",
            deck: "Pronoms · Li o el",
            focusNote: "li ə-GRA-də MOL: the t of molt drops.",
            aspect: .li,
            aspectNote: "Agradar works backwards: the thing pleases *to* the person, so the person is li and the thing is the subject. She is never la here.",
            standsFor: "a la Marta"
        ),
        Phrase(
            text: "No els conec.",
            translation: "I don't know them.",
            deck: "Pronoms · Li o el",
            focusNote: "no əls ku-NÈK: conec ends on a hard k.",
            aspect: .el,
            aspectNote: "Els again, but the other job: these are the people you know, straight — them, not to them. Compare els porto el cafè, where els is to them.",
            standsFor: "els castellers nous"
        ),
        Phrase(
            text: "En tinc prou.",
            translation: "I've got enough.",
            deck: "Pronoms · Li o el",
            focusNote: "ən TINK PRÒU: prou is one gliding syllable, ò then u.",
            aspect: .en,
            aspectNote: "The odd one out. Not a person at all: an amount — enough of it — and an amount is en.",
            standsFor: "de temps"
        ),
    ]

    static let pronounsAll: [Phrase] = [
        Phrase(
            text: "Hi vaig amb bici.",
            translation: "I go there by bike.",
            deck: "Pronoms · Tot junt",
            focusNote: "i BATCH əm BI-si: the b of amb is silent before the b of bici.",
            aspect: .hi,
            aspectNote: "A place you go to — a la feina — is hi.",
            standsFor: "a la feina"
        ),
        Phrase(
            text: "En tinc dues.",
            translation: "I've got two.",
            deck: "Pronoms · Tot junt",
            focusNote: "ən TINK DU-əs: dues is two syllables, the second a schwa.",
            situation: "How many guitars you own.",
            aspect: .en,
            aspectNote: "An amount of something already named — two of them — is en. Dues, because guitarra is feminine.",
            standsFor: "de guitarres"
        ),
        Phrase(
            text: "Ho tinc clar.",
            translation: "I'm clear about it.",
            deck: "Pronoms · Tot junt",
            focusNote: "u TINK KLA: ho is 'u', and clar drops its final r.",
            aspect: .ho,
            aspectNote: "The thing you are clear about is a whole idea — a decision, a plan — so ho.",
            standsFor: "això"
        ),
        Phrase(
            text: "La conec.",
            translation: "I know her.",
            deck: "Pronoms · Tot junt",
            focusNote: "lə ku-NÈK: conec ends on a hard k.",
            aspect: .el,
            aspectNote: "A particular person, known straight: la for her.",
            standsFor: "l'Anna"
        ),
        Phrase(
            text: "Li he dit que vindré.",
            translation: "I've told him I'll come.",
            deck: "Pronoms · Tot junt",
            focusNote: "li É DIT kə bin-DRÉ: he is a bare é, and vindré has a b and lands on the end.",
            aspect: .li,
            aspectNote: "Told *to* him: dir a algú, so li. What you told him is the que-clause after.",
            standsFor: "a en Marc"
        ),
        Phrase(
            text: "Els he vist a la plaça.",
            translation: "I saw them in the square.",
            deck: "Pronoms · Tot junt",
            focusNote: "əls É BIST ə lə PLA-sə: vist has a b, and plaça ends on a schwa.",
            aspect: .el,
            aspectNote: "Them — the castellers — seen straight, so els is the direct one here. Today, so he vist rather than vaig veure.",
            standsFor: "els castellers"
        ),
        Phrase(
            text: "N'hi ha per a tots.",
            translation: "There's enough for everyone.",
            deck: "Pronoms · Tot junt",
            focusNote: "NI A pə-rə TOTS: n'hi ha runs as 'nia', and per a runs together.",
            situation: "The food at the sopar.",
            aspect: .en,
            aspectNote: "Hi ha with an n' on the front: the hi is fixed, the en is 'of it' — of the food. An en card, as in Hi o en.",
            standsFor: "de menjar"
        ),
        Phrase(
            text: "Hi serem.",
            translation: "We'll be there.",
            deck: "Pronoms · Tot junt",
            focusNote: "i sə-RÈM: stressed on the end, with an open è.",
            aspect: .hi,
            aspectNote: "A place you will be at is hi. The whole sentence is two words, and the first of them is the pronoun.",
            standsFor: "a la plaça"
        ),
    ]

    /// Quant: how much, on one scale. gens · gaire · una mica · bastant ·
    /// força · molt · moltíssim, least to most. Asked for with the scale
    /// written out — "No m'agrada gens" up to "M'agrada moltíssim" — and drilled
    /// on the gate: the English says how much, you pick the rung, then say it.
    /// Every rung is offered on every card, because the scale is the question.
    /// The second deck is the de rule: gens de, una mica de, molt de before a
    /// noun; bastant, força and gaire go straight onto it. Catalan-only.
    static let quantLike: [Phrase] = [
        Phrase(
            text: "M'agrada bastant.",
            translation: "I quite like it.",
            deck: "Quant · M'agrada",
            focusNote: "bəs-TAN: the first a is a schwa and the final t is silent.",
            aspect: .bastant,
            aspectNote: "'Quite' is bastant: fairly, more than a little."
        ),
        Phrase(
            text: "No m'agrada gens.",
            translation: "I don't like it at all.",
            deck: "Quant · M'agrada",
            focusNote: "gens is one syllable, ZHENS, open e. 'm'agrada' is mə-GRA-də: schwa, a soft g, a soft d, and a schwa to finish.",
            aspect: .gens,
            aspectNote: "'At all' is gens, and gens needs the no in front."
        ),
        Phrase(
            text: "M'agrada molt.",
            translation: "I like it a lot.",
            deck: "Quant · M'agrada",
            focusNote: "MOL: the t is silent after the l, and the l is dark.",
            aspect: .molt,
            aspectNote: "'A lot' is molt."
        ),
        Phrase(
            text: "T'agrada molt el vermut?",
            translation: "Do you like vermouth a lot?",
            deck: "Quant · M'agrada",
            focusNote: "tə-GRA-də ... bər-MUT: the v of vermut is a b, and its final t is said.",
            aspect: .molt,
            aspectNote: "'A lot' is molt."
        ),
        Phrase(
            text: "No m'agrada gaire.",
            translation: "I don't like it much.",
            deck: "Quant · M'agrada",
            focusNote: "GAI-rə: one glide and a schwa, never 'GAY-ray'. 'm'agrada' is mə-GRA-də: schwa, a soft g, a soft d, and a schwa to finish.",
            aspect: .gaire,
            aspectNote: "'Not much' is gaire. It only lives in negatives: no … gaire."
        ),
        Phrase(
            text: "No m'agrada gens el soroll.",
            translation: "I don't like noise at all.",
            deck: "Quant · M'agrada",
            focusNote: "su-ROLL: the o before the stress rises to u, and the ll is the palatal one.",
            aspect: .gens,
            aspectNote: "'At all' is gens, behind no."
        ),
        Phrase(
            text: "M'agrada moltíssim.",
            translation: "I really love it.",
            deck: "Quant · M'agrada",
            focusNote: "mul-TI-sim: the o rises to u, and the t comes back.",
            aspect: .moltissim,
            aspectNote: "'Really love it' is the top rung, moltíssim."
        ),
        Phrase(
            text: "M'agrada una mica.",
            translation: "I like it a little.",
            deck: "Quant · M'agrada",
            focusNote: "U-nə MI-kə: both final a's are schwas.",
            aspect: .unaMica,
            aspectNote: "'A little' is una mica, the low rung that still says yes."
        ),
        Phrase(
            text: "M'agraden moltíssim els castells.",
            translation: "I really love the castells.",
            deck: "Quant · M'agrada",
            focusNote: "mul-TI-sim əls kəs-TELLS: the ll is palatal and the s after it is crisp.",
            aspect: .moltissim,
            aspectNote: "'Really love' is moltíssim, the top of the scale."
        ),
        Phrase(
            text: "M'agrada força.",
            translation: "I like it a fair bit.",
            deck: "Quant · M'agrada",
            focusNote: "FOR-sə: open o, a tapped r, the ç an s, a schwa to end.",
            aspect: .forca,
            aspectNote: "'A fair bit' is força, a notch above bastant and very Catalan."
        ),
        Phrase(
            text: "Ens agrada força aquest barri.",
            translation: "We like this neighbourhood a fair bit.",
            deck: "Quant · M'agrada",
            focusNote: "ən-zə-GRA-də: the s of ens buzzes into the vowel. ə-KES BA-ri: before a consonant aquest drops its t.",
            aspect: .forca,
            aspectNote: "'A fair bit' is força."
        ),
        Phrase(
            text: "No m'agraden gaire les festes.",
            translation: "I don't like parties much.",
            deck: "Quant · M'agrada",
            focusNote: "mə-GRA-dən: plural because festes is. GAI-rə, then FES-təs.",
            aspect: .gaire,
            aspectNote: "'Not much' is gaire, behind no; m'agraden because the festes are plural."
        ),
    ]
    static let quantAmounts: [Phrase] = [
        Phrase(
            text: "Hi ha bastant gent avui.",
            translation: "There are quite a few people today.",
            deck: "Quant · De o no",
            focusNote: "bəs-TAN ZHEN ə-BUI: the t of bastant is silent, and avui's v is a b.",
            aspect: .bastant,
            aspectNote: "'Quite a few' is bastant, and bastant goes straight onto the noun with no de."
        ),
        Phrase(
            text: "No tinc gens de temps.",
            translation: "I've got no time at all.",
            deck: "Quant · De o no",
            focusNote: "TING ZHENS də TEMS: the c of tinc fades before the g, and the p of temps is silent.",
            aspect: .gens,
            aspectNote: "'No … at all' is gens, and gens takes de before the noun."
        ),
        Phrase(
            text: "Hi havia moltíssima gent.",
            translation: "There were loads and loads of people.",
            deck: "Quant · De o no",
            focusNote: "mul-TI-si-mə ZHEN: moltíssima agrees with gent, which is feminine.",
            aspect: .moltissim,
            aspectNote: "'Loads and loads' is moltíssim, here moltíssima to agree with gent."
        ),
        Phrase(
            text: "Una mica de sucre, si us plau.",
            translation: "A little sugar, please.",
            deck: "Quant · De o no",
            focusNote: "U-nə MI-kə də SU-krə: three schwas, and 'si us plau' runs as 'sius PLAU'.",
            aspect: .unaMica,
            aspectNote: "'A little' is una mica, and una mica takes de."
        ),
        Phrase(
            text: "No queda gens de llet.",
            translation: "There's no milk left at all.",
            deck: "Quant · De o no",
            focusNote: "KE-də ZHENS də LLET: the ll is palatal and the final t is said.",
            aspect: .gens,
            aspectNote: "'No … at all' is gens de, behind no."
        ),
        Phrase(
            text: "Tinc força feina aquesta setmana.",
            translation: "I've got a fair bit of work this week.",
            deck: "Quant · De o no",
            focusNote: "FOR-sə FEI-nə: open o, and ei is one glide. sən-MA-nə: the t of setmana turns into an n.",
            aspect: .forca,
            aspectNote: "'A fair bit' is força, straight onto the noun, no de."
        ),
        Phrase(
            text: "No hi ha gaire gent.",
            translation: "There aren't many people.",
            deck: "Quant · De o no",
            focusNote: "GAI-rə ZHEN: the t of gent is silent.",
            aspect: .gaire,
            aspectNote: "'Not many' is gaire, behind no, with no de."
        ),
        Phrase(
            text: "Necessito bastant temps.",
            translation: "I need quite a lot of time.",
            deck: "Quant · De o no",
            focusNote: "nə-sə-SI-tu: two schwas, and the final o is a u. bəs-TAN TEMS.",
            aspect: .bastant,
            aspectNote: "'Quite a lot' is bastant, with no de."
        ),
        Phrase(
            text: "Hi ha molt de soroll.",
            translation: "There's a lot of noise.",
            deck: "Quant · De o no",
            focusNote: "MOL də su-ROLL: the t of molt is silent, and the l runs into de.",
            aspect: .molt,
            aspectNote: "'A lot of' is molt de before a noun you can't count, like soroll or temps."
        ),
        Phrase(
            text: "Vols una mica de pa?",
            translation: "Do you want a little bread?",
            deck: "Quant · De o no",
            focusNote: "BOLS U-nə MI-kə də PA: the v of vols is a b.",
            aspect: .unaMica,
            aspectNote: "'A little' is una mica de."
        ),
    ]
    static let quantAll: [Phrase] = [
        Phrase(
            text: "Parles força bé el català.",
            translation: "You speak Catalan pretty well.",
            deck: "Quant · Tot junt",
            focusNote: "PAR-ləs FOR-sə BE əl kə-tə-LA: three schwas in a row in català.",
            aspect: .forca,
            aspectNote: "'Pretty well' is força bé, a notch over bastant."
        ),
        Phrase(
            text: "Avui fa molt de fred.",
            translation: "It's very cold today.",
            deck: "Quant · Tot junt",
            focusNote: "FA MOL də FRET: the final d of fred is said as a t.",
            aspect: .molt,
            aspectNote: "'Very cold' is molt de fred: fred is a noun here, so molt de."
        ),
        Phrase(
            text: "Tinc moltíssima gana.",
            translation: "I'm absolutely starving.",
            deck: "Quant · Tot junt",
            focusNote: "mul-TI-si-mə GA-nə: gana is feminine, so the scale word agrees.",
            aspect: .moltissim,
            aspectNote: "'Absolutely' is the top rung, moltíssima because gana is feminine."
        ),
        Phrase(
            text: "Estic una mica cansat.",
            translation: "I'm a bit tired.",
            deck: "Quant · Tot junt",
            focusNote: "əs-TI-GU-nə MI-kə kən-SAT: the c of estic turns to a g running into una, and the t of cansat is said.",
            aspect: .unaMica,
            aspectNote: "'A bit' is una mica, and before an adjective there's no de."
        ),
        Phrase(
            text: "Ho trobo una mica car.",
            translation: "I find it a bit pricey.",
            deck: "Quant · Tot junt",
            focusNote: "u TRO-bu: ho is said u, and the final o of trobo is a u too.",
            aspect: .unaMica,
            aspectNote: "'A bit' is una mica, with no de before an adjective."
        ),
        Phrase(
            text: "No tinc gaire gana.",
            translation: "I'm not very hungry.",
            deck: "Quant · Tot junt",
            focusNote: "GAI-rə GA-nə: two schwas at the ends.",
            aspect: .gaire,
            aspectNote: "'Not very' is gaire, behind no."
        ),
        Phrase(
            text: "No fa gens de calor.",
            translation: "It isn't hot at all.",
            deck: "Quant · Tot junt",
            focusNote: "kə-LO: the final r is silent, as in most -or words.",
            aspect: .gens,
            aspectNote: "'At all' is gens de, behind no."
        ),
        Phrase(
            text: "Estic bastant bé.",
            translation: "I'm quite well.",
            deck: "Quant · Tot junt",
            focusNote: "bəs-TAM BE: the n of bastant turns to m before the b.",
            aspect: .bastant,
            aspectNote: "'Quite' is bastant."
        ),
        Phrase(
            text: "No és gaire car.",
            translation: "It's not very expensive.",
            deck: "Quant · Tot junt",
            focusNote: "NO ES GAI-rə KAR: the final r of car is said.",
            aspect: .gaire,
            aspectNote: "'Not very' is gaire, behind no."
        ),
        Phrase(
            text: "M'ha agradat moltíssim.",
            translation: "I absolutely loved it.",
            deck: "Quant · Tot junt",
            focusNote: "mə-grə-DAT: the two a's of m'ha agradat run together, and the final t is said.",
            aspect: .moltissim,
            aspectNote: "'Absolutely loved' is moltíssim."
        ),
        Phrase(
            text: "És força lluny.",
            translation: "It's pretty far.",
            deck: "Quant · Tot junt",
            focusNote: "FOR-sə LLUNY: palatal ll at the start, ny at the end.",
            aspect: .forca,
            aspectNote: "'Pretty far' is força lluny."
        ),
    ]

    // MARK: - Spanish · the shape of the past

    /// The imperfect, drilled as *the line*. Every card here is a stretch of
    /// past time — a habit, a state, a background — and nearly every one ends
    /// in -aba or -ía, which is the association the deck exists to build. Only
    /// ser, ir and ver escape those two endings, and the one card that uses one
    /// of them (íbamos) says so in its own aspectNote rather than hiding it.
    ///
    /// Eight cards, not fourteen, and every one of them a sentence you would
    /// actually say to someone — a shorter deck you finish beats a longer one
    /// you abandon, and a card about somebody's grandfather's hat was never
    /// going to come out of your mouth in a café.
    static let pastLine: [Phrase] = [
        Phrase(
            text: "Antes trabajaba desde casa.",
            translation: "I used to work from home.",
            deck: "Pasado · La línea",
            language: .spanish,
            focusNote: "tra-ba-JA-ba, stressed on the -JA-. Both b's are the soft b Spanish uses between vowels, closer to a v made with two lips.",
            aspect: .line,
            aspectNote: "'Antes' with no end date on it is a stretch, not an event. The -aba is the line."
        ),
        Phrase(
            text: "Estaba cansado y no quería salir.",
            translation: "I was tired and I didn't want to go out.",
            deck: "Pasado · La línea",
            language: .spanish,
            focusNote: "es-TA-ba and que-RÍ-a. The accent on the í is what breaks it away from the a — three syllables, not two.",
            aspect: .line,
            aspectNote: "Two states, neither with an edge. Both are lines."
        ),
        Phrase(
            text: "No me gustaba nada el café solo.",
            translation: "I didn't like black coffee at all.",
            deck: "Pasado · La línea",
            language: .spanish,
            focusNote: "gus-TA-ba keeps every unstressed vowel full — 'gustaba' is goo-STA-ba, never 'guh-STA-buh'.",
            aspect: .line,
            aspectNote: "How things stood, over years. -aba, so a line."
        ),
        Phrase(
            text: "Los sábados íbamos al mercado.",
            translation: "On Saturdays we used to go to the market.",
            deck: "Pasado · La línea",
            language: .spanish,
            focusNote: "Í-ba-mos is front-stressed, and the b is soft. 'Mercado' has a soft d you barely touch.",
            aspect: .line,
            aspectNote: "'Los sábados' is a habit, and habits have no edges. 'Íbamos' is one of only three verbs — ser, ir, ver — that skip -aba and -ía."
        ),
        Phrase(
            text: "Hacía mucho calor aquel día.",
            translation: "It was very hot that day.",
            deck: "Pasado · La línea",
            language: .spanish,
            focusNote: "a-CÍ-a: the h is silent and the c is the Castilian th. Three syllables, stressed on the í.",
            aspect: .line,
            aspectNote: "Weather is scenery, and scenery is a line — even when the day it describes is one closed day."
        ),
        Phrase(
            text: "Mientras cocinaba, escuchaba la radio.",
            translation: "While I was cooking, I listened to the radio.",
            deck: "Pasado · La línea",
            language: .spanish,
            focusNote: "co-ci-NA-ba: the second c is the Castilian th. Two -aba endings in a row, stressed on the -NA- and the -CHA-.",
            aspect: .line,
            aspectNote: "Two lines running side by side, neither of them with an edge."
        ),
        Phrase(
            text: "Ayer acabé muy tarde.",
            translation: "I finished very late yesterday.",
            deck: "Pasado · La línea",
            language: .spanish,
            focusNote: "a-ca-BÉ throws the stress right onto the end, which is what tells a dot from a line by ear.",
            aspect: .dot,
            aspectNote: "The odd one in this deck. Yesterday is a shut box, so one finished go is a dot."
        ),
        Phrase(
            text: "El fin de semana pasado no salimos porque llovía.",
            translation: "Last weekend we didn't go out because it was raining.",
            deck: "Pasado · La línea",
            language: .spanish,
            focusNote: "sa-LI-mos then llo-VÍ-a — the ll opens on a y and the v is the soft b.",
            aspect: .both,
            aspectNote: "The rain was already running when the decision not to go out landed in it."
        ),
    ]

    // MARK: - Spanish · the dot

    /// The preterite, drilled as *the dot*: an event in a past with a box round
    /// it. The hard cases are in on purpose — 'viví muchos años', 'no pude
    /// dormir en toda la noche' — because the mistake everyone makes is to
    /// think length decides it when what decides it is whether the ends are
    /// closed.
    static let pastDot: [Phrase] = [
        Phrase(
            text: "Anoche me acosté muy tarde.",
            translation: "I went to bed very late last night.",
            deck: "Pasado · El punto",
            language: .spanish,
            focusNote: "a-cos-TÉ ends on the stressed é. 'Anoche' has the ch of church.",
            aspect: .dot,
            aspectNote: "Last night is shut. One going-to-bed, one dot."
        ),
        Phrase(
            text: "Se me cayó el móvil.",
            translation: "I dropped my phone.",
            deck: "Pasado · El punto",
            language: .spanish,
            focusNote: "ca-YÓ lands hard on the ó. MÓ-vil is front-stressed with a soft v.",
            usageNote: "Spanish puts it as 'the phone fell on me' — the 'se me' is what makes it an accident rather than something you did.",
            aspect: .dot,
            aspectNote: "One instant with both ends shut."
        ),
        Phrase(
            text: "El tren llegó con veinte minutos de retraso.",
            translation: "The train arrived twenty minutes late.",
            deck: "Pasado · El punto",
            language: .spanish,
            focusNote: "lle-GÓ opens on a y and ends on the stressed ó. The r of retraso is a single tap.",
            aspect: .dot,
            aspectNote: "The train arrives once. Twenty minutes is how late it was, not how long it took."
        ),
        Phrase(
            text: "Viví muchos años en Inglaterra.",
            translation: "I lived in England for many years.",
            deck: "Pasado · El punto",
            language: .spanish,
            focusNote: "vi-VÍ ends on the stressed í, and both v's are the soft b. 'Inglaterra' rolls its rr.",
            aspect: .dot,
            aspectNote: "Years and years, and still a dot: you left, so both ends are shut. Length is not what decides."
        ),
        Phrase(
            text: "Fuimos a Girona el fin de semana pasado.",
            translation: "We went to Girona last weekend.",
            deck: "Pasado · El punto",
            language: .spanish,
            focusNote: "'Fuimos' is two syllables, FUI-mos. The g of Girona is throaty in Spanish, not the soft j Catalan gives it.",
            aspect: .dot,
            aspectNote: "A weekend with both ends shut. One trip, one dot."
        ),
        Phrase(
            text: "¿Qué te dijo?",
            translation: "What did he say to you?",
            deck: "Pasado · El punto",
            language: .spanish,
            focusNote: "DI-jo is front-stressed and the j is throaty, from the back of the mouth.",
            aspect: .dot,
            aspectNote: "One thing said, once."
        ),
        Phrase(
            text: "No pude dormir en toda la noche.",
            translation: "I couldn't sleep all night.",
            deck: "Pasado · El punto",
            language: .spanish,
            focusNote: "PU-de is front-stressed with a soft d; dor-MIR rolls the r at the end.",
            aspect: .dot,
            aspectNote: "A whole night, and still a dot: the night is over, so the box is shut."
        ),
        Phrase(
            text: "Estaba en una reunión y no lo vi.",
            translation: "I was in a meeting and I didn't see it.",
            deck: "Pasado · El punto",
            language: .spanish,
            focusNote: "re-u-NIÓN is four syllables ending on the stressed ó. 'Vi' is one syllable.",
            aspect: .both,
            aspectNote: "The meeting was running — the line — and the not-seeing is the dot inside it."
        ),
    ]

    // MARK: - Spanish · both at once

    /// The three-way test, and the deck that matters most: nothing in the name
    /// tells you the answer. A line with a dot cutting across it is the case
    /// the cards lean on hardest, but there are plain dots and plain lines in
    /// here too, so the question is real every time.
    static let pastMixed: [Phrase] = [
        Phrase(
            text: "Estaba duchándome cuando sonó el timbre.",
            translation: "I was in the shower when the doorbell rang.",
            deck: "Pasado · Punto o línea",
            language: .spanish,
            focusNote: "du-CHÁN-do-me carries the ch of church; so-NÓ lands on the end.",
            aspect: .both,
            aspectNote: "The shower is the line and the bell is the dot cutting across it. This is the past continuous case."
        ),
        Phrase(
            text: "Iba a llamarte, pero me quedé dormido.",
            translation: "I was going to call you, but I fell asleep.",
            deck: "Pasado · Punto o línea",
            language: .spanish,
            focusNote: "'Iba a' runs into one long a. que-DÉ ends on the stress.",
            aspect: .both,
            aspectNote: "The intention was running when sleep cut it off. 'Iba' is one of the three verbs with no -aba or -ía."
        ),
        Phrase(
            text: "Ayer estuvo lloviendo todo el día.",
            translation: "It rained all day yesterday.",
            deck: "Pasado · Punto o línea",
            language: .spanish,
            focusNote: "es-TU-vo with a soft v, then llo-VIEN-do opening on a y.",
            aspect: .dot,
            aspectNote: "All day, and a dot: yesterday is a closed box, so what happened inside it is closed too."
        ),
        Phrase(
            text: "Cuando llegamos, no había nadie.",
            translation: "When we arrived, there was nobody there.",
            deck: "Pasado · Punto o línea",
            language: .spanish,
            focusNote: "lle-GA-mos then a-BÍ-a — silent h, soft b, stress on the í.",
            usageNote: "Worth keeping apart: 'había nadie' is haber's own imperfect, the line; 'había ido' would be the pluperfect.",
            aspect: .both,
            aspectNote: "Arriving is the dot; the empty room was already the case, so it is the line."
        ),
        Phrase(
            text: "De pequeño no comía verdura.",
            translation: "As a child I didn't eat vegetables.",
            deck: "Pasado · Punto o línea",
            language: .spanish,
            focusNote: "pe-QUE-ño has the ñ; co-MÍ-a is three syllables with the stress on the í.",
            aspect: .line,
            aspectNote: "A childhood-long state of affairs. No edges, so a line."
        ),
        Phrase(
            text: "La conocí hace diez años.",
            translation: "I met her ten years ago.",
            deck: "Pasado · Punto o línea",
            language: .spanish,
            focusNote: "co-no-CÍ ends on the stressed í, and the c before it is the Castilian th. 'Diez' ends on one too.",
            aspect: .dot,
            aspectNote: "Meeting someone happens once. Ten years ago is a shut box."
        ),
        Phrase(
            text: "Antes quedábamos aquí cada viernes.",
            translation: "We used to meet here every Friday.",
            deck: "Pasado · Punto o línea",
            language: .spanish,
            focusNote: "que-DÁ-ba-mos is four syllables with the stress written on the á.",
            aspect: .line,
            aspectNote: "'Cada viernes' is a habit, and a habit is a line however long ago it stopped."
        ),
        Phrase(
            text: "Aquel verano toqué en un grupo.",
            translation: "That summer I played in a band.",
            deck: "Pasado · Punto o línea",
            language: .spanish,
            focusNote: "to-QUÉ throws the stress onto the end, and the qu is a clean k with no w in it.",
            aspect: .dot,
            aspectNote: "A whole summer, and a dot: 'aquel verano' puts a box round it. Length is not what decides."
        ),
    ]

    // MARK: - Spanish · an event before the event

    /// The pluperfect: something already over by the past moment you are
    /// talking about. Its name deliberately leaves the dot-and-line picture,
    /// because what it is measured against varies — 'cuando llegué' is a dot,
    /// 'no lo sabía' is a line, and 'nunca había visto' names no moment at all.
    static let pastPerfectDeck: [Phrase] = [
        Phrase(
            text: "Cuando llegué, ya se habían ido.",
            translation: "When I arrived, they had already left.",
            deck: "Pasado · Antes de aquello",
            language: .spanish,
            focusNote: "lle-GÉ ends on the stress; a-BÍ-an has a silent h and a soft b.",
            aspect: .pastPerfect,
            aspectNote: "Their leaving was over before you got there. Your arrival is the moment; the leaving sits behind it."
        ),
        Phrase(
            text: "No pude entrar porque había perdido las llaves.",
            translation: "I couldn't get in because I had lost my keys.",
            deck: "Pasado · Antes de aquello",
            language: .spanish,
            focusNote: "a-BÍ-a per-DI-do — silent h, and both d's are soft.",
            aspect: .pastPerfect,
            aspectNote: "Losing them came first, being locked out second."
        ),
        Phrase(
            text: "Nunca había visto una cosa así.",
            translation: "I had never seen anything like it.",
            deck: "Pasado · Antes de aquello",
            language: .spanish,
            focusNote: "'Visto' is front-stressed with a soft v. a-SÍ ends on the stressed í.",
            aspect: .pastPerfect,
            aspectNote: "Nothing here names the moment it is measured against — only that everything up to it was empty. That is why the shape is an event before *the* event, not before a dot."
        ),
        Phrase(
            text: "Ya habíamos cenado cuando llamaste.",
            translation: "We had already had dinner when you called.",
            deck: "Pasado · Antes de aquello",
            language: .spanish,
            focusNote: "a-BÍ-a-mos is four syllables; the c of cenado is the Castilian th.",
            aspect: .pastPerfect,
            aspectNote: "Dinner was finished before the phone rang."
        ),
        Phrase(
            text: "Cuando salimos, ya había parado de llover.",
            translation: "When we left, it had already stopped raining.",
            deck: "Pasado · Antes de aquello",
            language: .spanish,
            focusNote: "pa-RA-do has a single tapped r and a soft d; llo-VER opens on a y.",
            aspect: .pastPerfect,
            aspectNote: "The rain stopped first; you went out into what it left behind."
        ),
        Phrase(
            text: "No lo sabía porque nadie me lo había dicho.",
            translation: "I didn't know because nobody had told me.",
            deck: "Pasado · Antes de aquello",
            language: .spanish,
            focusNote: "sa-BÍ-a and a-BÍ-a rhyme, both with the stress on the í.",
            aspect: .pastPerfect,
            aspectNote: "The moment this is measured against is a line — not knowing — and not a dot at all. This is the card the old name got wrong."
        ),
        Phrase(
            text: "Ayer perdí las llaves.",
            translation: "Yesterday I lost my keys.",
            deck: "Pasado · Antes de aquello",
            language: .spanish,
            focusNote: "per-DÍ ends on the stressed í; 'llaves' opens on a y and has a soft v.",
            aspect: .dot,
            aspectNote: "Nothing behind it — just the loss, on a day that is shut."
        ),
        Phrase(
            text: "De joven trabajaba en un bar.",
            translation: "When I was young I worked in a bar.",
            deck: "Pasado · Antes de aquello",
            language: .spanish,
            focusNote: "The j of joven is throaty; tra-ba-JA-ba puts the stress on the -JA-.",
            aspect: .line,
            aspectNote: "A stretch of years with no edges. The line, not an event before anything."
        ),
    ]

    // MARK: - Spanish · today or yesterday

    /// Four minimal pairs, and the pairs are the whole deck: the sentences are
    /// otherwise identical and the time word is all that decides. Breaking a
    /// pair up costs the deck its point.
    ///
    /// Spain-specific — Latin American Spanish would use the preterite on both
    /// sides of every pair here.
    static let presentPerfectDeck: [Phrase] = [
        Phrase(
            text: "Hoy he comido demasiado.",
            translation: "I've eaten too much today.",
            deck: "Pasado · Hoy o ayer",
            language: .spanish,
            focusNote: "'He' is just EH — the h is silent. co-MI-do has a soft d.",
            aspect: .presentPerfect,
            aspectNote: "'Hoy' has now inside it, so the bracket is still open."
        ),
        Phrase(
            text: "Ayer comí demasiado.",
            translation: "I ate too much yesterday.",
            deck: "Pasado · Hoy o ayer",
            language: .spanish,
            focusNote: "co-MÍ ends on the stressed í. Same verb as its pair, different ending, different day.",
            aspect: .dot,
            aspectNote: "Same sentence, shut box. Change hoy to ayer and Spain changes the tense with it."
        ),
        Phrase(
            text: "Esta semana he trabajado mucho.",
            translation: "I've worked a lot this week.",
            deck: "Pasado · Hoy o ayer",
            language: .spanish,
            focusNote: "tra-ba-JA-do with a throaty j and a soft d at the end.",
            aspect: .presentPerfect,
            aspectNote: "This week is not over, so now is still inside it."
        ),
        Phrase(
            text: "La semana pasada trabajé mucho.",
            translation: "I worked a lot last week.",
            deck: "Pasado · Hoy o ayer",
            language: .spanish,
            focusNote: "tra-ba-JÉ throws the stress right to the end — that shift is the whole difference you can hear.",
            aspect: .dot,
            aspectNote: "'Pasada' shuts the bracket, and a shut bracket is a dot."
        ),
        Phrase(
            text: "Esta mañana he hablado con ella.",
            translation: "I've spoken to her this morning.",
            deck: "Pasado · Hoy o ayer",
            language: .spanish,
            focusNote: "Both h's are silent: 'he hablado' is eh-a-BLA-do. 'Mañana' has the ñ.",
            aspect: .presentPerfect,
            aspectNote: "This morning is still today, so it stays in the bracket."
        ),
        Phrase(
            text: "Anoche hablé con ella.",
            translation: "I spoke to her last night.",
            deck: "Pasado · Hoy o ayer",
            language: .spanish,
            focusNote: "a-BLÉ is two syllables ending on the stress, with the h silent.",
            aspect: .dot,
            aspectNote: "Last night ended and today began. Outside the bracket."
        ),
        Phrase(
            text: "Este año hemos viajado poco.",
            translation: "We haven't travelled much this year.",
            deck: "Pasado · Hoy o ayer",
            language: .spanish,
            focusNote: "'Hemos' is EH-mos; vi-a-JA-do has the throaty j.",
            aspect: .presentPerfect,
            aspectNote: "The year still has now in it, so the line reaches you."
        ),
        Phrase(
            text: "El año pasado viajamos poco.",
            translation: "We didn't travel much last year.",
            deck: "Pasado · Hoy o ayer",
            language: .spanish,
            focusNote: "vi-a-JA-mos keeps the stress in the middle. No auxiliary to lean on this time.",
            aspect: .dot,
            aspectNote: "Last year is shut. Same sentence, other side of the bracket."
        ),
    ]

    // MARK: - Spanish · all five at once

    /// Every shape in one deck, which is the only place the full question gets
    /// asked: `aspectChoices` offers what the queue contains, so this is the
    /// deck where all five buttons appear. The others each narrow it.
    static let pastMixedAll: [Phrase] = [
        Phrase(
            text: "Hoy hemos hecho un buen ensayo.",
            translation: "We've had a good rehearsal today.",
            deck: "Pasado · Todo junto",
            language: .spanish,
            focusNote: "'Hemos hecho' is EH-mos EH-cho — both h's silent, and the ch is the ch of church.",
            aspect: .presentPerfect,
            aspectNote: "'Hoy' keeps the bracket open, so the line reaches now."
        ),
        Phrase(
            text: "Cuando llegué ya habían empezado.",
            translation: "When I arrived they had already started.",
            deck: "Pasado · Todo junto",
            language: .spanish,
            focusNote: "lle-GÉ then a-BÍ-an. 'Empezado' carries the Castilian th in the middle.",
            aspect: .pastPerfect,
            aspectNote: "Your arrival is the dot; the start is the event sitting behind it."
        ),
        Phrase(
            text: "Estaba leyendo cuando se fue la luz.",
            translation: "I was reading when the power went out.",
            deck: "Pasado · Todo junto",
            language: .spanish,
            focusNote: "es-TA-ba le-YEN-do — the y is a light j. 'Luz' ends on the th.",
            aspect: .both,
            aspectNote: "The reading is the line and the power cut is the dot across it. This is the past continuous case."
        ),
        Phrase(
            text: "Hacía frío y no había nadie en la calle.",
            translation: "It was cold and there was nobody in the street.",
            deck: "Pasado · Todo junto",
            language: .spanish,
            focusNote: "a-CÍ-a and a-BÍ-a rhyme, both with silent h. 'Calle' ends on a y.",
            aspect: .line,
            aspectNote: "Pure scenery, twice over. 'Había' here is the line — haber's own imperfect — not a perfect."
        ),
        Phrase(
            text: "El lunes pasado fui al médico.",
            translation: "Last Monday I went to the doctor.",
            deck: "Pasado · Todo junto",
            language: .spanish,
            focusNote: "'Fui' is one syllable. MÉ-di-co is stressed on the first and its d is soft.",
            aspect: .dot,
            aspectNote: "A named, finished day. One visit, one dot."
        ),
        Phrase(
            text: "¿Ya has desayunado?",
            translation: "Have you had breakfast yet?",
            deck: "Pasado · Todo junto",
            language: .spanish,
            focusNote: "'Has' is AS, and de-sa-yu-NA-do puts the stress on the -NA-.",
            aspect: .presentPerfect,
            aspectNote: "'Ya' asks about how things stand right now, which is what keeps it inside the bracket."
        ),
        Phrase(
            text: "Estuvimos dos horas esperando.",
            translation: "We waited for two hours.",
            deck: "Pasado · Todo junto",
            language: .spanish,
            focusNote: "es-tu-VI-mos with a soft b, and the h of horas is silent.",
            aspect: .dot,
            aspectNote: "Two hours with both ends shut. Length never decides it — edges do."
        ),
        Phrase(
            text: "No fui porque no me habían invitado.",
            translation: "I didn't go because they hadn't invited me.",
            deck: "Pasado · Todo junto",
            language: .spanish,
            focusNote: "a-BÍ-an in-vi-TA-do — silent h, and both v's are the soft b.",
            aspect: .pastPerfect,
            aspectNote: "Not being invited came before not going. The reason sits one step further back."
        ),
    ]

    // MARK: - Spanish · ahead of now

    /// The plain future, -é on the whole infinitive: promises and forecasts,
    /// with a present and a conditional in among them so the name of the deck
    /// never answers the question.
    static let futureTomorrow: [Phrase] = [
        Phrase(
            text: "Mañana te llamaré.",
            translation: "I'll call you tomorrow.",
            deck: "Futuro · Mañana",
            language: .spanish,
            focusNote: "lla-ma-RÉ: the stress runs to the end, which is the future's home. The ll is the y-ish sound of Spain.",
            aspect: .will,
            aspectNote: "A promise about a moment ahead of now. The Spanish future is the whole infinitive with the ending on the end: llamar + é."
        ),
        Phrase(
            text: "Esta tarde lloverá.",
            translation: "It'll rain this afternoon.",
            deck: "Futuro · Mañana",
            language: .spanish,
            focusNote: "llo-ve-RÁ, three syllables landing on the last. The v is the soft b.",
            aspect: .will,
            aspectNote: "A forecast is the future at its plainest: ahead, and you're saying it'll come. Llover + á."
        ),
        Phrase(
            text: "Tendremos tiempo.",
            translation: "We'll have time.",
            deck: "Futuro · Mañana",
            language: .spanish,
            focusNote: "ten-DRE-mos: tener shortens to tendr- before the ending. 'Tiempo' is TIEM-po, the ie one glide.",
            aspect: .will,
            aspectNote: "Tener is one of the handful that shorten before the ending — tendré, tendrás, tendrá — but the ending is the same -emos."
        ),
        Phrase(
            text: "Estaré en el ensayo a las ocho.",
            translation: "I'll be at the rehearsal at eight.",
            deck: "Futuro · Mañana",
            language: .spanish,
            focusNote: "es-ta-RÉ, en-SA-yo: the y is a light j. 'Ocho' has the ch of church.",
            aspect: .will,
            aspectNote: "Where you'll be is estar, and its future is estaré. Catalan says this with ser — seré a l'assaig."
        ),
        Phrase(
            text: "Mañana voy al mercado.",
            translation: "Tomorrow I'm going to the market.",
            deck: "Futuro · Mañana",
            language: .spanish,
            focusNote: "VOY is one syllable with a soft b. mer-CA-do, the d between vowels a soft th.",
            aspect: .now,
            aspectNote: "The odd one out: a plan already in the diary is said in the present. 'Voy a ir' would work too, but the plain present is what people say."
        ),
        Phrase(
            text: "Todo irá bien, no te preocupes.",
            translation: "It'll be fine, don't worry.",
            deck: "Futuro · Mañana",
            language: .spanish,
            focusNote: "i-RÁ is two syllables landing on the á. pre-o-CU-pes, four of them, the c a hard k.",
            aspect: .will,
            aspectNote: "Irá is the future — ahead, and promised. (No te preocupes is a subjunctive doing the negative command; the Subjuntivo decks come back to it.)",
            indicative: "no te preocupes → no te preocupas"
        ),
        Phrase(
            text: "Me encantaría ir, pero no puedo.",
            translation: "I'd love to come, but I can't.",
            deck: "Futuro · Mañana",
            language: .spanish,
            focusNote: "en-can-ta-RÍ-a, the stress on the í. 'Puedo' is PUE-do, the ue one glide.",
            aspect: .would,
            aspectNote: "The odd one out: -ía is the conditional — a wish in a world where you could. The 'but' is the giveaway."
        ),
        Phrase(
            text: "Serán las diez.",
            translation: "It must be about ten o'clock.",
            deck: "Futuro · Mañana",
            language: .spanish,
            focusNote: "se-RÁN lands on the án. 'Diez' ends on the th of 'thin'.",
            aspect: .will,
            aspectNote: "A guess about now, said in the future: Spanish reaches for -án to mean 'must be'. Catalan does this with deuen ser instead — one of the few places the twins part company."
        ),
    ]

    /// Present or future, in pairs: the diary says present, a guess says
    /// future. Four pairs and nothing else.
    static let futureFixed: [Phrase] = [
        Phrase(
            text: "Mañana tengo ensayo.",
            translation: "I have rehearsal tomorrow.",
            deck: "Futuro · Ya está decidido",
            language: .spanish,
            focusNote: "TEN-go en-SA-yo — the g of tengo is hard, the y a light j.",
            aspect: .now,
            aspectNote: "In the diary already, so it's the present. English says 'I have', and so does Spanish."
        ),
        Phrase(
            text: "La semana que viene tendré más tiempo.",
            translation: "I'll have more time next week.",
            deck: "Futuro · Ya está decidido",
            language: .spanish,
            focusNote: "VIE-ne, then ten-DRÉ on the é. 'Más' keeps a clean s.",
            aspect: .will,
            aspectNote: "Not in the diary — a guess about how things will stand. Tendré, the future."
        ),
        Phrase(
            text: "El tren sale a las siete.",
            translation: "The train leaves at seven.",
            deck: "Futuro · Ya está decidido",
            language: .spanish,
            focusNote: "SA-le, and the r of tren is the single tap. 'Siete' is SIE-te.",
            aspect: .now,
            aspectNote: "A timetable is as fixed as a thing gets, so the present: sale, not saldrá."
        ),
        Phrase(
            text: "El tren llegará tarde.",
            translation: "The train will be late.",
            deck: "Futuro · Ya está decidido",
            language: .spanish,
            focusNote: "lle-ga-RÁ lands on the á; the g is hard. 'Tarde' has the soft d.",
            aspect: .will,
            aspectNote: "Nobody's diary says late. A guess about what's ahead, so the future."
        ),
        Phrase(
            text: "En verano vamos a Sicilia.",
            translation: "We're going to Sicily in the summer.",
            deck: "Futuro · Ya está decidido",
            language: .spanish,
            focusNote: "ve-RA-no with a soft b; VA-mos; si-CI-lia with the th of 'thin'.",
            aspect: .now,
            aspectNote: "Booked, so present. Vamos a Sicilia is going *to* a place; vamos a ir would be the near future, and Spanish has both."
        ),
        Phrase(
            text: "Un día hablaré bien el catalán.",
            translation: "One day I'll speak Catalan properly.",
            deck: "Futuro · Ya está decidido",
            language: .spanish,
            focusNote: "ha-bla-RÉ, the h silent and the stress on the é. ca-ta-LÁN keeps its n.",
            aspect: .will,
            aspectNote: "A hope about a day with no date on it, so the future: hablar + é."
        ),
        Phrase(
            text: "El concierto empieza a las nueve.",
            translation: "The concert starts at nine.",
            deck: "Futuro · Ya está decidido",
            language: .spanish,
            focusNote: "con-CIER-to and em-PIE-za, both with the th of 'thin'. 'Nueve' is NUE-ve.",
            aspect: .now,
            aspectNote: "On the poster, so the present: empieza. Its guess-twin would be empezará."
        ),
        Phrase(
            text: "Si llueve, no saldremos.",
            translation: "If it rains, we won't go out.",
            deck: "Futuro · Ya está decidido",
            language: .spanish,
            focusNote: "LLUE-ve, one glide; sal-DRE-mos with the stress on DRE — salir shortens to saldr-.",
            aspect: .will,
            aspectNote: "A real 'if' — it may well rain — takes the present after si and the future after it. Its unreal twin, si lloviera … no saldríamos, is in the Condicional decks."
        ),
    ]

    // MARK: - Spanish · would

    /// The conditional as a softener — the -ía that turns an order into a
    /// request — with one promise in it that is the future.
    static let conditionalSoft: [Phrase] = [
        Phrase(
            text: "Querría un café, por favor.",
            translation: "I'd like a coffee, please.",
            deck: "Condicional · Me gustaría",
            language: .spanish,
            focusNote: "que-RRÍ-a with a rolled rr and the stress on the í. 'Café' lands on the é.",
            usageNote: "You'll hear quería (the imperfect) and quisiera just as often for this — all three are the same softening.",
            aspect: .would,
            aspectNote: "Would, as a softener: the conditional makes an order into a request. Querer shortens to querr- and takes the line's ending, -ía."
        ),
        Phrase(
            text: "¿Podrías hablar más despacio?",
            translation: "Could you speak more slowly?",
            deck: "Condicional · Me gustaría",
            language: .spanish,
            focusNote: "po-DRÍ-as: poder shortens to podr-. des-PA-cio has the th of 'thin'.",
            aspect: .would,
            aspectNote: "A polite 'could you' is the conditional of poder — podrías. It asks about a world where you might, which is why it's softer than puedes."
        ),
        Phrase(
            text: "Iría, pero tengo ensayo.",
            translation: "I would go, but I have rehearsal.",
            deck: "Condicional · Me gustaría",
            language: .spanish,
            focusNote: "i-RÍ-a, three syllables on the í. 'Pero' is front-stressed, PE-ro, a single tap.",
            aspect: .would,
            aspectNote: "The 'but' says which world you're in: the going is the one that isn't happening. Ir + ía."
        ),
        Phrase(
            text: "Deberías descansar.",
            translation: "You should rest.",
            deck: "Condicional · Me gustaría",
            language: .spanish,
            focusNote: "de-be-RÍ-as: the b is soft and the stress is on the í. des-can-SAR rolls its final r.",
            aspect: .would,
            aspectNote: "'Should' is deber in the conditional: deberías. Debes would be an order."
        ),
        Phrase(
            text: "Sería mejor ir temprano.",
            translation: "It'd be better to go early.",
            deck: "Condicional · Me gustaría",
            language: .spanish,
            focusNote: "se-RÍ-a on the í. me-JOR has the throaty j; tem-PRA-no is front-heavy.",
            aspect: .would,
            aspectNote: "Advice framed as a would: sería, the conditional of ser. Softer than es mejor."
        ),
        Phrase(
            text: "Lo haré mañana, te lo prometo.",
            translation: "I'll do it tomorrow, I promise.",
            deck: "Condicional · Me gustaría",
            language: .spanish,
            focusNote: "ha-RÉ, the h silent and the stress on the é. pro-ME-to is front-stressed.",
            aspect: .will,
            aspectNote: "The odd one out: a promise is the future, not the conditional. Haré — ahead, and meant."
        ),
        Phrase(
            text: "¿Te importaría cerrar la ventana?",
            translation: "Would you mind closing the window?",
            deck: "Condicional · Me gustaría",
            language: .spanish,
            focusNote: "im-por-ta-RÍ-a on the í. ce-RRAR has the th of 'thin' and a rolled rr.",
            aspect: .would,
            aspectNote: "Importar in the conditional — importaría — because you're asking about a world where they might mind."
        ),
        Phrase(
            text: "Preferiría quedarme en casa.",
            translation: "I'd rather stay at home.",
            deck: "Condicional · Me gustaría",
            language: .spanish,
            focusNote: "pre-fe-ri-RÍ-a, five syllables landing on the í. que-DAR-me rolls the r.",
            aspect: .would,
            aspectNote: "Preference put as a would — preferiría — because you're picking between worlds."
        ),
    ]

    /// The unreal if: si + the past subjunctive, and the conditional after it,
    /// with one real if in among them.
    static let conditionalIf: [Phrase] = [
        Phrase(
            text: "Si tuviera tiempo, aprendería a tocar el piano.",
            translation: "If I had time, I'd learn the piano.",
            deck: "Condicional · Si tuviera",
            language: .spanish,
            focusNote: "tu-VIE-ra with a soft b; a-pren-de-RÍ-a lands on the í. 'Piano' is PIA-no.",
            aspect: .would,
            aspectNote: "An unreal if: the si-clause takes the past subjunctive (tuviera) and the answer takes the conditional. That pairing is the whole deck.",
            indicative: "tuviera → tengo"
        ),
        Phrase(
            text: "Si lloviera, no saldríamos.",
            translation: "If it rained, we wouldn't go out.",
            deck: "Condicional · Si tuviera",
            language: .spanish,
            focusNote: "llo-VIE-ra; sal-DRÍ-a-mos with the stress on DRÍ.",
            aspect: .would,
            aspectNote: "The unreal twin of si llueve, no saldremos. Lloviera in the if, saldríamos in the answer: two endings that always travel together.",
            indicative: "lloviera → llueve"
        ),
        Phrase(
            text: "Si vienes temprano, tomaremos un café.",
            translation: "If you come early, we'll have a coffee.",
            deck: "Condicional · Si tuviera",
            language: .spanish,
            focusNote: "VIE-nes; to-ma-RE-mos with the stress on RE. 'Café' lands on the é.",
            aspect: .will,
            aspectNote: "The odd one out: a real if — you may well come — so the present after si and the future after it. Vienes, tomaremos."
        ),
        Phrase(
            text: "Lo compraría si fuera más barato.",
            translation: "I'd buy it if it were cheaper.",
            deck: "Condicional · Si tuviera",
            language: .spanish,
            focusNote: "com-pra-RÍ-a on the í. FUE-ra, one glide; ba-RA-to with a soft b.",
            aspect: .would,
            aspectNote: "Fuera is ser in the past subjunctive — the if lives in a world where it's cheaper, and the buying is the would that follows.",
            indicative: "fuera → es"
        ),
        Phrase(
            text: "¿Qué harías en mi lugar?",
            translation: "What would you do in my place?",
            deck: "Condicional · Si tuviera",
            language: .spanish,
            focusNote: "ha-RÍ-as, the h silent. lu-GAR rolls its final r.",
            aspect: .would,
            aspectNote: "A hypothetical with the if left unsaid — 'if you were me'. Harías, the conditional of hacer."
        ),
        Phrase(
            text: "Si fuera tú, iría.",
            translation: "If I were you, I'd go.",
            deck: "Condicional · Si tuviera",
            language: .spanish,
            focusNote: "FUE-ra TÚ, then i-RÍ-a on the í.",
            aspect: .would,
            aspectNote: "The if that can never be true, so the past subjunctive — fuera — and the conditional after it.",
            indicative: "fuera → eres"
        ),
        Phrase(
            text: "Podríamos ir a la playa si hace sol.",
            translation: "We could go to the beach if it's sunny.",
            deck: "Condicional · Si tuviera",
            language: .spanish,
            focusNote: "po-DRÍ-a-mos on the DRÍ. PLA-ya with a light j; 'hace' has the th of 'thin'.",
            aspect: .would,
            aspectNote: "A suggestion, so the conditional — podríamos — even though the if is a real one (hace sol, present). The would is softening here, not supposing."
        ),
        Phrase(
            text: "Me habría gustado ir.",
            translation: "I'd have liked to go.",
            deck: "Condicional · Si tuviera",
            language: .spanish,
            focusNote: "ha-BRÍ-a with a silent h and the stress on the í; gus-TA-do with a soft d.",
            aspect: .would,
            aspectNote: "The would, one step back in time: habría + gustado is 'would have'. Same -ía, on haber."
        ),
    ]

    // MARK: - Spanish · the mood

    /// A wish or a push — quiero que, hace falta que, espero que, ojalá — with
    /// an infinitive and a doubt in among them.
    static let subjunctiveWish: [Phrase] = [
        Phrase(
            text: "Quiero que vengas al ensayo.",
            translation: "I want you to come to the rehearsal.",
            deck: "Subjuntivo · Quiero que",
            language: .spanish,
            focusNote: "QUIE-ro, then VEN-gas with a hard g. en-SA-yo.",
            aspect: .wish,
            aspectNote: "You want it and it's someone else's to do: quiero que, then the subjunctive. Venir → venga, vengas.",
            indicative: "vengas → vienes"
        ),
        Phrase(
            text: "Quiero venir al ensayo.",
            translation: "I want to come to the rehearsal.",
            deck: "Subjuntivo · Quiero que",
            language: .spanish,
            focusNote: "QUIE-ro ve-NIR: the final r is rolled, the v a soft b.",
            aspect: .fact,
            aspectNote: "The odd one out. The wanting and the coming are the same person, so there's no que and no subjunctive — just the infinitive. Quiero venir, never quiero que venga."
        ),
        Phrase(
            text: "Espero que te recuperes pronto.",
            translation: "I hope you get better soon.",
            deck: "Subjuntivo · Quiero que",
            language: .spanish,
            focusNote: "es-PE-ro; re-cu-PE-res is stressed on the PE. PRON-to.",
            aspect: .wish,
            aspectNote: "A hope is a wish about someone else's body: espero que + subjunctive. Recuperarse → te recuperes.",
            indicative: "te recuperes → te recuperas"
        ),
        Phrase(
            text: "Hace falta que estés aquí a las ocho.",
            translation: "We need you to be here at eight.",
            deck: "Subjuntivo · Quiero que",
            language: .spanish,
            focusNote: "A-ce FAL-ta with the th of 'thin'; es-TÉS lands on the é.",
            aspect: .wish,
            aspectNote: "Hace falta que is a push — 'it's necessary that' — and pushes take the subjunctive. Estar → esté, estés.",
            indicative: "estés → estás"
        ),
        Phrase(
            text: "Me gustaría que cenáramos juntos.",
            translation: "I'd like us to have dinner together.",
            deck: "Subjuntivo · Quiero que",
            language: .spanish,
            focusNote: "gus-ta-RÍ-a; ce-NÁ-ra-mos with the th of 'thin' and the stress on NÁ.",
            aspect: .wish,
            aspectNote: "A wish for someone else's doing, so the subjunctive — and because the wanting is a would (me gustaría), the subjunctive steps back a tense with it: cenáramos, not cenemos.",
            indicative: "cenáramos → cenamos"
        ),
        Phrase(
            text: "Ojalá llueva.",
            translation: "Let's hope it rains.",
            deck: "Subjuntivo · Quiero que",
            language: .spanish,
            focusNote: "o-ja-LÁ with the throaty j and the stress on the end. LLUE-va, one glide.",
            aspect: .wish,
            aspectNote: "A wish flung at the weather: ojalá takes the subjunctive on its own, no que needed. Llover → llueva.",
            indicative: "llueva → llueve"
        ),
        Phrase(
            text: "Dile que me llame.",
            translation: "Tell him to call me.",
            deck: "Subjuntivo · Quiero que",
            language: .spanish,
            focusNote: "DI-le, then me LLA-me — the ll is a light j.",
            aspect: .wish,
            aspectNote: "A message you push through someone: 'tell him to' is decir + que + subjunctive. Llamar → llame.",
            indicative: "llame → llama"
        ),
        Phrase(
            text: "No creo que sea buena idea.",
            translation: "I don't think it's a good idea.",
            deck: "Subjuntivo · Quiero que",
            language: .spanish,
            focusNote: "no CRE-o que SE-a: two clean vowels each. BUE-na i-DE-a.",
            aspect: .doubt,
            aspectNote: "The odd one out here — a doubt, not a wish. No creo que pulls the subjunctive as hard as quiero que does, but for the other reason: you're not sure it's so.",
            indicative: "sea → es"
        ),
    ]

    /// A doubt or a feeling, with its facts beside it: creo que tiene beside no
    /// creo que venga. Quizá goes subjunctive here and never does in Catalan.
    static let subjunctiveDoubt: [Phrase] = [
        Phrase(
            text: "No creo que venga.",
            translation: "I don't think he'll come.",
            deck: "Subjuntivo · No creo que",
            language: .spanish,
            focusNote: "no CRE-o que VEN-ga: the g is hard.",
            aspect: .doubt,
            aspectNote: "Denied belief is a doubt, so the subjunctive: no creo que venga. The sentence is about the future and the subjunctive is still the present one.",
            indicative: "venga → viene"
        ),
        Phrase(
            text: "Creo que tiene razón.",
            translation: "I think he's right.",
            deck: "Subjuntivo · No creo que",
            language: .spanish,
            focusNote: "CRE-o que TIE-ne ra-ZÓN: the z is the th of 'thin', and the stress lands on the ón.",
            aspect: .fact,
            aspectNote: "The odd one out. Creo que without the no is a fact as far as you're concerned, so the indicative: tiene. Take the no off and the subjunctive goes with it."
        ),
        Phrase(
            text: "Me alegro de que hayas venido.",
            translation: "I'm glad you've come.",
            deck: "Subjuntivo · No creo que",
            language: .spanish,
            focusNote: "me a-LE-gro de que A-yas ve-NI-do: hayas has a silent h and a light j.",
            aspect: .doubt,
            aspectNote: "A feeling about something that has happened: the subjunctive, one step back — hayas venido, the perfect subjunctive. The fact isn't in doubt; you're reacting to it.",
            indicative: "hayas venido → has venido"
        ),
        Phrase(
            text: "Es una pena que no puedas quedarte.",
            translation: "It's a shame you can't stay.",
            deck: "Subjuntivo · No creo que",
            language: .spanish,
            focusNote: "PE-na; PUE-das, one glide and a soft d. que-DAR-te rolls the r.",
            aspect: .doubt,
            aspectNote: "A feeling — a shame — about a fact, and feelings take the subjunctive: poder → pueda, puedas.",
            indicative: "puedas → puedes"
        ),
        Phrase(
            text: "Quizá esté cerrado.",
            translation: "Maybe it's closed.",
            deck: "Subjuntivo · No creo que",
            language: .spanish,
            focusNote: "qui-ZÁ with the th of 'thin', landing on the á. es-TÉ on the é; ce-RRA-do with a rolled rr.",
            aspect: .doubt,
            aspectNote: "Quizá can go either way in Spanish, and the subjunctive says you really aren't sure: esté. Catalan's potser never does this — potser està.",
            indicative: "esté → está"
        ),
        Phrase(
            text: "Es normal que estés nervioso antes de un concierto.",
            translation: "It's normal to be nervous before a concert.",
            deck: "Subjuntivo · No creo que",
            language: .spanish,
            focusNote: "es-TÉS on the é; ner-VIO-so with a soft b; con-CIER-to with the th of 'thin'.",
            aspect: .doubt,
            aspectNote: "A judgement on a fact — 'it's normal that' — and judgements take the subjunctive: esté, estés.",
            indicative: "estés → estás"
        ),
        Phrase(
            text: "Dudo que les queden mesas.",
            translation: "I doubt they have any tables left.",
            deck: "Subjuntivo · No creo que",
            language: .spanish,
            focusNote: "DU-do with a soft d; QUE-den is front-stressed. ME-sas.",
            aspect: .doubt,
            aspectNote: "Dudar is doubt by name: dudo que + subjunctive. Quedar → quede, queden.",
            indicative: "queden → quedan"
        ),
        Phrase(
            text: "Estoy seguro de que irá bien.",
            translation: "I'm sure it'll go well.",
            deck: "Subjuntivo · No creo que",
            language: .spanish,
            focusNote: "es-TOY se-GU-ro; i-RÁ BIEN, the á stressed.",
            aspect: .fact,
            aspectNote: "The third odd one: certainty is a fact, so the indicative — and a future one, irá. Being sure is the opposite of doubting, and the mood says so."
        ),
    ]

    /// Not yet: cuando, antes de que, para que, hasta que, a menos que. The
    /// pair at the top — cuando llegue against cuando llego — is the point.
    static let subjunctiveNotYet: [Phrase] = [
        Phrase(
            text: "Cuando llegue a casa, te llamaré.",
            translation: "When I get home, I'll call you.",
            deck: "Subjuntivo · Cuando llegue",
            language: .spanish,
            focusNote: "CUAN-do LLE-gue: the gu is a hard g, the u silent. lla-ma-RÉ.",
            aspect: .notYet,
            aspectNote: "The getting home hasn't happened yet, so cuando takes the subjunctive: llegue. The calling is a plain future. English hides all of this in 'when I get'.",
            indicative: "llegue → llego"
        ),
        Phrase(
            text: "Cuando llego a casa, ceno.",
            translation: "When I get home, I have dinner.",
            deck: "Subjuntivo · Cuando llegue",
            language: .spanish,
            focusNote: "LLE-go with a hard g; CE-no with the th of 'thin'.",
            aspect: .fact,
            aspectNote: "The odd one out, and the pair of the card above. This is a habit — it happens every night — so cuando takes the ordinary present: llego. Not-yet is what made the other one subjunctive; this one is every night."
        ),
        Phrase(
            text: "Llámame antes de que te vayas.",
            translation: "Call me before you leave.",
            deck: "Subjuntivo · Cuando llegue",
            language: .spanish,
            focusNote: "LLÁ-ma-me is stressed on the first; AN-tes; te VA-yas with a soft b.",
            aspect: .notYet,
            aspectNote: "The leaving is still ahead, so antes de que takes the subjunctive: irse → te vayas. Antes de que always does; there's no fact version of it.",
            indicative: "te vayas → te vas"
        ),
        Phrase(
            text: "Te dejaré una nota para que lo sepas.",
            translation: "I'll leave you a note so you know.",
            deck: "Subjuntivo · Cuando llegue",
            language: .spanish,
            focusNote: "de-ja-RÉ with the throaty j. SE-pas is front-stressed.",
            aspect: .notYet,
            aspectNote: "Purpose is always not-yet — the knowing is what the note is for — so para que takes the subjunctive: sepas.",
            indicative: "sepas → sabes"
        ),
        Phrase(
            text: "No salgo hasta que deje de llover.",
            translation: "I'm not going out until it stops raining.",
            deck: "Subjuntivo · Cuando llegue",
            language: .spanish,
            focusNote: "SAL-go with a hard g; AS-ta, the h silent; DE-je with the throaty j.",
            aspect: .notYet,
            aspectNote: "The stopping hasn't come, so hasta que takes the subjunctive: dejar → deje.",
            indicative: "deje → deja"
        ),
        Phrase(
            text: "Iremos en cuanto acabe el ensayo.",
            translation: "We'll go as soon as the rehearsal finishes.",
            deck: "Subjuntivo · Cuando llegue",
            language: .spanish,
            focusNote: "i-RE-mos on the RE; en CUAN-to a-CA-be, both front-stressed.",
            aspect: .notYet,
            aspectNote: "As soon as points at a moment that hasn't arrived, so acabar → acabe. The going is the future.",
            indicative: "acabe → acaba"
        ),
        Phrase(
            text: "Vendré a menos que llueva.",
            translation: "I'll come unless it rains.",
            deck: "Subjuntivo · Cuando llegue",
            language: .spanish,
            focusNote: "ven-DRÉ on the é; a ME-nos; LLUE-va, one glide.",
            aspect: .notYet,
            aspectNote: "Unless is a door that hasn't shut yet — a menos que takes the subjunctive: llover → llueva.",
            indicative: "llueva → llueve"
        ),
        Phrase(
            text: "Lo haré cuando tenga tiempo.",
            translation: "I'll do it when I have time.",
            deck: "Subjuntivo · Cuando llegue",
            language: .spanish,
            focusNote: "ha-RÉ with a silent h; TEN-ga with a hard g.",
            aspect: .notYet,
            aspectNote: "Having time is a moment that hasn't come, so cuando takes tenga. Tener → tenga, with the same -ng- as venga.",
            indicative: "tenga → tengo"
        ),
        Phrase(
            text: "Cuando quieras.",
            translation: "Whenever you like.",
            deck: "Subjuntivo · Cuando llegue",
            language: .spanish,
            focusNote: "CUAN-do QUIE-ras: two glides, both front-stressed, and the r a single tap.",
            usageNote: "The stock answer to 'when shall we…?' — on its own, or hung on a verb: ven cuando quieras, llámame cuando quieras.",
            aspect: .notYet,
            aspectNote: "A moment left for the other person to pick, so it hasn't come: cuando takes the subjunctive. Querer → quiera, quieras.",
            indicative: "quieras → quieres"
        ),
    ]

    /// All four at once, two of each, and the deck that matters most.
    static let subjunctiveAll: [Phrase] = [
        Phrase(
            text: "Quiero que lo sepa.",
            translation: "I want him to know.",
            deck: "Subjuntivo · Todo junto",
            language: .spanish,
            focusNote: "QUIE-ro que lo SE-pa, all front-stressed.",
            aspect: .wish,
            aspectNote: "A push: you want the knowing, and it's his to do. Saber → sepa.",
            indicative: "sepa → sabe"
        ),
        Phrase(
            text: "Sé que vendrá.",
            translation: "I know he'll come.",
            deck: "Subjuntivo · Todo junto",
            language: .spanish,
            focusNote: "SÉ que ven-DRÁ, the stress on the á.",
            aspect: .fact,
            aspectNote: "Knowing is a fact, so the indicative — the future, vendrá. Compare espero que venga: hoping is a wish, knowing isn't."
        ),
        Phrase(
            text: "Siento que no puedas venir.",
            translation: "I'm sorry you can't come.",
            deck: "Subjuntivo · Todo junto",
            language: .spanish,
            focusNote: "SIEN-to, one glide; PUE-das with a soft d; ve-NIR rolls its r.",
            aspect: .doubt,
            aspectNote: "A feeling about a fact: siento que + subjunctive. Poder → puedas.",
            indicative: "puedas → puedes"
        ),
        Phrase(
            text: "Hablaremos cuando llegues.",
            translation: "We'll talk when you arrive.",
            deck: "Subjuntivo · Todo junto",
            language: .spanish,
            focusNote: "a-bla-RE-mos with the h silent; LLE-gues with a hard g and a silent u.",
            aspect: .notYet,
            aspectNote: "Arriving hasn't happened yet, so cuando takes llegues. The talking is the future.",
            indicative: "llegues → llegas"
        ),
        Phrase(
            text: "Está claro que es el mejor.",
            translation: "It's clear he's the best.",
            deck: "Subjuntivo · Todo junto",
            language: .spanish,
            focusNote: "es-TÁ CLA-ro; me-JOR with the throaty j and the final r rolled.",
            aspect: .fact,
            aspectNote: "Evidence is a fact: está claro que takes the indicative. Its shadow, no está claro que sea, would flip it."
        ),
        Phrase(
            text: "Necesito que me ayudes.",
            translation: "I need you to help me.",
            deck: "Subjuntivo · Todo junto",
            language: .spanish,
            focusNote: "ne-ce-SI-to with the th of 'thin'; a-YU-des with a light j.",
            aspect: .wish,
            aspectNote: "A push: the helping is someone else's to do. Ayudar → ayude, ayudes.",
            indicative: "me ayudes → me ayudas"
        ),
        Phrase(
            text: "No creo que esté tan lejos.",
            translation: "I don't think it's that far.",
            deck: "Subjuntivo · Todo junto",
            language: .spanish,
            focusNote: "es-TÉ on the é; LE-jos with the throaty j.",
            aspect: .doubt,
            aspectNote: "A doubt: no creo que, and estar → esté. Take the no off and it's creo que está.",
            indicative: "esté → está"
        ),
        Phrase(
            text: "Avísame antes de que decidas.",
            translation: "Let me know before you decide.",
            deck: "Subjuntivo · Todo junto",
            language: .spanish,
            focusNote: "a-VÍ-sa-me is stressed on the VÍ, with a soft b; de-CI-das with the th of 'thin'.",
            aspect: .notYet,
            aspectNote: "Deciding is still ahead, so antes de que takes the subjunctive: decidir → decidas.",
            indicative: "decidas → decides"
        ),
    ]

    // MARK: - Paraules

    /// Vocabulary by the keyword method, ported from Deb-o-lingo's Palabras
    /// unit and written fresh for Catalan.
    ///
    /// Every other deck here teaches something you say. These teach single
    /// words, the way people who are good at this actually learn them: you
    /// hear an English sound inside the Catalan word, and you build one absurd
    /// picture out of that sound and the meaning. `la clau` sounds like a
    /// clown with the n bitten off, so a clown holds your key in his teeth,
    /// and the word stops being a coin-flip.
    ///
    /// Two fields carry it. `sounds` is the bridge — what the word sounds like
    /// in English, and nothing else. `picture` is the scene, and it has one
    /// job: to hold BOTH the sound and the meaning, so that remembering the
    /// scene hands the word back. A scene with the sound but no meaning is
    /// useless; so is a pretty one with neither.
    ///
    /// Rules for writing more:
    ///   - Strange beats sensible. Impossible, violent or rude is better than
    ///     plausible; a sensible picture is forgotten by Thursday.
    ///   - Never bridge to a sound the word hasn't got. `la clau` is not
    ///     "claw", however good the picture would be — au is the vowel in
    ///     'cow', and a mnemonic that teaches the wrong mouth is worse than no
    ///     mnemonic at all in an app that scores pronunciation for a living.
    ///     `l'escala` is not "escalator" and `la maleta` is not "mallet" for
    ///     the same reason one level down: English puts the stress on the
    ///     front of both, Catalan puts it in the middle, and in Catalan stress
    ///     is what decides which vowels survive.
    ///   - The `focusNote` still does the real pronunciation work. The picture
    ///     only has to get you to the word.
    ///   - One picture per word, one sentence long. It is a hook, not a story.
    ///
    /// The nouns carry their article — "la forquilla", not "forquilla" —
    /// because a noun learnt without its gender has to be learnt twice.
    static var catalanWords: [Phrase] {
        wordsTable + wordsStreet + wordsEveryDay
            + wordsQuestions + wordsClock + wordsAway
            + wordsDays + wordsMonths
            + wordsNumbersOne + wordsNumbersTeens + wordsNumbersTens
            + wordsAlphabet
    }

    static let wordsTable: [Phrase] = [
        Phrase(
            text: "la forquilla",
            translation: "the fork",
            deck: "Paraules · A taula",
            focusNote: "fur-KEE-lyə. The unstressed o is a u and the final a is a schwa. The ll is the palatal one — the lli of 'million', never the plain y of 'yes'.",
            sounds: "FORK-ee-ya",
            picture: "Every prong of the fork ends in a key, and it opens every door in the flat."
        ),
        Phrase(
            text: "la cullera",
            translation: "the spoon",
            deck: "Paraules · A taula",
            focusNote: "ku-LYE-rə, tongue flat on the roof of the mouth for the ll — the lli of 'million'. The single r between vowels is one light tap.",
            sounds: "coo — YEAH!",
            picture: "A pigeon lands in your soup, coos 'coo — yeah!', and rows off using the spoon as an oar."
        ),
        Phrase(
            text: "el ganivet",
            translation: "the knife",
            deck: "Paraules · A taula",
            focusNote: "gə-ni-VET, stress right at the end. The first a is a schwa and the v is said as a b.",
            sounds: "gonna BET",
            picture: "'I'm gonna bet' — and you stake your last knife, stabbing it blade-first into the table."
        ),
        Phrase(
            text: "el got",
            translation: "the glass",
            deck: "Paraules · A taula",
            focusNote: "One syllable, open o, hard t. Nothing like English 'goat'.",
            sounds: "GOT",
            picture: "'Got it!' — you catch the falling glass an inch off the tiles, every single time."
        ),
        Phrase(
            text: "la taula",
            translation: "the table",
            deck: "Paraules · A taula",
            focusNote: "TAU-lə. The au is the 'ow' of 'now', and the final a is a schwa.",
            sounds: "TOWEL",
            picture: "The table is a towel on four legs: put a plate down and the whole thing sags into a hammock."
        ),
        Phrase(
            text: "el pa",
            translation: "the bread",
            deck: "Paraules · A taula",
            focusNote: "One syllable and a full open a: pah. Nothing after it — no vowel, no consonant to lean on.",
            sounds: "PA",
            picture: "Your pa is baked out of bread; hug him and you come away covered in crumbs."
        ),
    ]

    static let wordsStreet: [Phrase] = [
        Phrase(
            text: "el carrer",
            translation: "the street",
            deck: "Paraules · Al carrer",
            focusNote: "kə-RRE. The rr is a hard roll, the first e is a schwa, and the final r is silent.",
            sounds: "car? … eh",
            picture: "A street so crammed with cars that when you ask where to park, the street itself shrugs: 'car? eh.'"
        ),
        Phrase(
            text: "la parada",
            translation: "the (bus) stop",
            deck: "Paraules · Al carrer",
            focusNote: "pə-RA-də. Two schwas around the one full A, and the d between vowels is soft, like the th in 'this'.",
            sounds: "puh-RAH-duh, a big 'RAH!'",
            picture: "The bus stop is where the whole crowd goes 'RAH!' when the number 6 finally shows up."
        ),
        Phrase(
            text: "el semàfor",
            translation: "the traffic light",
            deck: "Paraules · Al carrer",
            focusNote: "sə-MA-fur. Stress on the à, not on the front the way English says 'semaphore', and the final o is a u.",
            sounds: "semaphore",
            picture: "The traffic light has a sailor inside it waving semaphore flags instead of changing colour."
        ),
        Phrase(
            text: "la botiga",
            translation: "the shop",
            deck: "Paraules · Al carrer",
            focusNote: "bu-TI-gə. The o is a u, the g is soft enough to be almost a gargle, and the final a is a schwa.",
            sounds: "a boutique, with a g",
            picture: "Every shop in town is a boutique now, even the ironmonger — hammers on velvet, one per window."
        ),
        Phrase(
            text: "la bossa",
            translation: "the bag",
            deck: "Paraules · Al carrer",
            focusNote: "BO-sə, closed o and a sharp double s. A single s here would voice into a z.",
            sounds: "BOSS-a",
            picture: "Your boss lives in your bag and shouts instructions every time you open it."
        ),
        Phrase(
            text: "els diners",
            translation: "the money",
            deck: "Paraules · Al carrer",
            focusNote: "di-NÉS. The r is silent, so the word ends on the s — never the English 'diners'.",
            sounds: "dee-NESS",
            picture: "The Loch Ness monster — Dee Ness — surfaces with your wallet in her teeth, and the whole lake is paved with coins."
        ),
    ]

    static let wordsEveryDay: [Phrase] = [
        Phrase(
            text: "tenir",
            translation: "to have",
            deck: "Paraules · Cada dia",
            focusNote: "tə-NI. Schwa first, and the final r of the infinitive is silent.",
            sounds: "ten-NEES",
            picture: "You have ten knees down each leg, and no trousers will ever fit again."
        ),
        Phrase(
            text: "voler",
            translation: "to want",
            deck: "Paraules · Cada dia",
            focusNote: "bu-LE. The v is said as a b, the unstressed o is a u, and the final r is silent.",
            sounds: "boo-LEH",
            picture: "You want the last croquette so badly you go BOO at the table and lay hands on it before anyone else moves."
        ),
        Phrase(
            text: "anar",
            translation: "to go",
            deck: "Paraules · Cada dia",
            focusNote: "ə-NA. Schwa first, full a second, and no r at the end.",
            sounds: "uh-NAH (Anna)",
            picture: "Anna is always going: say her name and the door is already swinging shut behind her."
        ),
        Phrase(
            text: "fer",
            translation: "to do, to make",
            deck: "Paraules · Cada dia",
            focusNote: "FE with an open e and no r — 'fair' with the r bitten off.",
            sounds: "FEH",
            picture: "Everything you do, you do at the fair: the washing-up on the waltzers, the ironing on the ghost train."
        ),
        Phrase(
            text: "saber",
            translation: "to know",
            deck: "Paraules · Cada dia",
            focusNote: "sə-BE, stress at the end. The b between vowels is soft, and the final r is silent.",
            sounds: "suh-BAY (a sabre)",
            picture: "You know the answer because there is a sabre at your throat, and it is getting closer."
        ),
        Phrase(
            text: "poder",
            translation: "to be able to",
            deck: "Paraules · Cada dia",
            focusNote: "pu-DE. The o is a u, the d is soft, and the r goes the way of every other infinitive's.",
            sounds: "poo-DEH (Poo Day)",
            picture: "On Poo Day you can do anything — fly, sing, eat two lunches. The other six days you can't."
        ),
    ]

    static let wordsQuestions: [Phrase] = [
        Phrase(
            text: "on?",
            translation: "where?",
            deck: "Paraules · Preguntes",
            focusNote: "Open o and a clear n. One syllable, and nothing in front of it.",
            sounds: "ON",
            picture: "Where is the light switch? It is ON — it has been on the whole time, glowing at the wall you are feeling."
        ),
        Phrase(
            text: "quan?",
            translation: "when?",
            deck: "Paraules · Preguntes",
            focusNote: "kwan. The qu is 'kw' here, and the a is full because it carries the stress.",
            sounds: "KWAN",
            picture: "Master Kwan drops from the ceiling whenever anybody asks when, and then refuses to say."
        ),
        Phrase(
            text: "quant?",
            translation: "how much?",
            deck: "Paraules · Preguntes",
            focusNote: "Written with a t, but a final t after n is silent — on its own it sounds exactly like 'quan'. The t only comes back before a vowel: 'quant és?' is kwan-TES.",
            sounds: "KWANT (quantity)",
            picture: "'How much?' — the shopkeeper writes QUANTITY across the till in chalk and adds another zero."
        ),
        Phrase(
            text: "qui?",
            translation: "who?",
            deck: "Paraules · Preguntes",
            focusNote: "kee. Before an i the u is silent, so the qu is just a k.",
            sounds: "KEY",
            picture: "Who is at the door? Only the key knows — it turns itself in the lock and lets them in."
        ),
        Phrase(
            text: "per què?",
            translation: "why?",
            deck: "Paraules · Preguntes",
            focusNote: "pər KE. Open e on 'què', which takes the stress; the r of 'per' is one light tap.",
            sounds: "per KAY",
            picture: "Why? Kay. It was Kay. It is always Kay, and Kay has left the country."
        ),
        Phrase(
            text: "com?",
            translation: "how?",
            deck: "Paraules · Preguntes",
            focusNote: "Closed o and a real m at the end — not the English 'comb' with its silent b.",
            sounds: "COMB",
            picture: "How does anything get done here? With a comb. You comb the lawn, comb the soup, comb the dog."
        ),
    ]

    static let wordsClock: [Phrase] = [
        Phrase(
            text: "ara",
            translation: "now",
            deck: "Paraules · El rellotge",
            focusNote: "A-rə. Stress on the first a, schwa on the second, and the r is a single tap.",
            sounds: "AH — RA!",
            picture: "Ra the sun god comes through the ceiling shouting 'AH-ra! Now! Not in a minute!'"
        ),
        Phrase(
            text: "avui",
            translation: "today",
            deck: "Paraules · El rellotge",
            focusNote: "ə-VUI, stress at the end. The v is said as a b, and 'ui' is one glide rather than two syllables.",
            sounds: "a BOO-ee",
            picture: "Every morning a ghost jumps out going 'BOO-eeee!' — and it only ever does it today, never yesterday."
        ),
        Phrase(
            text: "ahir",
            translation: "yesterday",
            deck: "Paraules · El rellotge",
            focusNote: "ə-I. The h is silent and so is the final r, so the whole word is two vowels.",
            sounds: "uh-EEE",
            picture: "Yesterday is locked out on the balcony going 'aaa-EEE', and you are not opening the door."
        ),
        Phrase(
            text: "demà",
            translation: "tomorrow",
            deck: "Paraules · El rellotge",
            focusNote: "də-MA, stress on the à. The first e is a schwa — never 'DEH-ma'.",
            sounds: "duh-MA",
            picture: "Tomorrow your ma arrives. She has been arriving tomorrow for a year."
        ),
        Phrase(
            text: "sempre",
            translation: "always",
            deck: "Paraules · El rellotge",
            focusNote: "SEM-prə. Open e at the front, schwa at the end — the last syllable is not 'pray'.",
            sounds: "SAM, praying",
            picture: "Sam prays always — in the bath, on the bus, at the lights, in the middle of your sentence."
        ),
        Phrase(
            text: "mai",
            translation: "never",
            deck: "Paraules · El rellotge",
            focusNote: "One syllable, rhyming with English 'my'. Never ma-i.",
            sounds: "MY",
            picture: "'My turn!' you shout, every single time, and it never is."
        ),
    ]

    static let wordsAway: [Phrase] = [
        Phrase(
            text: "l'avió",
            translation: "the plane",
            deck: "Paraules · Fora de casa",
            focusNote: "ə-vi-O, stress right at the end. The v is a b and the ó is closed.",
            sounds: "a BEE, OH!",
            picture: "The plane is one enormous bee — 'a bee, oh!' — and you board it through the mouth.",
            gender: .masculine
        ),
        Phrase(
            text: "la maleta",
            translation: "the suitcase",
            deck: "Paraules · Fora de casa",
            focusNote: "mə-LE-tə. Schwas at both ends, closed e in the middle carrying the stress.",
            sounds: "ma-LET-a (my letter)",
            picture: "The suitcase is packed with letters, thousands of them, every one addressed to you and none of them opened."
        ),
        Phrase(
            text: "l'escala",
            translation: "the stairs",
            deck: "Paraules · Fora de casa",
            focusNote: "əs-KA-lə. The initial e is a schwa, so it starts on a breath, and the final a is a schwa too.",
            sounds: "us-KA-la (a scallop)",
            picture: "The stairs are paved with scallops, and each one snaps shut on your ankle as you climb.",
            gender: .feminine
        ),
        Phrase(
            text: "el llit",
            translation: "the bed",
            deck: "Paraules · Fora de casa",
            focusNote: "The ll is the palatal one, tongue flat against the roof of the mouth — 'million', not 'yes' — and the final t is crisp.",
            sounds: "YEET",
            picture: "The bed fires you out at six in the morning — 'YEET!' — straight through the window."
        ),
        Phrase(
            text: "el bitllet",
            translation: "the ticket",
            deck: "Paraules · Fora de casa",
            focusNote: "bi-LLET, and the tll in the middle is one long palatal ll. The final t is pronounced.",
            sounds: "bee-YET",
            picture: "The ticket inspector is a bee: 'No ticket yet? Bzzz.'"
        ),
        Phrase(
            text: "la clau",
            translation: "the key",
            deck: "Paraules · Fora de casa",
            focusNote: "One syllable: 'clow', rhyming with 'cow'. The au is never the 'aw' of English 'claw'.",
            sounds: "CLOW ('clown', no n)",
            picture: "A clown holds your front-door key between his teeth and says 'clow!' every time you reach for it."
        ),
    ]

    // MARK: - Days, months and numbers
    //
    // Words you say every day and are never taught to say well. No mnemonic:
    // these are learnt by heart already, and the focusNote is the point.
    static let wordsDays: [Phrase] = [
        Phrase(
            text: "dilluns",
            translation: "Monday",
            deck: "Paraules · Els dies",
            focusNote: "di-LLUNS. The ll is the palatal one of 'million', never the y of 'yes', and the u is a pure oo."
        ),
        Phrase(
            text: "dimarts",
            translation: "Tuesday",
            deck: "Paraules · Els dies",
            focusNote: "di-MARS. The t is silent between the r and the s, so the word ends 'mars', with a single tapped r."
        ),
        Phrase(
            text: "dimecres",
            translation: "Wednesday",
            deck: "Paraules · Els dies",
            focusNote: "di-ME-krəs. Open e in the middle, as in 'bed', and a schwa at the end — not 'cray'."
        ),
        Phrase(
            text: "dijous",
            translation: "Thursday",
            deck: "Paraules · Els dies",
            focusNote: "di-ZHOWS. The j is the soft zh of 'measure', and 'ous' is one syllable on an open o."
        ),
        Phrase(
            text: "divendres",
            translation: "Friday",
            deck: "Paraules · Els dies",
            focusNote: "di-BEN-drəs. The v is said as a b, the stressed e is open, and the last e is a schwa."
        ),
        Phrase(
            text: "dissabte",
            translation: "Saturday",
            deck: "Paraules · Els dies",
            focusNote: "di-SAP-tə. The double s is a hissed s, and the b turns into a p before the t."
        ),
        Phrase(
            text: "diumenge",
            translation: "Sunday",
            deck: "Paraules · Els dies",
            focusNote: "diu-MEN-zhə. 'diu' runs together as one glide, the e is open, and the g is the zh of 'measure'."
        ),
    ]
    static let wordsMonths: [Phrase] = [
        Phrase(
            text: "gener",
            translation: "January",
            deck: "Paraules · Els mesos",
            focusNote: "zhə-NE. Soft zh of 'measure', a schwa, and the final r is silent: the word ends on a closed e."
        ),
        Phrase(
            text: "febrer",
            translation: "February",
            deck: "Paraules · Els mesos",
            focusNote: "fə-BRE. Schwa first, a soft b, and the final r is silent."
        ),
        Phrase(
            text: "març",
            translation: "March",
            deck: "Paraules · Els mesos",
            focusNote: "One syllable, MARS. The ç is an s and the r is a single tap."
        ),
        Phrase(
            text: "abril",
            translation: "April",
            deck: "Paraules · Els mesos",
            focusNote: "ə-BRIL. Schwa at the front, stress on the i, and a dark l as in 'full'."
        ),
        Phrase(
            text: "maig",
            translation: "May",
            deck: "Paraules · Els mesos",
            focusNote: "One syllable, MATCH: the ig at the end is 'tch', just as in 'vaig'."
        ),
        Phrase(
            text: "juny",
            translation: "June",
            deck: "Paraules · Els mesos",
            focusNote: "One syllable, ZHOONY. The ny is a Spanish ñ — the tongue stays on the roof of the mouth at the end."
        ),
        Phrase(
            text: "juliol",
            translation: "July",
            deck: "Paraules · Els mesos",
            focusNote: "zhu-li-OL, stress at the end on an open o. The first u stays a u."
        ),
        Phrase(
            text: "agost",
            translation: "August",
            deck: "Paraules · Els mesos",
            focusNote: "ə-GOS. Schwa first, a soft g, and the final t is silent after the s."
        ),
        Phrase(
            text: "setembre",
            translation: "September",
            deck: "Paraules · Els mesos",
            focusNote: "sə-TEM-brə. Schwa, open e carrying the stress, schwa. Three syllables."
        ),
        Phrase(
            text: "octubre",
            translation: "October",
            deck: "Paraules · Els mesos",
            focusNote: "uk-TU-brə. The unstressed o is said as u, so it starts 'ook'."
        ),
        Phrase(
            text: "novembre",
            translation: "November",
            deck: "Paraules · Els mesos",
            focusNote: "nu-BEM-brə. Unstressed o rises to u, the v is a b, and the e is open."
        ),
        Phrase(
            text: "desembre",
            translation: "December",
            deck: "Paraules · Els mesos",
            focusNote: "də-ZEM-brə. The s between vowels buzzes as a z; schwa, open e, schwa."
        ),
    ]
    static let wordsNumbersOne: [Phrase] = [
        Phrase(
            text: "u",
            translation: "one",
            deck: "Paraules · Números 1–10",
            focusNote: "Just the vowel: oo. That is u when counting; in front of a noun it is un — un cafè."
        ),
        Phrase(
            text: "dos",
            translation: "two",
            deck: "Paraules · Números 1–10",
            focusNote: "One syllable, DOS, on a closed o. In front of a feminine noun it becomes dues — dues cerveses."
        ),
        Phrase(
            text: "tres",
            translation: "three",
            deck: "Paraules · Números 1–10",
            focusNote: "TRES, open e as in 'dress', with a single tapped r."
        ),
        Phrase(
            text: "quatre",
            translation: "four",
            deck: "Paraules · Números 1–10",
            focusNote: "KWA-trə. Two syllables: qu is 'kw' and the final e is a schwa."
        ),
        Phrase(
            text: "cinc",
            translation: "five",
            deck: "Paraules · Números 1–10",
            focusNote: "SINK. The first c is an s. Before a consonant the final k usually goes: cinc minuts is 'sing minuts'."
        ),
        Phrase(
            text: "sis",
            translation: "six",
            deck: "Paraules · Números 1–10",
            focusNote: "SEES, both s's hissed. Before a vowel the last one buzzes: sis anys is 'si-zanys'."
        ),
        Phrase(
            text: "set",
            translation: "seven",
            deck: "Paraules · Números 1–10",
            focusNote: "SET, open e as in 'bed', and the final t is said."
        ),
        Phrase(
            text: "vuit",
            translation: "eight",
            deck: "Paraules · Números 1–10",
            focusNote: "BUIT. The v is a b, 'ui' is one glide, and the final t is said."
        ),
        Phrase(
            text: "nou",
            translation: "nine",
            deck: "Paraules · Números 1–10",
            focusNote: "One syllable on an open o, close to English 'now'."
        ),
        Phrase(
            text: "deu",
            translation: "ten",
            deck: "Paraules · Números 1–10",
            focusNote: "One syllable: open e running into u, 'DEH-oo' said as one."
        ),
    ]
    static let wordsNumbersTeens: [Phrase] = [
        Phrase(
            text: "onze",
            translation: "eleven",
            deck: "Paraules · Números 11–20",
            focusNote: "ON-zə. Closed o, a buzzing z, and a schwa at the end."
        ),
        Phrase(
            text: "dotze",
            translation: "twelve",
            deck: "Paraules · Números 11–20",
            focusNote: "DOD-zə. The tz is a buzzing dz, as in 'adze', not a ts."
        ),
        Phrase(
            text: "tretze",
            translation: "thirteen",
            deck: "Paraules · Números 11–20",
            focusNote: "TRED-zə. Open e, and the tz is a buzzing dz."
        ),
        Phrase(
            text: "catorze",
            translation: "fourteen",
            deck: "Paraules · Números 11–20",
            focusNote: "kə-TOR-zə. Schwa first, closed o, a tapped r and a buzzing z."
        ),
        Phrase(
            text: "quinze",
            translation: "fifteen",
            deck: "Paraules · Números 11–20",
            focusNote: "KIN-zə. Before i, qu is a plain k — no w."
        ),
        Phrase(
            text: "setze",
            translation: "sixteen",
            deck: "Paraules · Números 11–20",
            focusNote: "SED-zə. Open e, and the tz is a buzzing dz."
        ),
        Phrase(
            text: "disset",
            translation: "seventeen",
            deck: "Paraules · Números 11–20",
            focusNote: "di-SET, stress at the end, open e, final t said. It is 'ten-seven'."
        ),
        Phrase(
            text: "divuit",
            translation: "eighteen",
            deck: "Paraules · Números 11–20",
            focusNote: "di-BUIT. The v is a b, 'ui' is one glide, final t said."
        ),
        Phrase(
            text: "dinou",
            translation: "nineteen",
            deck: "Paraules · Números 11–20",
            focusNote: "di-NOU, stress at the end on an open o."
        ),
        Phrase(
            text: "vint",
            translation: "twenty",
            deck: "Paraules · Números 11–20",
            focusNote: "BIN. The v is a b and the t is silent after the n — it comes back in vint-i-u, bin-ti-U."
        ),
    ]
    static let wordsNumbersTens: [Phrase] = [
        Phrase(
            text: "trenta",
            translation: "thirty",
            deck: "Paraules · Números 30–1000",
            focusNote: "TREN-tə. Open e, and the t is said here because a vowel follows it."
        ),
        Phrase(
            text: "quaranta",
            translation: "forty",
            deck: "Paraules · Números 30–1000",
            focusNote: "kwə-RAN-tə. The first a is a schwa: only the stressed a keeps its colour."
        ),
        Phrase(
            text: "cinquanta",
            translation: "fifty",
            deck: "Paraules · Números 30–1000",
            focusNote: "sing-KWAN-tə. The n before qu is 'ng'."
        ),
        Phrase(
            text: "seixanta",
            translation: "sixty",
            deck: "Paraules · Números 30–1000",
            focusNote: "sə-SHAN-tə. The ix is 'sh' and the i only spells it — no 'ay'."
        ),
        Phrase(
            text: "setanta",
            translation: "seventy",
            deck: "Paraules · Números 30–1000",
            focusNote: "sə-TAN-tə. Schwa, stressed a, schwa."
        ),
        Phrase(
            text: "vuitanta",
            translation: "eighty",
            deck: "Paraules · Números 30–1000",
            focusNote: "bui-TAN-tə. The v is a b and 'ui' is one glide."
        ),
        Phrase(
            text: "noranta",
            translation: "ninety",
            deck: "Paraules · Números 30–1000",
            focusNote: "nu-RAN-tə. The unstressed o rises to u."
        ),
        Phrase(
            text: "cent",
            translation: "a hundred",
            deck: "Paraules · Números 30–1000",
            focusNote: "SEN. The t is silent after the n. Two hundred is dos-cents."
        ),
        Phrase(
            text: "mil",
            translation: "a thousand",
            deck: "Paraules · Números 30–1000",
            focusNote: "MEEL, one syllable, dark l. It never takes a plural: dos mil."
        ),
    ]

    // MARK: - The alphabet
    //
    // The names of the letters, for spelling a name, an email or a street down
    // the phone. Like the days and numbers, no mnemonic: the focusNote is the
    // point. B and V sound the same, so they are named as Catalans spell them,
    // be alta and ve baixa; I is i llatina, to tell it from i grega. Ç and L·L
    // are on the end because you cannot spell in Catalan without them.
    static let wordsAlphabet: [Phrase] = [
        Phrase(
            text: "a",
            translation: "the letter A",
            deck: "Paraules · L'alfabet",
            focusNote: "AH. An open a, as in 'father', short and clean."
        ),
        Phrase(
            text: "be alta",
            translation: "the letter B",
            deck: "Paraules · L'alfabet",
            focusNote: "BEH AL-tə. Said 'be alta', tall b, because b and v sound the same in Catalan; the e is closed, never 'bee'."
        ),
        Phrase(
            text: "ce",
            translation: "the letter C",
            deck: "Paraules · L'alfabet",
            focusNote: "SEH. A hissed s and a closed e — not the th of Spanish 'ce'."
        ),
        Phrase(
            text: "de",
            translation: "the letter D",
            deck: "Paraules · L'alfabet",
            focusNote: "DEH. Closed e, no glide into 'day'."
        ),
        Phrase(
            text: "e",
            translation: "the letter E",
            deck: "Paraules · L'alfabet",
            focusNote: "EH, closed — the e of 'café', held pure. The name of the letter never has the open e of 'bed'."
        ),
        Phrase(
            text: "efa",
            translation: "the letter F",
            deck: "Paraules · L'alfabet",
            focusNote: "EH-fə. Open e as in 'bed', then a schwa: 'efa', not 'ef'."
        ),
        Phrase(
            text: "ge",
            translation: "the letter G",
            deck: "Paraules · L'alfabet",
            focusNote: "ZHEH. The g is the soft zh of 'measure', as it is before e and i."
        ),
        Phrase(
            text: "hac",
            translation: "the letter H",
            deck: "Paraules · L'alfabet",
            focusNote: "AK. The h is silent even in its own name: the word is 'ac', with a hard c."
        ),
        Phrase(
            text: "i llatina",
            translation: "the letter I",
            deck: "Paraules · L'alfabet",
            focusNote: "EE lyə-TEE-nə. Said 'i llatina', Latin i, to tell it from y; the ll is the palatal one of 'million'."
        ),
        Phrase(
            text: "jota",
            translation: "the letter J",
            deck: "Paraules · L'alfabet",
            focusNote: "ZHO-tə. Soft zh of 'measure' and an open o — never the throaty Spanish 'khota'."
        ),
        Phrase(
            text: "ca",
            translation: "the letter K",
            deck: "Paraules · L'alfabet",
            focusNote: "KAH. Open a, nothing after it."
        ),
        Phrase(
            text: "ela",
            translation: "the letter L",
            deck: "Paraules · L'alfabet",
            focusNote: "EH-lə. Open e, dark l, schwa."
        ),
        Phrase(
            text: "ema",
            translation: "the letter M",
            deck: "Paraules · L'alfabet",
            focusNote: "EH-mə. Open e, then a schwa: 'ema', not 'em'."
        ),
        Phrase(
            text: "ena",
            translation: "the letter N",
            deck: "Paraules · L'alfabet",
            focusNote: "EH-nə. Open e, then a schwa."
        ),
        Phrase(
            text: "o",
            translation: "the letter O",
            deck: "Paraules · L'alfabet",
            focusNote: "AW. An open o, as in 'pot' said long — not the closed 'oh' of 'go'."
        ),
        Phrase(
            text: "pe",
            translation: "the letter P",
            deck: "Paraules · L'alfabet",
            focusNote: "PEH. Closed e, no puff of air after the p."
        ),
        Phrase(
            text: "cu",
            translation: "the letter Q",
            deck: "Paraules · L'alfabet",
            focusNote: "KOO. A pure oo, never 'kyoo'."
        ),
        Phrase(
            text: "erra",
            translation: "the letter R",
            deck: "Paraules · L'alfabet",
            focusNote: "EH-rrə. The middle rr is a full trill, and the last vowel is a schwa."
        ),
        Phrase(
            text: "essa",
            translation: "the letter S",
            deck: "Paraules · L'alfabet",
            focusNote: "EH-sə. Open e, and the double s is hissed, never buzzed."
        ),
        Phrase(
            text: "te",
            translation: "the letter T",
            deck: "Paraules · L'alfabet",
            focusNote: "TEH. Tongue on the back of the teeth, closed e."
        ),
        Phrase(
            text: "la u",
            translation: "the letter U",
            deck: "Paraules · L'alfabet",
            focusNote: "OO, a pure oo with the lips rounded — the same word as the number one. The card says 'la u' because 'u' is already the number's; letters are feminine, and the article is never cut before a letter's name: la u, la a, la hac."
        ),
        Phrase(
            text: "ve baixa",
            translation: "the letter V",
            deck: "Paraules · L'alfabet",
            focusNote: "BEH BAI-shə. 've baixa', low v: the v is said as a b, so 'baixa' is what tells it from be alta. The x is 'sh'."
        ),
        Phrase(
            text: "ve doble",
            translation: "the letter W",
            deck: "Paraules · L'alfabet",
            focusNote: "BEH DO-blə. 'Double v', the name the IEC gives first ('doble ve' is heard too), with the v said as a b."
        ),
        Phrase(
            text: "ics",
            translation: "the letter X",
            deck: "Paraules · L'alfabet",
            focusNote: "EEKS. One syllable, with the i pure."
        ),
        Phrase(
            text: "i grega",
            translation: "the letter Y",
            deck: "Paraules · L'alfabet",
            focusNote: "EE GREH-gə. 'Greek i': open e, a soft g, and a schwa at the end."
        ),
        Phrase(
            text: "zeta",
            translation: "the letter Z",
            deck: "Paraules · L'alfabet",
            focusNote: "ZEH-tə. The z buzzes, as in 'zoo' — not the th of Spanish 'zeta'. Open e."
        ),
        Phrase(
            text: "ce trencada",
            translation: "the letter Ç",
            deck: "Paraules · L'alfabet",
            focusNote: "SEH trəng-KAH-də. 'Broken c': the n turns to ng before the c, and the d between vowels is soft."
        ),
        Phrase(
            text: "ela geminada",
            translation: "the letter L·L",
            deck: "Paraules · L'alfabet",
            focusNote: "EH-lə zhə-mi-NAH-də. The doubled l of 'col·legi'; when spelling, say 'ela geminada'."
        ),
    ]

    // MARK: - Intercanvi

    /// The survival kit for a conversation that is running faster than you
    /// can follow. Chatting successfully is mostly a matter of keeping the
    /// chat alive when you are lost: asking for a word, asking what one meant,
    /// buying three seconds, asking to be corrected — and, in Barcelona above
    /// all, asking the other person to stay in Catalan when they hear your
    /// accent and switch to Spanish to be kind. Fourteen phrases, said at
    /// every intercanvi, and the deck the app most wants you to open before
    /// the first one. An everyday deck, so it sits on the Practice path.
    static let intercanvi: [Phrase] = [
        Phrase(
            text: "Parla'm en català, si us plau. L'estic aprenent.",
            translation: "Speak to me in Catalan, please. I'm learning it.",
            deck: "Intercanvi",
            focusNote: "PAR-ləm ən kə-tə-LÀ … ləs-TIK ə-prə-NÉN: parla'm is one word, català lands hard on the last syllable, and aprenent loses its final t.",
            situation: "The moment someone hears your accent and switches to Spanish — in Horta that will be most first conversations.",
            usageNote: "Say it early and with a smile. People switch to be helpful, and nearly everyone is pleased to be asked to stay in Catalan."
        ),
        Phrase(
            text: "No cal que canviïs. T'entenc.",
            translation: "No need to switch. I understand you.",
            deck: "Intercanvi",
            focusNote: "no KAL kə kən-BI-is tən-TENG: canviïs is three syllables with the ï said on its own, and t'entenc ends on ng plus k.",
            situation: "When they have already switched to Spanish.",
            usageNote: "Cal que + subjunctive, from Grammar, as a set phrase. Canviar → canviïs."
        ),
        Phrase(
            text: "Com es diu això en català?",
            translation: "How do you say this in Catalan?",
            deck: "Intercanvi",
            focusNote: "kom əz DIU ə-SHÒ ən kə-tə-LÀ: es before a vowel is a z, and això has the sh of 'shoe' with the stress on the ò.",
            usageNote: "Point at the thing, or say the English word in place of això."
        ),
        Phrase(
            text: "Què vol dir «pinya»?",
            translation: "What does 'pinya' mean?",
            deck: "Intercanvi",
            focusNote: "kè BOL DI PI-nyə: què has an open è, the v of vol is a b, and dir drops its r like every other infinitive.",
            usageNote: "Swap in any word you didn't catch. The stress sits on vol."
        ),
        Phrase(
            text: "No ho he entès.",
            translation: "I didn't catch that.",
            deck: "Intercanvi",
            focusNote: "no u É ən-TÈS: ho is 'u' and he is a bare é, so it runs no-u-é. Entès ends on an open è and a hard s.",
            usageNote: "Softer than 'repeat that': it says the fault was yours, and it usually gets a slower second go."
        ),
        Phrase(
            text: "Ho pots dir d'una altra manera?",
            translation: "Can you say it another way?",
            deck: "Intercanvi",
            focusNote: "u POTS DI DU-nal-trə mə-NÉ-rə: d'una altra runs together as one word — dunaltra.",
            usageNote: "Better than asking for a repeat, which hands you the same words you missed."
        ),
        Phrase(
            text: "Espera, que ho busco.",
            translation: "Hang on, I'll look it up.",
            deck: "Intercanvi",
            focusNote: "əs-PÉ-rə kə u BUS-ku: two u sounds in a row — the ho and the end of busco.",
            usageNote: "Reaching for the phone is fine at an intercanvi; saying so first keeps the turn yours."
        ),
        Phrase(
            text: "Com s'escriu?",
            translation: "How do you spell it?",
            deck: "Intercanvi",
            focusNote: "kom səs-KRIU: the iu is one gliding syllable, like 'eew' said fast.",
            usageNote: "For a word you want to look up later, or to keep as a card."
        ),
        Phrase(
            text: "Ho he dit bé?",
            translation: "Did I say that right?",
            deck: "Intercanvi",
            focusNote: "u É DIT BÉ: four short syllables, the last with a closed é like the French été.",
            usageNote: "Ask it about one sentence and you get one correction. Ask it about everything and you get none."
        ),
        Phrase(
            text: "Corregeix-me, si us plau.",
            translation: "Correct me, please.",
            deck: "Intercanvi",
            focusNote: "ku-rrə-JEISH-mə: a rolled rr, the soft j of 'measure', and a sh before the -me.",
            usageNote: "Most people won't correct you unless asked. Ask once at the start and they will."
        ),
        Phrase(
            text: "Perdona, m'he perdut.",
            translation: "Sorry, I've lost the thread.",
            deck: "Intercanvi",
            focusNote: "pər-DO-nə mé pər-DUT: m'he is one syllable, and perdut lands on the end with a hard t.",
            situation: "When the conversation has run past you.",
            usageNote: "The same words as being lost in the street. Here they mean the thread."
        ),
        Phrase(
            text: "Un moment, que hi penso.",
            translation: "Hang on, I'm thinking.",
            deck: "Intercanvi",
            focusNote: "un mu-MÉN kə i PÈN-su: moment loses its t, hi is a bare i, penso ends in u.",
            usageNote: "Buys the three seconds a sentence needs. The que just links: 'because I'm thinking about it'."
        ),
        Phrase(
            text: "Ho entenc, però no sé com dir-ho.",
            translation: "I understand, but I don't know how to say it.",
            deck: "Intercanvi",
            focusNote: "u ən-TENG pə-RÒ no SÉ kom DI-ru: the r of dir comes back before -ho, and the ho is u.",
            usageNote: "The most honest sentence at any intercanvi, and the one that gets you the word."
        ),
        Phrase(
            text: "Fa un any que aprenc català.",
            translation: "I've been learning Catalan for a year.",
            deck: "Intercanvi",
            focusNote: "fə u-NANY kə ə-PRENG kə-tə-LÀ: any ends on the ny of 'canyon', and aprenc on ng plus k.",
            usageNote: "Fa + time + que + present is how Catalan says 'have been doing for'. Swap un any for sis mesos or dos anys."
        ),
    ]

    // MARK: - Nadal


    /// Christmas small talk, for the weeks when everyone asks what you're doing.
    /// Ten lines of the standard conversation — plans, family coming, going
    /// away, and you? — then what you'll hear back, the goodbyes, and a
    /// little local colour (Sant Esteve, the tió, the Pastorets). An everyday
    /// deck, last in `catalanStarterDecks` so the path's colours don't move.
    static let nadal: [Phrase] = [
        Phrase(
            text: "Tens algun pla per Nadal?",
            translation: "Do you have any plans for Christmas?",
            deck: "Nadal",
            focusNote: "TENZ əl-GUN PLA pər nə-DAL: the s of tens turns to z before the vowel, and Nadal is nə-DAL, the first a a schwa and the stress on the end.",
            situation: "The opener everyone uses from late November.",
            usageNote: "Per Nadal, never a Nadal: Catalan says per for a festival, like per Reis and per Sant Joan."
        ),
        Phrase(
            text: "Els meus pares venen de Londres per Nadal i es queden fins a Reis.",
            translation: "My parents are coming from London for Christmas and staying until Kings' Day.",
            deck: "Nadal",
            focusNote: "əlz MEUS PA-rəs BE-nən … FINZ ə REIS: the v of venen is a b, fins a runs together with a z, and Reis is one syllable rhyming with 'race'.",
            usageNote: "Reis is 6 January, when the presents come. Venen is written without its old accent since the 2016 spelling reform."
        ),
        Phrase(
            text: "La meva dona treballa a Glasgow.",
            translation: "My wife is working in Glasgow.",
            deck: "Nadal",
            focusNote: "lə ME-bə DO-nə trə-BA-λə: meva has a b for its v, both a's at the ends are schwas, and treballa has the ll of 'million'."
        ),
        Phrase(
            text: "Així que hi aniré per Nadal.",
            translation: "So I'll go there for Christmas.",
            deck: "Nadal",
            focusNote: "ə-SHI kə i ə-ni-RÉ: així has the sh of 'shoe', hi is a bare i, and aniré lands on its last syllable.",
            usageNote: "Hi is 'there' — Glasgow. Catalan keeps it even when the place was named a moment ago."
        ),
        Phrase(
            text: "Hi farà un fred que pela.",
            translation: "It's going to be freezing.",
            deck: "Nadal",
            focusNote: "i fə-RA un FRET kə PE-lə: the d of fred comes out as a t, and pela ends in a schwa.",
            usageNote: "Literally 'a cold that peels'. The everyday way to say bitterly cold."
        ),
        Phrase(
            text: "Tant de bo em pogués quedar aquí.",
            translation: "I wish I could stay here.",
            deck: "Nadal",
            focusNote: "TAN də BO əm pu-GÉS kə-DA ə-KÍ: tant loses its t before de, the o of pogués is a u, and quedar drops its r.",
            usageNote: "Tant de bo takes the subjunctive. M'agradaria quedar-me aquí is the softer way."
        ),
        Phrase(
            text: "I tu, quins plans tens?",
            translation: "And you, what are your plans?",
            deck: "Nadal",
            focusNote: "i TU KINS PLANS TENS: qu before i is a plain k with no w, and all three last words end on a hard s.",
            usageNote: "Or just I tu, què? — and you?"
        ),
        Phrase(
            text: "Què fas per Nadal?",
            translation: "What are you doing for Christmas?",
            deck: "Nadal",
            focusNote: "kè FAS pər nə-DAL: què has an open è, and per is a quick pər.",
            usageNote: "Què faràs per Nadal? is the same with the future."
        ),
        Phrase(
            text: "Et quedes a Barcelona?",
            translation: "Are you staying in Barcelona?",
            deck: "Nadal",
            focusNote: "ət KE-dəz ə bər-sə-LO-nə: quedes runs into a with a z, and Barcelona has three schwas round the stressed lo."
        ),
        Phrase(
            text: "El que més m'agrada d'aquestes dates és quan les famílies van a buscar el tió al parc.",
            translation: "My favourite thing at this time of year is when families go looking for the tió in the park.",
            deck: "Nadal",
            focusNote: "mə-GRA-də … bus-KA əl ti-Ó əl PARK: buscar drops its r, tió is two syllables with the stress on the ó, and parc ends on a k.",
            situation: "Your line about Barcelona at Christmas.",
            usageNote: "The tió is the log that the children feed and then beat on Christmas Eve until it 'poops' presents."
        ),
        Phrase(
            text: "Ja ho tens tot a punt?",
            translation: "Have you got everything ready?",
            deck: "Nadal",
            focusNote: "JA u TENS TO-tə PUN: ja has the soft j of 'measure', tot a runs together, and punt loses its t.",
            usageNote: "A punt is 'ready'. You'll hear it every day in December."
        ),
        Phrase(
            text: "Ja tens els regals?",
            translation: "Have you got your presents yet?",
            deck: "Nadal",
            focusNote: "JA TEN-zəlz rrə-GALS: tens els runs together with a z, and regals starts with a rolled r."
        ),
        Phrase(
            text: "Anem al poble, a casa dels meus sogres.",
            translation: "We're going to the village, to my in-laws'.",
            deck: "Nadal",
            focusNote: "ə-NEM əl PO-blə … dəlz MEUS SO-grəs: poble ends in a schwa, and dels meus runs together with a z.",
            situation: "An answer you'll hear back.",
            usageNote: "El poble is wherever the family comes from — half of Barcelona leaves for one at Christmas."
        ),
        Phrase(
            text: "Ens quedem aquí, tranquil·lets.",
            translation: "We're staying here, nice and quiet.",
            deck: "Nadal",
            focusNote: "əns kə-DE-mə-KÍ trən-kil-LETS: quedem aquí runs together, and the l·l of tranquil·lets is a long double l.",
            situation: "An answer you'll hear back."
        ),
        Phrase(
            text: "Fem el dinar de Nadal a casa.",
            translation: "We're doing Christmas lunch at home.",
            deck: "Nadal",
            focusNote: "FE-məl di-NA də nə-DAL: fem el runs together, and dinar drops its r.",
            usageNote: "The big meal is lunch on the 25th, not dinner."
        ),
        Phrase(
            text: "I per Sant Esteve, canelons!",
            translation: "And on St Stephen's Day, canelons!",
            deck: "Nadal",
            focusNote: "SAN-təs-TE-bə kə-nə-LONS: the t of Sant comes back before Esteve, and the v of Esteve is a b.",
            usageNote: "26 December is a holiday here, and canelons made from the Christmas leftovers are the meal. Locals will enjoy you knowing it."
        ),
        Phrase(
            text: "Bon Nadal!",
            translation: "Happy Christmas!",
            deck: "Nadal",
            focusNote: "BON nə-DAL: the first a of Nadal is a schwa, and the l at the end is dark, like 'full'."
        ),
        Phrase(
            text: "Bones festes!",
            translation: "Happy holidays!",
            deck: "Nadal",
            focusNote: "BO-nəs FES-təs: both words end on a schwa and a hard s.",
            usageNote: "The goodbye for the whole season, Christmas to Reis."
        ),
        Phrase(
            text: "Que vagi molt bé!",
            translation: "Hope it goes well!",
            deck: "Nadal",
            focusNote: "kə BA-ʒi MOL BÉ: vagi has a b for its v and the soft j of 'measure' for its g, and molt loses its t.",
            usageNote: "What people say as you leave for the holidays."
        ),
        Phrase(
            text: "Bona entrada d'any!",
            translation: "Happy New Year!",
            deck: "Nadal",
            focusNote: "BO-nən-TRA-də DANY: bona entrada runs together as one word, and any ends on the ny of 'canyon'.",
            usageNote: "Said before New Year. After it, it's Bon any!"
        ),
        Phrase(
            text: "Igualment!",
            translation: "Same to you!",
            deck: "Nadal",
            focusNote: "i-gwəl-MÉN: the ua is one gliding syllable, and igualment loses its final t.",
            usageNote: "The answer to every Bon Nadal and Bones festes."
        ),
        Phrase(
            text: "Per Nadal, cada ovella al seu corral.",
            translation: "At Christmas, every sheep to its own fold.",
            deck: "Nadal",
            focusNote: "KA-də u-BE-λə əl SEU ku-RRAL: the o of ovella is a u, its ll is the ll of 'million', and corral has a rolled rr.",
            usageNote: "A proverb about going home for Christmas. Yours is Glasgow."
        ),
        Phrase(
            text: "Ja heu fet cagar el tió?",
            translation: "Have you made the tió poop yet?",
            deck: "Nadal",
            focusNote: "JA EU FET kə-GA əl ti-Ó: heu is one syllable, cagar drops its r, and tió is two syllables.",
            situation: "To anyone with children.",
            usageNote: "Cagar el tió is what everyone calls it, children included. Nobody is shocked."
        ),
        Phrase(
            text: "Aneu a veure els Pastorets?",
            translation: "Are you going to see the Pastorets?",
            deck: "Nadal",
            focusNote: "ə-NEU ə BEU-rə əls pəs-tu-RETS: veure has a b for its v and eu as one glide, and Pastorets turns its o into a u.",
            usageNote: "Els Pastorets is the traditional Christmas play, put on in theatres and church halls all over Catalonia."
        ),
        Phrase(
            text: "M'agradaria quedar-me aquí.",
            translation: "I'd like to stay here.",
            deck: "Nadal",
            focusNote: "mə-grə-də-RI-ə kə-DAR-mə ə-KÍ: the r of quedar comes back before -me, and every unstressed a of agradaria is a schwa.",
            usageNote: "The softer twin of Tant de bo em pogués quedar aquí."
        ),
    ]
}
