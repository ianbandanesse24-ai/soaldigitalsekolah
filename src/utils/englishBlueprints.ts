import { QuestionTier, QuestionType } from '../types/exam';

export interface EnglishBlueprint {
  rumusan: string;
  correctOption?: string;
  distractors?: string[];
  kunciSingkat?: string;
  pairs?: { premise: string; match: string }[];
  kunciEsaiSteps?: [string, string, string];
  pembahasanHint?: string;
}

export function isEnglishSubject(subject: string): boolean {
  const s = (subject || '').toLowerCase();
  return s.includes('bahasa inggris') || /\benglish\b/.test(s);
}

function pickByIdx<T>(arr: T[], idx: number): T {
  return arr[Math.abs(idx) % arr.length];
}

const ENG_INDICATOR_PHRASES = [
  'opinion', 'pendapat', 'agree', 'setuju', 'empathy', 'empati', 'dialogue', 'dialog',
  'percakapan', 'debate', 'debat', 'hedging', 'rebuttal', 'sanggahan', 'presentation',
  'presentasi', 'descriptive', 'deskriptif', 'recount', 'narrative', 'naratif',
  'social function', 'fungsi sosial', 'generic structure', 'struktur teks',
  'main idea', 'gagasan utama', 'ide pokok', 'implied', 'tersirat', 'moral', 'amanat',
  'analytical', 'hortatory', 'exposition', 'eksposisi', 'discussion', 'diskusi',
  'thesis', 'tesis', 'argument', 'argumen', 'bias', 'rhetorical', 'retorika',
  'review', 'ulasan', 'essay', 'esai', 'simple past', 'present perfect',
  'passive voice', 'kalimat pasif', 'modal', 'connector', 'konjungsi',
  'cohesive', 'kohesi', 'conditional', 'pengandaian', 'clause', 'klausa',
  'editing', 'sunting', 'grammar', 'tata bahasa', 'tense',
];

function pickEnglishByIndicator<
  T extends { rumusan: string; tags?: string[]; pembahasanHint?: string }
>(arr: T[], idx: number, indikator?: string): T {
  if (arr.length <= 1) return arr[0];
  const safeIdx = Math.abs(idx);
  if (!indikator || !indikator.trim()) {
    return arr[safeIdx % arr.length];
  }
  const indLower = indikator.toLowerCase();
  const matchedPhrases = ENG_INDICATOR_PHRASES.filter((p) => indLower.includes(p));
  const tokens = Array.from(
    new Set(
      indLower
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((t) => t.length >= 4)
    )
  );

  const scored = arr
    .map((item, origIdx) => {
      const hay = `${item.rumusan} ${(item.tags || []).join(' ')} ${item.pembahasanHint || ''}`.toLowerCase();
      let score = 0;
      for (const p of matchedPhrases) {
        if (hay.includes(p)) score += 4;
      }
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 1;
      }
      return { item, score, origIdx };
    })
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.origIdx - b.origIdx));

  const maxScore = scored[0]?.score ?? 0;
  if (maxScore <= 0) {
    return arr[safeIdx % arr.length];
  }
  // Keep top matching candidates first, then walk across remaining unique items as idx grows
  const topBand = scored.filter((s) => s.score >= Math.max(1, maxScore - 2));
  if (safeIdx < topBand.length) {
    return topBand[safeIdx].item;
  }
  return scored[safeIdx % scored.length].item;
}

type EngPgItem = {
  rumusan: string;
  correctOption: string;
  distractors: [string, string, string, string];
  pembahasanHint: string;
  tags: string[];
};

const ENG_PG_BANK: Record<QuestionTier, EngPgItem[]> = {
  LOTS: [
    {
      tags: ['opinion', 'pendapat', 'agree', 'disagree', 'dialogue', 'transactional', 'interpersonal'],
      rumusan:
        'Read the short dialogue below:\nRina: "I think our school should provide more recycling bins in the canteen."\nDito: "____. It will definitely help reduce plastic waste."\nWhich expression best completes Dito\'s response?',
      correctOption: 'I couldn\'t agree more with your idea',
      distractors: [
        'I strongly oppose what you just said',
        'That sounds completely irrelevant to us',
        'I am afraid you are entirely mistaken',
        'Why would anyone care about clean canteens',
      ],
      pembahasanHint:
        'Respons Dito mendukung usulan Rina ("It will definitely help..."), sehingga ungkapan persetujuan yang tepat adalah "I couldn\'t agree more with your idea".',
    },
    {
      tags: ['empathy', 'empati', 'dialogue', 'interpersonal'],
      rumusan:
        'Read the dialogue:\nNadia: "I didn\'t pass the debate audition even though I practiced all week."\nSalsa: "____. Don\'t give up—there will be another chance next semester."\nWhich expression shows Salsa\'s empathy?',
      correctOption: 'I\'m really sorry to hear that',
      distractors: [
        'Congratulations on your great achievement',
        'You should have expected to fail anyway',
        'That\'s none of my business at all',
        'I\'m glad the judges rejected your speech',
      ],
      pembahasanHint:
        'Ungkapan empati terhadap kekecewaan teman ditunjukkan dengan kalimat "I\'m really sorry to hear that".',
    },
    {
      tags: ['descriptive', 'social function', 'fungsi sosial', 'reading'],
      rumusan:
        'Read the excerpt:\n"Tanjung Puting National Park in Central Kalimantan is famous for its lush tropical rainforests and its orangutan rehabilitation centers. Visitors travel along the Sekonyer River on traditional klotok boats to observe wildlife in their natural habitat."\nWhat is the main communicative purpose of the text?',
      correctOption: 'To describe a particular tourist destination and its distinctive features',
      distractors: [
        'To persuade readers to ban boat tours along the river',
        'To retell a writer\'s personal childhood experience at home',
        'To explain step-by-step instructions for building a boat',
        'To debate whether rainforests are useful for agriculture',
      ],
      pembahasanHint:
        'Teks deskriptif bertujuan menggambarkan ciri khas suatu tempat atau objek tertentu ("To describe a particular tourist destination...").',
    },
    {
      tags: ['recount', 'simple past', 'tense', 'generic structure'],
      rumusan:
        'Read the sentence from a recount text:\n"Last weekend, our science club ____ the botanical garden and observed over thirty endemic plant species."\nWhich verb form correctly completes the sentence?',
      correctOption: 'visited',
      distractors: ['visits', 'is visiting', 'will visit', 'has been visiting'],
      pembahasanHint:
        'Keterangan waktu lampau "Last weekend" dan pola recount text menggunakan Simple Past Tense (verb-2: visited).',
    },
    {
      tags: ['narrative', 'generic structure', 'struktur teks', 'plot'],
      rumusan:
        'In the generic structure of a narrative text, which part introduces the main characters, the setting of time and place, and the initial situation of the story?',
      correctOption: 'Orientation',
      distractors: ['Complication', 'Resolution', 'Reiteration', 'Thesis statement'],
      pembahasanHint:
        'Bagian Orientation pada teks naratif memperkenalkan tokoh, latar waktu, dan latar tempat cerita.',
    },
    {
      tags: ['passive voice', 'kalimat pasif', 'grammar', 'language features'],
      rumusan:
        'Which sentence is grammatically written in the correct passive voice?',
      correctOption: 'The annual literacy festival is organized by the student council.',
      distractors: [
        'The student council is organized the annual literacy festival.',
        'The annual literacy festival organizes by the student council.',
        'The annual literacy festival was organizing by the student council.',
        'The annual literacy festival has organize by the student council.',
      ],
      pembahasanHint:
        'Bentuk pasif menggunakan pola be + past participle (V3): "is organized by...".',
    },
    {
      tags: ['present perfect', 'grammar', 'tense', 'language features'],
      rumusan:
        'Complete the sentence accurately:\n"Dr. Laras ____ at this research institute since 2018, and she still leads the marine biology team today."',
      correctOption: 'has worked',
      distractors: ['worked', 'works', 'is working', 'will work'],
      pembahasanHint:
        'Penanda waktu "since 2018" yang masih berlanjut hingga kini menggunakan Present Perfect Tense ("has worked").',
    },
    {
      tags: ['analytical', 'hortatory', 'exposition', 'thesis', 'tesis'],
      rumusan:
        'In an analytical exposition text, what is the primary function of the Thesis section?',
      correctOption: 'To introduce the topic and state the writer\'s main position or viewpoint',
      distractors: [
        'To tell a humorous anecdote from the writer\'s past',
        'To list random vocabulary words without a central claim',
        'To give step-by-step cooking directions to the reader',
        'To conclude a fictional fairy tale with a happy ending',
      ],
      pembahasanHint:
        'Thesis pada analytical exposition memperkenalkan topik sekaligus menyatakan posisi/pandangan penulis.',
    },
    {
      tags: ['modal', 'grammar', 'advice', 'hortatory'],
      rumusan:
        'Read the notice at the school library:\n"Students ____ return borrowed reference books within seven days to avoid late penalties."\nWhich modal verb fits the rule best?',
      correctOption: 'must',
      distractors: ['might', 'could', 'would rather', 'used to'],
      pembahasanHint:
        'Aturan wajib perpustakaan dinyatakan dengan modal keharusan "must".',
    },
    {
      tags: ['hedging', 'debate', 'discussion', 'academic', 'stance'],
      rumusan:
        'In an academic discussion, which sentence uses a polite hedging expression rather than an absolute, unsupported claim?',
      correctOption: 'The survey data seems to suggest that flexible reading hours improve focus.',
      distractors: [
        'Every single student in the world obviously hates morning classes.',
        'Anyone who disagrees with this policy is completely unreasonable.',
        'Reading hours always guarantee a hundred percent exam score forever.',
        'This single graph proves beyond all doubt that nothing else matters.',
      ],
      pembahasanHint:
        'Hedging expression menggunakan frasa hati-hati berbasis bukti seperti "seems to suggest that...".',
    },
    {
      tags: ['recount', 'generic structure', 'struktur teks', 'reading'],
      rumusan:
        'In a recount text, which section summarizes the writer\'s personal comment, feelings, or reflection after all events have taken place?',
      correctOption: 'Reorientation',
      distractors: ['Orientation', 'Complication', 'Resolution', 'Identification'],
      pembahasanHint:
        'Reorientation merupakan bagian penutup opsional pada recount text yang berisi kesan atau refleksi penulis.',
    },
    {
      tags: ['descriptive', 'generic structure', 'vocabulary', 'reading'],
      rumusan:
        'Read the opening sentence of a descriptive text:\n"Mount Bromo is an active volcano located in East Java, renowned for its dramatic sea of volcanic sand."\nWhich stage of descriptive text does this sentence represent?',
      correctOption: 'Identification',
      distractors: ['Complication', 'Recommendation', 'Reiteration', 'Counterargument'],
      pembahasanHint:
        'Kalimat pembuka teks deskriptif yang memperkenalkan objek secara umum disebut Identification.',
    },
    {
      tags: ['dialogue', 'suggestion', 'opinion', 'transactional'],
      rumusan:
        'Read the conversation:\nFajar: "Our presentation slides look too crowded with text."\nTania: "____ replacing long paragraphs with concise bullet points and a clear chart?"\nWhich expression accurately completes Tania\'s suggestion?',
      correctOption: 'How about',
      distractors: ['Why don\'t we', 'You had better', 'Let us to', 'We should'],
      pembahasanHint:
        'Kata kerja berbentuk V-ing ("replacing") setelah titik-titik sesuai dengan pola saran "How about + V-ing?".',
    },
    {
      tags: ['connector', 'grammar', 'clause', 'language features'],
      rumusan:
        'Complete the sentence accurately:\n"____ her busy training schedule, Aulia always submits her English essays before the deadline."',
      correctOption: 'Despite',
      distractors: ['Although', 'Because', 'However', 'Unless'],
      pembahasanHint:
        'Frasa nomina ("her busy training schedule") didahului preposisi pertentangan "Despite", bukan konjungsi klausa "Although".',
    },
  ],
  MOTS: [
    {
      tags: ['main idea', 'gagasan utama', 'ide pokok', 'reading', 'exposition'],
      rumusan:
        'Read the paragraph:\n"Urban vertical gardens not only beautify crowded city buildings, but they also lower indoor temperatures by absorbing solar heat. In addition, these green walls filter airborne dust particles and provide calming visual spaces for office workers."\nWhat is the main idea of the paragraph?',
      correctOption: 'Urban vertical gardens offer environmental, thermal, and psychological benefits in cities',
      distractors: [
        'Office workers prefer living in rural villages rather than tall apartment buildings',
        'Vertical gardens require expensive chemical fertilizers that harm indoor air',
        'City buildings are becoming too fragile to support any glass windows',
        'Solar panels generate more electricity when placed behind leafy green walls',
      ],
      pembahasanHint:
        'Paragraf tersebut membahas berbagai manfaat taman vertikal perkotaan bagi suhu, kualitas udara, dan kenyamanan psikologis.',
    },
    {
      tags: ['connector', 'konjungsi', 'cohesive', 'clause', 'grammar'],
      rumusan:
        'Choose the most appropriate connector to combine the ideas:\n"____ the heavy rain delayed the outdoor ceremony for nearly an hour, the students remained enthusiastic and performed well."',
      correctOption: 'Although',
      distractors: ['Because', 'Therefore', 'In addition', 'As a result'],
      pembahasanHint:
        'Dua klausa menunjukkan hubungan pertentangan (hujan deras vs tetap antusias), sehingga konjungsi yang tepat adalah "Although".',
    },
    {
      tags: ['narrative', 'implied', 'tersirat', 'moral', 'amanat'],
      rumusan:
        'Read the narrative excerpt:\n"Before the village flood, young Bima spent weeks mapping higher ground and convincing skeptical neighbors to store emergency supplies. When the river finally overflowed at midnight, every family reached safety without panic."\nWhat can be inferred about Bima\'s character?',
      correctOption: 'He is proactive, farsighted, and persistent in protecting his community',
      distractors: [
        'He is careless and ignores warnings from older villagers',
        'He enjoys causing unnecessary fear before any danger exists',
        'He refuses to cooperate with neighbors during difficult times',
        'He leaves the village early without informing anyone else',
      ],
      pembahasanHint:
        'Tindakan Bima memetakan dataran tinggi dan meyakinkan warga jauh sebelum banjir menunjukkan sikap proaktif dan visioner.',
    },
    {
      tags: ['passive voice', 'kalimat pasif', 'editing', 'grammar'],
      rumusan:
        'Read the active sentence:\n"The committee will announce the scholarship recipients tomorrow morning."\nWhich transformation into the passive voice is accurate?',
      correctOption: 'The scholarship recipients will be announced by the committee tomorrow morning.',
      distractors: [
        'The scholarship recipients will announce by the committee tomorrow morning.',
        'The scholarship recipients are announced by the committee tomorrow morning.',
        'The scholarship recipients will have announcing by the committee tomorrow morning.',
        'The scholarship recipients were being announced by the committee tomorrow morning.',
      ],
      pembahasanHint:
        'Bentuk pasif Future Tense (will + V1) berubah menjadi will + be + V3 ("will be announced").',
    },
    {
      tags: ['hortatory', 'recommendation', 'exposition', 'argument'],
      rumusan:
        'Read the closing paragraph of a hortatory exposition:\n"Considering the rising amount of food waste in school cafeterias, students should take only portions they can finish, and schools ought to compost unavoidable leftovers into garden fertilizer."\nWhy does the author use words like "should" and "ought to" here?',
      correctOption: 'To urge readers and institutions to take concrete recommended action',
      distractors: [
        'To narrate a fictional myth about ancient farming tools',
        'To ask the reader to guess the price of cafeteria meals',
        'To describe what the school building looked like fifty years ago',
        'To criticize science teachers for planting school gardens',
      ],
      pembahasanHint:
        'Teks hortatory exposition menutup argumen dengan Recommendation yang memakai modal anjuran ("should", "ought to") untuk mendorong tindakan nyata.',
    },
    {
      tags: ['conditional', 'pengandaian', 'clause', 'grammar'],
      rumusan:
        'Complete the second conditional sentence correctly:\n"If our city ____ more dedicated bicycle lanes, fewer commuters would rely on private motorcycles."',
      correctOption: 'built',
      distractors: ['builds', 'will build', 'has built', 'is building'],
      pembahasanHint:
        'Conditional Sentence Type 2 menggunakan pola If + Simple Past (V2: built), ... would + V1.',
    },
    {
      tags: ['rebuttal', 'debate', 'discussion', 'opinion'],
      rumusan:
        'During a formal debate on banning single-use plastic bottles on campus, Team A claims it is too costly for students. Which statement serves as the strongest constructive rebuttal from Team B?',
      correctOption: 'While reusable bottles carry a small upfront cost, installing free refill stations saves students money within two months.',
      distractors: [
        'Team A clearly has no understanding of basic mathematics or school budgets.',
        'Plastic bottles look colorful in trash cans, so nobody should touch them.',
        'We prefer talking about sports tournaments instead of environmental policies.',
        'Everything Team A mentioned is completely false without needing any evidence.',
      ],
      pembahasanHint:
        'Sanggahan (rebuttal) yang kuat mengakui argumen lawan secara santun ("While...") lalu membantahnya dengan data dan alasan logis.',
    },
    {
      tags: ['editing', 'sunting', 'grammar', 'error', 'clause'],
      rumusan:
        'Identify the sentence that has NO grammatical or structural error:',
      correctOption: 'Neither the coach nor the players were discouraged by the unexpected rain.',
      distractors: [
        'Each of the participants have submitted their digital portfolio on time.',
        'Despite of the heavy traffic, the guest speaker arrived ten minutes early.',
        'The documentary, which we watched it yesterday, highlighted coral restoration.',
        'Because she was exhausted after training, so she went straight to sleep.',
      ],
      pembahasanHint:
        'Pada struktur "Neither X nor Y", kata kerja mengikuti subjek terdekat ("the players" jamak -> "were"). Opsi lain memiliki kesalahan grammar ("Each... have", "Despite of", pronoun ganda "which... it", konjungsi ganda "Because... so").',
    },
    {
      tags: ['discussion', 'perspectives', 'exposition', 'reading'],
      rumusan:
        'Read the excerpt:\n"Proponents of four-day school weeks point to lower utility costs and improved teacher retention. However, critics warn that longer daily schedules may exhaust younger learners and strain working parents."\nWhat makes this text a Discussion text rather than a one-sided Analytical Exposition?',
      correctOption: 'It presents both supporting arguments and counterarguments objectively before concluding',
      distractors: [
        'It relies purely on emotional poetry to entertain the audience',
        'It avoids mentioning any drawbacks to four-day school schedules',
        'It gives step-by-step instructions on how to print school calendars',
        'It uses chronological past-tense verbs to describe one student\'s holiday',
      ],
      pembahasanHint:
        'Ciri utama Discussion text adalah menyajikan dua sudut pandang (pro dan kontra) secara berimbang.',
    },
    {
      tags: ['cohesive', 'vocabulary', 'recount', 'reading'],
      rumusan:
        'Read the sentence:\n"The volunteers worked tirelessly throughout the night to restore electricity; ____, power returned to all four neighborhood clinics by dawn."\nWhich transitional phrase creates the clearest cause-and-effect cohesion?',
      correctOption: 'consequently',
      distractors: ['nevertheless', 'on the contrary', 'meanwhile', 'otherwise'],
      pembahasanHint:
        'Pemulihan listrik merupakan akibat langsung dari kerja sukarelawan, sehingga konjungsi sebab-akibat yang tepat adalah "consequently".',
    },
    {
      tags: ['analytical', 'exposition', 'main idea', 'reading'],
      rumusan:
        'Read the excerpt:\n"Expanding green corridors along city roads significantly cools pavement temperatures during dry seasons. Furthermore, native shade trees shelter pedestrians and increase neighborhood foot traffic for local shops."\nWhich statement best summarizes the writer\'s argument?',
      correctOption: 'Planting urban shade corridors simultaneously improves city microclimates and local commerce',
      distractors: [
        'Local shop owners complain that tall trees completely hide store signs',
        'Dry seasons make it impossible for native trees to survive in urban soil',
        'Pedestrians prefer walking on unshaded asphalt roads at noon',
        'City roads should be widened by cutting down all roadside plants',
      ],
      pembahasanHint:
        'Penulis memadukan dua alasan utama: pendinginan suhu jalan kota dan peningkatan kunjungan pejalan kaki bagi toko lokal.',
    },
    {
      tags: ['dialogue', 'opinion', 'presentation', 'clarification'],
      rumusan:
        'During a group Q&A session, a classmate asks an unclear question about your chart. Which response demonstrates polite academic clarification?',
      correctOption: 'Could you please clarify whether you are asking about the 2024 figures or the projected trend?',
      distractors: [
        'Your question makes no sense at all, so please sit down quietly.',
        'I already explained everything, and I refuse to repeat a single word.',
        'Maybe you were sleeping while our team presented the first slide.',
        'Just read the small print yourself instead of interrupting the speaker.',
      ],
      pembahasanHint:
        'Klarifikasi akademik yang santun menanyakan poin spesifik secara sopan ("Could you please clarify whether...").',
    },
    {
      tags: ['present perfect', 'simple past', 'tense', 'grammar'],
      rumusan:
        'Choose the grammatically accurate pair of verbs to complete the sentence:\n"Mira ____ three short stories last year, and she ____ two literary awards so far this semester."',
      correctOption: 'wrote — has won',
      distractors: [
        'has written — won',
        'writes — will win',
        'was writing — wins',
        'had written — had win',
      ],
      pembahasanHint:
        'Klausa pertama memiliki penanda lampau selesai ("last year" -> Simple Past: wrote), sedangkan klausa kedua memakai "so far this semester" (Present Perfect: has won).',
    },
    {
      tags: ['review', 'descriptive', 'vocabulary', 'reading'],
      rumusan:
        'Read the book review sentence:\n"Although the opening chapters move deliberately, the author\'s vivid sensory imagery immerses readers in coastal village life."\nWhat does the word "vivid" most nearly mean in this context?',
      correctOption: 'Clear, detailed, and lifelike',
      distractors: ['Confusing and vague', 'Outdated and dull', 'Extremely brief', 'Strictly technical'],
      pembahasanHint:
        '"Vivid sensory imagery" berarti penggambaran indrawi yang hidup, rinci, dan jelas.',
    },
  ],
  HOTS: [
    {
      tags: ['bias', 'rhetorical', 'evaluating', 'discussion', 'analytical', 'critical'],
      rumusan:
        'Read the editorial excerpt:\n"Only shortsighted traditionalists oppose replacing every printed textbook with tablets. Digital screens instantly solve all learning difficulties, and anyone questioning screen fatigue simply fears modern progress."\nWhich critical evaluation best identifies the flaw in the author\'s argument?',
      correctOption: 'The author relies on loaded language and overgeneralization while ignoring legitimate research on screen fatigue',
      distractors: [
        'The author provides too many balanced statistics from independent education ministries',
        'The excerpt uses formal passive voice that obscures every subject of the verbs',
        'The passage fails to include any transitional words between separate paragraphs',
        'The writer excessively praises traditional printed books at the expense of digital tools',
      ],
      pembahasanHint:
        'Kutipan mengandung bias dan generalisasi berlebihan ("Only shortsighted...", "instantly solve all...") tanpa bukti empiris tentang kelelahan layar.',
    },
    {
      tags: ['implied', 'tersirat', 'inference', 'reading', 'review'],
      rumusan:
        'Read the film review excerpt:\n"While the cinematography captures breathtaking mountain landscapes, the two-hour screenplay spends more time explaining minor subplots than developing the protagonist\'s motivation, leaving the emotional climax oddly hollow."\nWhat is the reviewer\'s overall assessment of the film?',
      correctOption: 'Visually impressive, yet weakened by uneven pacing and shallow character development',
      distractors: [
        'Flawless in both visual artistry and deeply moving narrative structure',
        'Visually dull because all scenes were filmed inside dark studio rooms',
        'Too short to allow any minor subplots to appear on screen',
        'Entirely focused on the protagonist at the expense of scenery',
      ],
      pembahasanHint:
        'Pengulas memuji sinematografi ("breathtaking") namun mengkritik naskah yang mengabaikan motivasi tokoh utama sehingga klimaks terasa hampa.',
    },
    {
      tags: ['rhetorical', 'stance', 'presentation', 'hedging', 'academic'],
      rumusan:
        'A student researcher writes: "Preliminary trials indicate a 14% drop in energy use after sensor installation, though longer seasonal monitoring is required to confirm year-round savings."\nWhy is this statement considered strong academic writing?',
      correctOption: 'It pairs specific empirical evidence with appropriate hedging that acknowledges scope limits',
      distractors: [
        'It exaggerates preliminary trials to guarantee universal results in every climate',
        'It hides numerical data so readers cannot verify the measurement method',
        'It attacks rival researchers who prefer manual lighting switches',
        'It abandons formal tone by replacing measurements with personal anecdotes',
      ],
      pembahasanHint:
        'Tulisan akademik yang kuat memadukan data spesifik ("14% drop") dan kehati-hatian metodologis ("Preliminary trials indicate..., though longer... is required").',
    },
    {
      tags: ['cohesive', 'coherence', 'essay', 'editing', 'clause'],
      rumusan:
        'Read the draft paragraph:\n"(1) Public libraries remain vital community hubs in the digital age. (2) Beyond lending books, they offer free internet access, job-skill workshops, and quiet study rooms. (3) Yesterday I bought an iced coffee near the station. (4) For low-income residents, these services bridge critical educational gaps."\nHow should the writer revise the paragraph to maximize coherence?',
      correctOption: 'Delete sentence (3) because it disrupts unity and is unrelated to the topic sentence',
      distractors: [
        'Move sentence (3) to the very beginning as the new thesis statement',
        'Delete sentences (2) and (4) to focus solely on café prices near the station',
        'Replace sentence (1) with a personal story about commuting by train',
        'Repeat sentence (3) twice at the end as a formal recommendation',
      ],
      pembahasanHint:
        'Kalimat (3) tentang membeli es kopi tidak relevan dengan gagasan pokok tentang fungsi perpustakaan umum, sehingga harus dihapus demi koherensi paragraf.',
    },
    {
      tags: ['analytical', 'synthesis', 'discussion', 'evaluation', 'exposition'],
      rumusan:
        'Two articles debate AI tutoring apps in high schools:\nText 1 argues AI tutors give immediate feedback at midnight when teachers are unavailable.\nText 2 warns that overreliance on instant answers prevents students from wrestling productively with complex problems.\nWhich synthesis best reconciles both arguments into a balanced policy?',
      correctOption: 'Schools can adopt AI tutors as guided hint-providers for after-hours practice while requiring unassisted classroom problem-solving',
      distractors: [
        'Schools should ban all evening homework and abolish classroom assessments immediately',
        'Students should ask AI tutors to write their final essays without teacher supervision',
        'Teachers must remain online at midnight every day to replace all digital platforms',
        'Text 1 proves Text 2 is completely fabricated because technology never has drawbacks',
      ],
      pembahasanHint:
        'Sintesis HOTS memadukan kelebihan kedua sumber: memanfaatkan bimbingan AI sebagai petunjuk belajar mandiri sambil menjaga latihan pemecahan masalah tanpa bantuan di kelas.',
    },
    {
      tags: ['conditional', 'inversion', 'complex clauses', 'grammar'],
      rumusan:
        'Which formal inverted conditional sentence conveys the exact meaning of: "If the coastal mangroves had not been replanted in 2015, the storm surge would have flooded the harbor"?',
      correctOption: 'Had the coastal mangroves not been replanted in 2015, the storm surge would have flooded the harbor.',
      distractors: [
        'Were the coastal mangroves not replanted in 2015, the storm surge flooded the harbor.',
        'Should the coastal mangroves not be replanted in 2015, the storm surge would flood the harbor.',
        'Have the coastal mangroves not been replanted in 2015, the storm surge will flood the harbor.',
        'Did the coastal mangroves not replant in 2015, the storm surge would have flooded the harbor.',
      ],
      pembahasanHint:
        'Inversi Conditional Type 3 menghilangkan "If" dan meletakkan "Had" di awal klausa (Had + S + not + V3).',
    },
    {
      tags: ['narrative', 'rhetorical', 'literary', 'implied', 'cross-cultural'],
      rumusan:
        'Read the literary excerpt:\n"Every evening, Grandfather polished the brass compass he had never taken to sea, its needle trembling toward a horizon only his stories could reach."\nWhat does the compass symbolize in this passage?',
      correctOption: 'Unfulfilled dreams of exploration kept alive through memory and storytelling',
      distractors: [
        'A technical repair manual for maintaining modern cargo ships',
        'Grandfather\'s regret over selling his family\'s farmland for gold',
        'A strict warning against traveling during stormy ocean seasons',
        'An everyday household chore performed merely to pass the afternoon',
      ],
      pembahasanHint:
        'Kompas yang dipoles setiap malam meski tak pernah dibawa berlayar melambangkan cita-cita petualangan yang tetap hidup lewat kenangan dan cerita.',
    },
    {
      tags: ['rebuttal', 'debate', 'evaluation', 'presentation', 'persuasive'],
      rumusan:
        'A speaker argues: "Because 70% of surveyed graduates from Tech High found jobs within six months, every high school must immediately replace arts classes with coding."\nWhich logical question exposes the main weakness in the speaker\'s reasoning?',
      correctOption: 'Did Tech High\'s employment rate result from selective admissions and industry partnerships rather than removing arts classes?',
      distractors: [
        'Do students at Tech High wear blue or white uniforms on Mondays?',
        'How many letters are contained in the word "graduates"?',
        'Why do people prefer watching animated movies on weekends?',
        'Is six months shorter than one calendar year in most countries?',
      ],
      pembahasanHint:
        'Pertanyaan kritis menguji kausalitas yang melompat (correlation vs causation) serta faktor perancu seperti seleksi masuk dan kemitraan industri.',
    },
    {
      tags: ['discussion', 'analytical', 'critical', 'reading'],
      rumusan:
        'Read the two claims:\nClaim A: "Mandatory school uniforms reduce visible socioeconomic pressure among teenagers."\nClaim B: "Strict uniform rules limit students\' personal self-expression during formative years."\nWhich conclusion best evaluates the tension between both claims?',
      correctOption: 'A balanced dress guideline can maintain affordability while allowing limited personal accessories or spirit days',
      distractors: [
        'Both claims prove that teenagers should never attend high school together',
        'Claim A completely disproves that clothing has any connection to identity',
        'Schools should double uniform prices to encourage stronger discipline',
        'Claim B proves that students care only about fashion rather than grades',
      ],
      pembahasanHint:
        'Evaluasi HOTS menyeimbangkan kedua perspektif melalui kebijakan kompromi yang mempertahankan kesetaraan biaya sekaligus ruang ekspresi diri.',
    },
    {
      tags: ['hortatory', 'exposition', 'rhetorical', 'evaluating'],
      rumusan:
        'A student\'s hortatory exposition ends with: "Therefore, everyone must hate cars forever and walk twenty kilometers daily."\nWhy is this recommendation rhetorically ineffective for an academic audience?',
      correctOption: 'It uses extreme, unrealistic demands instead of actionable and evidence-based policy steps',
      distractors: [
        'It places the Recommendation section at the end rather than in the Title',
        'It includes too many feasible public-transit proposals for local planners',
        'It relies on excessively polite hedging phrases such as "might consider"',
        'It uses formal third-person pronouns throughout the closing paragraph',
      ],
      pembahasanHint:
        'Rekomendasi hortatory exposition efektif apabila realistis, terukur, dan persuasif secara logis—bukan tuntutan ekstrem.',
    },
    {
      tags: ['grammar', 'editing', 'clause', 'cohesive'],
      rumusan:
        'Which revision best corrects the dangling modifier in: "Walking into the quiet museum, the ancient bronze sculpture immediately amazed us"?',
      correctOption: 'Walking into the quiet museum, we were immediately amazed by the ancient bronze sculpture.',
      distractors: [
        'Walking into the quiet museum, the ancient bronze sculpture walking amazed us.',
        'Amazed immediately, the quiet museum walked into the bronze sculpture.',
        'Walking into the quiet museum, it immediately amazed the bronze sculpture.',
        'The ancient bronze sculpture, walking into the quiet museum, was us.',
      ],
      pembahasanHint:
        'Subjek setelah klausa partisipial "Walking into..." harus merupakan pelaku tindakan tersebut ("we"), bukan "the ancient bronze sculpture".',
    },
    {
      tags: ['implied', 'narrative', 'reading', 'inference'],
      rumusan:
        'Read the excerpt:\n"As soon as the lights flickered back on in the community hall, Maya quietly slipped her handwritten speech back into her pocket and joined the applause for the youngest speaker."\nWhat does Maya\'s action reveal about her values?',
      correctOption: 'She values encouraging an emerging speaker over claiming the spotlight for herself',
      distractors: [
        'She forgot how to read English sentences when the electricity returned',
        'She was angry that the hall lost power before her turn began',
        'She wanted to leave the building before anyone noticed her presence',
        'She doubted that the youngest speaker deserved any applause',
      ],
      pembahasanHint:
        'Maya menyimpan kembali naskah pidatonya dan ikut bertepuk tangan bagi pembicara termuda, menandakan kerendahan hati dan dukungan bagi orang lain.',
    },
    {
      tags: ['presentation', 'debate', 'hedging', 'evidence'],
      rumusan:
        'Read the research summary:\n"In a sample of 120 students, those who reviewed flashcards spaced over four days recalled 28% more vocabulary than those who crammed in one night."\nWhich conclusion is strictly supported without overclaiming?',
      correctOption: 'Spaced flashcard practice was associated with higher vocabulary recall in the observed student group',
      distractors: [
        'Flashcards eliminate the need for reading comprehension practice worldwide',
        'One-night cramming guarantees zero memory retention for every learner',
        'Grammar tests are completely unnecessary once students memorize 120 words',
        'All 120 students achieved identical scores on their final speaking exams',
      ],
      pembahasanHint:
        'Kesimpulan ilmiah yang tepat membatasi klaim sesuai sampel dan temuan ("was associated with higher recall in the observed group") tanpa generalisasi mutlak.',
    },
    {
      tags: ['passive voice', 'complex clauses', 'editing', 'grammar'],
      rumusan:
        'Which sentence combines two clauses smoothly using a non-defining relative clause and accurate passive voice?',
      correctOption: 'The digital archive, which was curated by senior students last spring, now serves three neighboring schools.',
      distractors: [
        'The digital archive, that was curated by senior students last spring, now serves three neighboring schools.',
        'The digital archive, which curated by senior students last spring, now serves three neighboring schools.',
        'The digital archive, whom was curated by senior students last spring, now serves three neighboring schools.',
        'The digital archive, which was curating by senior students last spring, now serve three neighboring schools.',
      ],
      pembahasanHint:
        'Non-defining relative clause memakai "which" (bukan "that"/"whom") diikuti passive voice "was curated".',
    },
  ],
};

const ENG_SHORT_BANK: {
  rumusan: string;
  kunciSingkat: string;
  pembahasanHint: string;
  tags: string[];
}[] = [
  {
    tags: ['passive voice', 'kalimat pasif', 'grammar'],
    rumusan:
      'Rewrite the verb in parentheses in the correct passive form:\n"Solar panels ____ (install) on the school rooftop by certified technicians last month."',
    kunciSingkat: 'were installed',
    pembahasanHint:
      'Subjek jamak "Solar panels" dengan penanda waktu lampau "last month" memerlukan pola pasif Simple Past jamak: were + V3 (were installed).',
  },
  {
    tags: ['simple past', 'recount', 'tense', 'grammar'],
    rumusan:
      'Complete the recount sentence with the correct past form of the verb in parentheses:\n"Two days ago, our class ____ (visit) the city museum to document local heritage artifacts."',
    kunciSingkat: 'visited',
    pembahasanHint:
      'Keterangan "Two days ago" menuntut Simple Past Tense (V2: visited).',
  },
  {
    tags: ['present perfect', 'tense', 'grammar'],
    rumusan:
      'Fill in the blank using the Present Perfect Tense:\n"The debate team ____ (win) three regional trophies since 2023."',
    kunciSingkat: 'has won',
    pembahasanHint:
      'Subjek tunggal "The debate team" dengan "since 2023" menggunakan has + V3 (has won).',
  },
  {
    tags: ['connector', 'cohesive', 'konjungsi', 'grammar'],
    rumusan:
      'Write ONE logical contrast connector to complete the sentence:\n"The outdoor experiment faced strong winds; ____, the students gathered accurate measurements."',
    kunciSingkat: 'however',
    pembahasanHint:
      'Hubungan pertentangan antarkalimat dengan titik koma dan koma menggunakan "however" (atau "nevertheless").',
  },
  {
    tags: ['narrative', 'generic structure', 'struktur teks'],
    rumusan:
      'In a narrative text, what is the exact term for the stage where the main conflict or problem is finally solved?',
    kunciSingkat: 'Resolution',
    pembahasanHint:
      'Tahap penyelesaian konflik dalam struktur teks naratif disebut Resolution.',
  },
  {
    tags: ['analytical', 'exposition', 'generic structure'],
    rumusan:
      'What is the first section of an analytical exposition text that introduces the issue and the writer\'s stance?',
    kunciSingkat: 'Thesis',
    pembahasanHint:
      'Bagian pembuka teks analytical exposition yang memuat topik dan posisi penulis adalah Thesis.',
  },
  {
    tags: ['conditional', 'grammar', 'clause'],
    rumusan:
      'Complete the Type 1 conditional sentence with the right verb form:\n"If you practice speaking daily, your fluency ____ (improve) noticeably."',
    kunciSingkat: 'will improve',
    pembahasanHint:
      'Conditional Sentence Type 1 berpola If + Present Simple, ... will + V1 (will improve).',
  },
  {
    tags: ['opinion', 'agree', 'dialogue', 'hedging'],
    rumusan:
      'Complete the polite disagreement expression:\n"I see your point; ____, I believe we should review the budget data first."',
    kunciSingkat: 'however',
    pembahasanHint:
      'Ungkapan ketidaksetujuan santun memvalidasi pendapat lawan bicara lalu menyisipkan kata hubung pertentangan "however".',
  },
  {
    tags: ['conditional', 'grammar', 'clause'],
    rumusan:
      'Complete the Type 2 conditional sentence with the accurate verb form:\n"If our school library ____ (stay) open until 5 p.m., more students would finish their research on campus."',
    kunciSingkat: 'stayed',
    pembahasanHint:
      'Conditional Sentence Type 2 menggunakan pola If + Simple Past (V2: stayed), ... would + V1.',
  },
  {
    tags: ['modal', 'hortatory', 'grammar'],
    rumusan:
      'Write ONE modal verb expressing obligation to complete the rule:\n"All lab visitors ____ wear safety goggles before entering the chemistry wing."',
    kunciSingkat: 'must',
    pembahasanHint:
      'Aturan keselamatan wajib dinyatakan dengan modal "must".',
  },
  {
    tags: ['descriptive', 'generic structure', 'vocabulary'],
    rumusan:
      'In a descriptive text, what is the name of the first part that introduces the specific person, place, or object to be described?',
    kunciSingkat: 'Identification',
    pembahasanHint:
      'Struktur teks deskriptif terdiri atas Identification (pengenalan objek) dan Description (rincian ciri).',
  },
  {
    tags: ['analytical', 'hortatory', 'exposition'],
    rumusan:
      'What is the name of the final paragraph in a hortatory exposition that advises readers on what should or should not be done?',
    kunciSingkat: 'Recommendation',
    pembahasanHint:
      'Penutup teks hortatory exposition berisi saran tindakan nyata yang disebut Recommendation.',
  },
];

const ENG_MATCHING_BANK: {
  rumusan: string;
  pairs: { premise: string; match: string }[];
  pembahasanHint: string;
  tags: string[];
}[] = [
  {
    tags: ['social function', 'narrative', 'descriptive', 'recount', 'exposition', 'discussion'],
    rumusan:
      'Match each English text genre in Column A with its primary communicative purpose in Column B.',
    pairs: [
      { premise: 'Narrative Text', match: 'To entertain readers through a story with conflict and resolution' },
      { premise: 'Analytical Exposition', match: 'To persuade readers that an issue is important using logical arguments' },
      { premise: 'Discussion Text', match: 'To present balanced arguments from both supporting and opposing sides' },
      { premise: 'Descriptive Text', match: 'To describe specific characteristics of a person, place, or object' },
    ],
    pembahasanHint:
      'Setiap jenis teks bahasa Inggris memiliki fungsi sosial (communicative purpose) yang khas.',
  },
  {
    tags: ['opinion', 'agree', 'empathy', 'hedging', 'rebuttal', 'debate'],
    rumusan:
      'Match each speaking expression in Column A with its communicative function in Column B.',
    pairs: [
      { premise: '"From my perspective, renewable energy is vital."', match: 'Stating an opinion' },
      { premise: '"I\'m truly sorry to hear about your setback."', match: 'Expressing empathy' },
      { premise: '"The findings seem to indicate a modest gain."', match: 'Using academic hedging' },
      { premise: '"While cost is a concern, long-term savings outweigh it."', match: 'Delivering a rebuttal' },
    ],
    pembahasanHint:
      'Ungkapan transaksional/debat dipasangkan sesuai fungsi komunikatifnya dalam interaksi berbahasa Inggris.',
  },
  {
    tags: ['grammar', 'simple past', 'present perfect', 'passive voice', 'conditional'],
    rumusan:
      'Match each grammatical structure in Column A with the accurate example sentence in Column B.',
    pairs: [
      { premise: 'Simple Past Tense', match: 'The science fair opened yesterday morning.' },
      { premise: 'Present Perfect Tense', match: 'She has published three essays since January.' },
      { premise: 'Passive Voice', match: 'The research report was reviewed by the panel.' },
      { premise: 'Conditional Type 2', match: 'If we had more time, we would test both models.' },
    ],
    pembahasanHint:
      'Setiap kaidah tata bahasa dipasangkan dengan contoh kalimat yang tepat struktur tenses/voice-nya.',
  },
  {
    tags: ['connector', 'cohesive', 'writing', 'clause'],
    rumusan:
      'Match each cohesive connector in Column A with the logical relationship it signals in Column B.',
    pairs: [
      { premise: 'Nevertheless / However', match: 'Contrast between two ideas' },
      { premise: 'Consequently / Therefore', match: 'Cause and effect result' },
      { premise: 'Furthermore / Moreover', match: 'Adding supporting information' },
      { premise: 'For instance / Such as', match: 'Providing a specific example' },
    ],
    pembahasanHint:
      'Penanda kohesi menghubungkan gagasan antar-klausa atau antar-paragraf sesuai hubungan logisnya.',
  },
  {
    tags: ['narrative', 'recount', 'descriptive', 'generic structure'],
    rumusan:
      'Match each generic structure component in Column A with its exact role in Column B.',
    pairs: [
      { premise: 'Orientation', match: 'Introduces characters, setting of time, and place' },
      { premise: 'Complication', match: 'Develops the main conflict or crisis in a story' },
      { premise: 'Resolution', match: 'Provides the outcome or solution to the conflict' },
      { premise: 'Thesis', match: 'States the writer\'s main stance in an exposition' },
    ],
    pembahasanHint:
      'Bagian struktur teks naratif dan eksposisi dipasangkan sesuai fungsi komunikatif masing-masing.',
  },
  {
    tags: ['debate', 'discussion', 'academic', 'review'],
    rumusan:
      'Match each academic writing term in Column A with its correct definition in Column B.',
    pairs: [
      { premise: 'Hedging', match: 'Using cautious language to avoid sweeping overclaims' },
      { premise: 'Rebuttal', match: 'Responding to an opposing point with reasoned counter-evidence' },
      { premise: 'Topic Sentence', match: 'Expressing the central controlling idea of a paragraph' },
      { premise: 'Synthesis', match: 'Integrating multiple perspectives into a unified conclusion' },
    ],
    pembahasanHint:
      'Istilah keterampilan literasi akademik bahasa Inggris dipasangkan dengan definisi fungsionalnya.',
  },
];

const ENG_ESSAY_BANK: {
  rumusan: string;
  kunciEsaiSteps: [string, string, string];
  pembahasanHint: string;
  tags: string[];
}[] = [
  {
    tags: ['analytical', 'hortatory', 'exposition', 'essay', 'thesis', 'argument'],
    rumusan:
      'Write a short analytical paragraph (4–5 sentences) in English supporting the statement: "School libraries should provide quiet zones as well as collaborative discussion corners." Include a clear thesis sentence, two supporting reasons, and a concluding remark.',
    kunciEsaiSteps: [
      'States a clear thesis sentence supporting both quiet zones and collaborative corners in school libraries',
      'Develops two logical supporting reasons with coherent connectors (e.g., First, Moreover, Consequently)',
      'Uses accurate English grammar, academic vocabulary, and a clear concluding sentence',
    ],
    pembahasanHint:
      'Penilaian esai berfokus pada kejelasan thesis statement, dua alasan logis, kohesi antar-kalimat, dan ketepatan tata bahasa Inggris.',
  },
  {
    tags: ['passive voice', 'simple past', 'editing', 'grammar'],
    rumusan:
      'Transform the following three active sentences into accurate passive voice sentences in English:\n1. The robotics club designed a solar-powered water filter.\n2. The teachers are evaluating the final oral presentations.\n3. Students must submit all laboratory reports before Friday.',
    kunciEsaiSteps: [
      '1. A solar-powered water filter was designed by the robotics club.',
      '2. The final oral presentations are being evaluated by the teachers.',
      '3. All laboratory reports must be submitted by students before Friday.',
    ],
    pembahasanHint:
      'Setiap kalimat pasif harus mempertahankan tense asli: Simple Past (was designed), Present Continuous (are being evaluated), dan Modal (must be submitted).',
  },
  {
    tags: ['debate', 'hedging', 'rebuttal', 'discussion', 'stance'],
    rumusan:
      'Read the claim: "Artificial intelligence tools should completely replace human feedback in writing classes."\nWrite a structured English rebuttal (3–4 sentences) that acknowledges one potential benefit using a hedging phrase and then presents two reasoned counterarguments.',
    kunciEsaiSteps: [
      'Acknowledges one benefit politely with a hedging expression (e.g., "While AI tools may help flag surface errors...")',
      'Presents two clear counterarguments emphasizing human nuance, empathy, and critical dialogue',
      'Maintains formal, respectful academic English tone and accurate sentence structure',
    ],
    pembahasanHint:
      'Sanggahan debat yang baik menggunakan hedging, mengakui konteks, lalu memberi dua alasan tandingan yang logis dalam bahasa Inggris.',
  },
  {
    tags: ['narrative', 'recount', 'descriptive', 'writing'],
    rumusan:
      'Write a brief recount paragraph (4–5 sentences) in English about a memorable school science or cultural project you joined. Use Simple Past Tense verbs and at least two time connectors (such as "First", "Afterward", or "Finally").',
    kunciEsaiSteps: [
      'Includes clear orientation (who, when, where, and what project) in English',
      'Sequences events chronologically using at least two time connectors',
      'Uses Simple Past Tense consistently with accurate spelling and punctuation',
    ],
    pembahasanHint:
      'Teks recount dinilai dari orientasi, urutan peristiwa dengan time connectors, dan konsistensi Simple Past Tense.',
  },
  {
    tags: ['editing', 'cohesive', 'review', 'clause', 'essay'],
    rumusan:
      'Identify and correct the THREE grammatical or coherence errors in the following English paragraph, then rewrite the corrected paragraph:\n"Although public parks offer clean air, but many teenagers rarely visits them. Because they spend hours on phones, so outdoor spaces stay empty. Last week, a new running track was builded near our school."',
    kunciEsaiSteps: [
      'Removes double conjunctions ("Although... but" and "Because... so") and fixes subject-verb agreement ("teenagers rarely visit")',
      'Corrects irregular past participle from "builded" to "built" in the passive construction ("was built")',
      'Rewrites the complete three-sentence paragraph accurately and coherently in English',
    ],
    pembahasanHint:
      'Tiga perbaikan utama: penghapusan konjungsi ganda, kesesuaian subjek jamak ("teenagers visit"), dan bentuk pasif irregular verb ("was built").',
  },
  {
    tags: ['discussion', 'debate', 'balanced', 'essay'],
    rumusan:
      'Write a short balanced Discussion paragraph (4–5 sentences) in English on the topic: "Should high schools allow smartphones during break times?" Present one supporting argument, one opposing argument using a contrast connector, and a brief concluding recommendation.',
    kunciEsaiSteps: [
      'Presents one clear supporting point and one counterargument in natural English',
      'Connects contrasting perspectives smoothly with cohesive markers (e.g., However, On the other hand)',
      'Closes with a reasoned recommendation using accurate grammar and mechanics',
    ],
    pembahasanHint:
      'Paragraf Discussion harus memuat sudut pandang pro dan kontra secara seimbang sebelum ditutup simpulan/rekomendasi.',
  },
  {
    tags: ['conditional', 'opinion', 'dialogue', 'writing'],
    rumusan:
      'Write a 4-line polite English dialogue between two classmates discussing how to reduce paper waste at school. Include one agreement expression and one Type 1 conditional sentence.',
    kunciEsaiSteps: [
      'Writes a natural 4-line dialogue focused on reducing school paper waste',
      'Uses an accurate agreement expression (e.g., "I completely agree" / "That makes a lot of sense")',
      'Includes a grammatically correct Type 1 conditional sentence (If + Present Simple, ... will + V1)',
    ],
    pembahasanHint:
      'Dialog dinilai dari kewajaran interaksi, ketepatan ungkapan persetujuan, dan struktur Conditional Type 1.',
  },
  {
    tags: ['descriptive', 'review', 'vocabulary', 'writing'],
    rumusan:
      'Write a short descriptive review (4–5 sentences) in English about a public library, museum, or natural landmark you recommend visiting. Highlight two distinctive features using vivid adjectives and accurate Simple Present Tense.',
    kunciEsaiSteps: [
      'Opens with a clear identification of the place or landmark recommended',
      'Describes two distinctive features using vivid adjectives and sensory details',
      'Applies Simple Present Tense consistently with accurate punctuation and spelling',
    ],
    pembahasanHint:
      'Teks deskriptif/ulasan dinilai dari kejelasan identifikasi tempat, kosakata deskriptif, dan konsistensi Simple Present Tense.',
  },
];

function buildEnglishIndicatorGuidedBlueprint(params: {
  indikator: string;
  type: QuestionType;
  cleanBab: string;
  cleanSub: string;
  subject: string;
  variantIdx: number;
}): EnglishBlueprint {
  const { indikator, type, variantIdx } = params;
  const indLower = indikator.toLowerCase();

  const wantsDialogue = /dialog|percakapan|ungu?kapan|speaking|listening|opinion|pendapat|setuju|empati|saran|suggestion/.test(indLower);
  const wantsText = /teks|bacaan|paragraf|naratif|narrative|deskriptif|descriptive|recount|eksposisi|exposition|diskusi|discussion|ulasan|review|gagasan|ide pokok|tersirat|amanat/.test(indLower);
  const wantsGrammar = /kalimat|grammar|tata bahasa|tense|past|perfect|pasif|passive|modal|konjungsi|connector|klausa|clause|pengandaian|conditional|sunting|editing/.test(indLower);

  const allPg = ENG_PG_BANK.MOTS.concat(ENG_PG_BANK.LOTS, ENG_PG_BANK.HOTS);
  const prioritizedPg = [...allPg].sort((a, b) => {
    const scoreItem = (item: EngPgItem) => {
      let s = 0;
      if (wantsDialogue && item.tags.some((t) => ['dialogue', 'opinion', 'empathy', 'hedging', 'rebuttal', 'debate', 'suggestion'].includes(t))) s += 2;
      if (wantsText && item.tags.some((t) => ['reading', 'narrative', 'descriptive', 'recount', 'analytical', 'hortatory', 'discussion', 'review', 'main idea', 'implied'].includes(t))) s += 2;
      if (wantsGrammar && item.tags.some((t) => ['grammar', 'passive voice', 'simple past', 'present perfect', 'modal', 'connector', 'conditional', 'editing', 'clause'].includes(t))) s += 2;
      return s;
    };
    return scoreItem(b) - scoreItem(a);
  });

  if (type === 'PG' && prioritizedPg.length > 0) {
    const picked = pickEnglishByIndicator(prioritizedPg, variantIdx, indikator);
    return {
      rumusan: picked.rumusan,
      correctOption: picked.correctOption,
      distractors: [...picked.distractors],
      pembahasanHint: picked.pembahasanHint,
    };
  }

  if (type === 'JAWABAN_SINGKAT') {
    const picked = pickEnglishByIndicator(ENG_SHORT_BANK, variantIdx, indikator);
    return {
      rumusan: picked.rumusan,
      kunciSingkat: picked.kunciSingkat,
      pembahasanHint: picked.pembahasanHint,
    };
  }

  if (type === 'MENJODOHKAN') {
    const picked = pickEnglishByIndicator(ENG_MATCHING_BANK, variantIdx, indikator);
    return {
      rumusan: picked.rumusan,
      pairs: picked.pairs,
      pembahasanHint: picked.pembahasanHint,
    };
  }

  const pickedEssay = pickEnglishByIndicator(ENG_ESSAY_BANK, variantIdx, indikator);
  return {
    rumusan: pickedEssay.rumusan,
    kunciEsaiSteps: pickedEssay.kunciEsaiSteps,
    pembahasanHint: pickedEssay.pembahasanHint,
  };
}

export function buildEnglishQuestionBlueprint(params: {
  subject: string;
  babTitle: string;
  scope: string;
  subtopic: string;
  altSubtopic: string;
  tier: QuestionTier;
  type: QuestionType;
  variantIdx: number;
  indikator?: string;
}): EnglishBlueprint {
  const {
    subject,
    babTitle,
    scope,
    subtopic,
    tier,
    type,
    variantIdx,
    indikator,
  } = params;

  const cleanBab = babTitle.replace(/^Bab\s*\d+\s*:\s*/i, '').trim() || 'English Topics';
  const cleanSub = subtopic.replace(/\s+/g, ' ').trim() || cleanBab;
  const combinedHint = `${indikator || ''} ${cleanSub} ${scope} ${cleanBab}`.trim();

  if (indikator && indikator.trim().length > 12) {
    return buildEnglishIndicatorGuidedBlueprint({
      indikator,
      type,
      cleanBab,
      cleanSub,
      subject,
      variantIdx,
    });
  }

  if (type === 'PG') {
    const tierPool = ENG_PG_BANK[tier] || ENG_PG_BANK.MOTS;
    const picked = pickEnglishByIndicator(tierPool, variantIdx, combinedHint);
    return {
      rumusan: picked.rumusan,
      correctOption: picked.correctOption,
      distractors: [...picked.distractors],
      pembahasanHint: picked.pembahasanHint,
    };
  }

  if (type === 'JAWABAN_SINGKAT') {
    const picked = pickEnglishByIndicator(ENG_SHORT_BANK, variantIdx, combinedHint);
    return {
      rumusan: picked.rumusan,
      kunciSingkat: picked.kunciSingkat,
      pembahasanHint: picked.pembahasanHint,
    };
  }

  if (type === 'MENJODOHKAN') {
    const picked = pickEnglishByIndicator(ENG_MATCHING_BANK, variantIdx, combinedHint);
    return {
      rumusan: picked.rumusan,
      pairs: picked.pairs,
      pembahasanHint: picked.pembahasanHint,
    };
  }

  const pickedEssay = pickEnglishByIndicator(ENG_ESSAY_BANK, variantIdx, combinedHint);
  return {
    rumusan: pickedEssay.rumusan,
    kunciEsaiSteps: pickedEssay.kunciEsaiSteps,
    pembahasanHint: pickedEssay.pembahasanHint,
  };
}
