import {
  CEFRLevel,
  CustomRoleplayConfig,
  ListeningLesson,
  PlacementAnswerRecord,
  PlacementQuestion,
  PlacementResult,
  ReadingLesson,
  RoleplayMessage,
  RoleplayScenarioId,
  TeacherFeedback,
  VocabularyLesson,
  WritingDiffSegment,
  WritingErrorItem,
  WritingEvaluation,
  WritingLesson,
} from "@/types";

export const SURPRISE_TOPICS: string[] = [
  "Inteligencia Artificial",
  "Viaje a Tokio",
  "Fútbol internacional",
  "Entrevista Tech",
  "Cine y series",
  "Gastronomía callejera",
  "Startups e innovación",
  "Música y conciertos",
  "Vida sostenible",
  "Trabajo remoto",
];

export function pickSurpriseTopic(exclude?: string): string {
  const pool = SURPRISE_TOPICS.filter(
    (t) => t.toLowerCase() !== (exclude || "").trim().toLowerCase()
  );
  return pool[Math.floor(Math.random() * pool.length)] || SURPRISE_TOPICS[0];
}

export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  // ======================== A1 ========================
  {
    id: "a1-g1",
    level: "A1",
    skill: "grammar",
    prompt: "My sister ___ a doctor in a big hospital.",
    options: ["am", "is", "are", "be"],
    correctIndex: 1,
    explanation:
      "Con 'my sister' (tercera persona singular: she), el verbo 'to be' en presente es 'is'.",
  },
  {
    id: "a1-g2",
    level: "A1",
    skill: "grammar",
    prompt: "___ you like coffee in the morning?",
    options: ["Do", "Does", "Are", "Is"],
    correctIndex: 0,
    explanation:
      "Para hacer preguntas en Present Simple con 'you' y un verbo principal ('like'), usamos el auxiliar 'Do'.",
  },
  {
    id: "a1-v1",
    level: "A1",
    skill: "vocabulary",
    prompt: "I usually have ___ at 8:00 a.m. before going to work.",
    options: ["dinner", "breakfast", "night", "table"],
    correctIndex: 1,
    explanation:
      "'Breakfast' significa desayuno, la comida que se toma por la mañana.",
  },
  {
    id: "a1-v2",
    level: "A1",
    skill: "vocabulary",
    prompt: "Please open the ___. It is very hot in this room.",
    options: ["window", "shoe", "pencil", "bread"],
    correctIndex: 0,
    explanation:
      "'Window' significa ventana; abrir la ventana tiene sentido cuando hace calor.",
  },
  {
    id: "a1-c1",
    level: "A1",
    skill: "comprehension",
    context: "Sign at a café: 'Open Monday to Saturday from 8:00 AM to 6:00 PM. Closed on Sundays.'",
    prompt: "When can you buy a coffee at this café?",
    options: [
      "On Sunday at 10:00 AM",
      "On Wednesday at 2:00 PM",
      "On Friday at 8:00 PM",
      "Every day at 7:00 AM",
    ],
    correctIndex: 1,
    explanation:
      "El cartel indica que abre de lunes a sábado de 8:00 a 18:00, por lo que el miércoles a las 14:00 (2:00 PM) está abierto.",
  },
  {
    id: "a1-c2",
    level: "A1",
    skill: "comprehension",
    context: "Hi! I'm Lucas. I live in Madrid with my parents and my dog, Toby.",
    prompt: "Who does Lucas live with?",
    options: [
      "His brother and sister",
      "His friends from work",
      "His parents and his dog",
      "He lives alone",
    ],
    correctIndex: 2,
    explanation:
      "El texto dice claramente: 'I live in Madrid with my parents and my dog, Toby.'",
  },

  // ======================== A2 ========================
  {
    id: "a2-g1",
    level: "A2",
    skill: "grammar",
    prompt: "Yesterday we ___ to the museum and saw an amazing exhibition.",
    options: ["go", "went", "gone", "going"],
    correctIndex: 1,
    explanation:
      "Con 'yesterday' usamos el Past Simple. El pasado irregular de 'go' es 'went'.",
  },
  {
    id: "a2-g2",
    level: "A2",
    skill: "grammar",
    prompt: "This suitcase is much ___ than the blue one.",
    options: ["heavy", "more heavy", "heavier", "heaviest"],
    correctIndex: 2,
    explanation:
      "Los adjetivos cortos acabados en '-y' (heavy) forman el comparativo cambiando la 'y' por '-ier' ('heavier').",
  },
  {
    id: "a2-v1",
    level: "A2",
    skill: "vocabulary",
    prompt: "I need to ___ a train ticket to London for next Friday.",
    options: ["book", "cook", "borrow", "lend"],
    correctIndex: 0,
    explanation:
      "El verbo 'book' significa reservar (un billete, una mesa o un hotel).",
  },
  {
    id: "a2-v2",
    level: "A2",
    skill: "vocabulary",
    prompt: "Could you speak a bit slower? I can't ___ everything you say.",
    options: ["forget", "understand", "explain", "decide"],
    correctIndex: 1,
    explanation:
      "'Understand' significa entender o comprender.",
  },
  {
    id: "a2-c1",
    level: "A2",
    skill: "comprehension",
    context: "Message from Anna: 'Hey Tom, the 5:30 bus was cancelled, so I'm taking the train. I'll be at the restaurant around 6:15. Order a starter if you're hungry!'",
    prompt: "Why will Anna arrive at 6:15?",
    options: [
      "She missed her train",
      "She is not hungry",
      "Her bus was cancelled",
      "The restaurant opens at 6:15",
    ],
    correctIndex: 2,
    explanation:
      "Anna explica que el autobús de las 5:30 fue cancelado y por eso va en tren y llegará sobre las 6:15.",
  },
  {
    id: "a2-c2",
    level: "A2",
    skill: "comprehension",
    context: "Hotel notice: 'Breakfast is served in the garden room until 10:30. Please leave your room key at reception when checking out before noon.'",
    prompt: "What should guests do before 12:00 PM on their departure day?",
    options: [
      "Have breakfast in their room",
      "Return their key at reception",
      "Book the garden room",
      "Pay for extra coffee",
    ],
    correctIndex: 1,
    explanation:
      "'Before noon' significa antes de las 12 del mediodía, y 'leave your room key at reception' significa dejar la llave en recepción.",
  },

  // ======================== B1 ========================
  {
    id: "b1-g1",
    level: "B1",
    skill: "grammar",
    prompt: "She ___ in Dublin since 2021, so she knows the city very well.",
    options: ["lives", "has lived", "is living", "lived"],
    correctIndex: 1,
    explanation:
      "Con 'since' + un punto en el pasado (2021) para acciones que continúan en el presente usamos el Present Perfect ('has lived').",
  },
  {
    id: "b1-g2",
    level: "B1",
    skill: "grammar",
    prompt: "If I ___ more free time, I would learn to play the piano.",
    options: ["have", "had", "will have", "would have"],
    correctIndex: 1,
    explanation:
      "Es un Second Conditional (situación hipotética presente): 'If + Past Simple (had), ... would + infinitivo'.",
  },
  {
    id: "b1-v1",
    level: "B1",
    skill: "vocabulary",
    prompt: "We had to ___ the meeting until next Tuesday because the manager was ill.",
    options: ["put off", "put on", "take off", "give up"],
    correctIndex: 0,
    explanation:
      "El phrasal verb 'put off' significa posponer o aplazar algo.",
  },
  {
    id: "b1-v2",
    level: "B1",
    skill: "vocabulary",
    prompt: "Despite the heavy rain, the outdoor concert was a huge ___.",
    options: ["succeed", "success", "successful", "successfully"],
    correctIndex: 1,
    explanation:
      "Después de 'a huge' (artículo + adjetivo) necesitamos un sustantivo: 'success' (éxito).",
  },
  {
    id: "b1-c1",
    level: "B1",
    skill: "comprehension",
    context: "Many companies now allow employees to work remotely two days a week. While staff appreciate saving commuting time, some managers worry that spontaneous teamwork is harder over video calls.",
    prompt: "What concern do some managers have about remote work?",
    options: [
      "Employees spend too much time commuting",
      "Video calls are too expensive for the company",
      "Natural collaboration may be more difficult online",
      "Staff prefer working five days in the office",
    ],
    correctIndex: 2,
    explanation:
      "El texto menciona que 'some managers worry that spontaneous teamwork is harder over video calls' (la colaboración espontánea es más difícil por videollamada).",
  },
  {
    id: "b1-c2",
    level: "B1",
    skill: "comprehension",
    context: "Although Sara had prepared thoroughly for the presentation, the projector stopped working just as she started. Instead of panicking, she shared the slides via a quick link and kept everyone engaged.",
    prompt: "How did Sara handle the technical problem?",
    options: [
      "She cancelled the presentation immediately",
      "She stayed calm and found a practical alternative",
      "She asked someone else to present for her",
      "She continued without showing any slides",
    ],
    correctIndex: 1,
    explanation:
      "'Instead of panicking' indica que mantuvo la calma y compartió las diapositivas mediante un enlace rápido.",
  },

  // ======================== B2 ========================
  {
    id: "b2-g1",
    level: "B2",
    skill: "grammar",
    prompt: "By the time the rescue team arrived, the hikers ___ shelter in an old cabin.",
    options: ["have found", "had already found", "would find", "were finding"],
    correctIndex: 1,
    explanation:
      "Para una acción ocurrida antes de otro momento en el pasado ('By the time the rescue team arrived') usamos el Past Perfect ('had already found').",
  },
  {
    id: "b2-g2",
    level: "B2",
    skill: "grammar",
    prompt: "He insisted on ___ the report himself, even though it was late.",
    options: ["to finish", "finish", "finishing", "finished"],
    correctIndex: 2,
    explanation:
      "Después de una preposición ('insist on'), el verbo siempre va en gerundio ('-ing'): 'finishing'.",
  },
  {
    id: "b2-v1",
    level: "B2",
    skill: "vocabulary",
    prompt: "The new software update brought about a ___ improvement in battery life.",
    options: ["negligible", "substantial", "reluctant", "ambiguous"],
    correctIndex: 1,
    explanation:
      "'Substantial' significa considerable o significativo, lo cual encaja con una mejora notable.",
  },
  {
    id: "b2-v2",
    level: "B2",
    skill: "vocabulary",
    prompt: "She managed to ___ a brilliant solution during the brainstorming session.",
    options: ["come up with", "look down on", "get away with", "run out of"],
    correctIndex: 0,
    explanation:
      "'Come up with' significa idear o proponer (una idea, plan o solución).",
  },
  {
    id: "b2-c1",
    level: "B2",
    skill: "comprehension",
    context: "Urban vertical farms use up to 95% less water than traditional agriculture. However, their high electricity demand for LED lighting means they are only truly sustainable when powered by renewable energy.",
    prompt: "What is the main limitation of vertical farms mentioned in the excerpt?",
    options: [
      "They require more water than traditional farms",
      "They cannot grow crops without natural sunlight",
      "Their sustainability depends heavily on clean electricity sources",
      "They are too large to fit inside modern cities",
    ],
    correctIndex: 2,
    explanation:
      "El texto señala su alto consumo eléctrico para iluminación LED, por lo que solo son realmente sostenibles con energías renovables.",
  },
  {
    id: "b2-c2",
    level: "B2",
    skill: "comprehension",
    context: "Rather than banning smartphones in classrooms outright, several schools have opted to integrate short digital-literacy modules that teach students when to disconnect.",
    prompt: "What approach have these schools chosen?",
    options: [
      "Enforcing a strict total prohibition on phones",
      "Replacing all textbooks with smartphone apps",
      "Educating students on mindful technology habits",
      "Allowing unrestricted phone use during exams",
    ],
    correctIndex: 2,
    explanation:
      "'Rather than banning... outright' significa en lugar de prohibirlos por completo; han optado por enseñar alfabetización digital para saber cuándo desconectar.",
  },

  // ======================== C1 ========================
  {
    id: "c1-g1",
    level: "C1",
    skill: "grammar",
    prompt: "Not only ___ the deadline, but the team also exceeded every quality benchmark.",
    options: [
      "they met",
      "did they meet",
      "met they",
      "they had met",
    ],
    correctIndex: 1,
    explanation:
      "Cuando una oración empieza con una expresión negativa o restrictiva como 'Not only', se aplica inversión sujeto-auxiliar: 'Not only did they meet...'.",
  },
  {
    id: "c1-g2",
    level: "C1",
    skill: "grammar",
    prompt: "Had I known about the traffic disruption, I ___ an earlier train.",
    options: [
      "would take",
      "took",
      "would have taken",
      "will have taken",
    ],
    correctIndex: 2,
    explanation:
      "'Had I known...' es un Third Conditional invertido (sin 'if'), que requiere 'would have + participio' en la cláusula principal.",
  },
  {
    id: "c1-v1",
    level: "C1",
    skill: "vocabulary",
    prompt: "The committee's findings were largely ___, leaving researchers divided on the next step.",
    options: ["inconclusive", "unanimous", "indispensable", "seamless"],
    correctIndex: 0,
    explanation:
      "'Inconclusive' significa no concluyente, lo cual explica por qué los investigadores quedaron divididos.",
  },
  {
    id: "c1-v2",
    level: "C1",
    skill: "vocabulary",
    prompt: "While his tone sounded diplomatic, his remarks were a subtle ___ at the board's delay.",
    options: ["endorsement", "jibe", "consensus", "remedy"],
    correctIndex: 1,
    explanation:
      "'Jibe' es una pulla o crítica sutil/irónica, que contrasta con el tono diplomático ('While...').",
  },
  {
    id: "c1-c1",
    level: "C1",
    skill: "comprehension",
    context: "Economic indicators often lag behind lived reality: a headline showing low unemployment rarely captures the precarity of workers juggling multiple part-time contracts.",
    prompt: "What point is the author making about headline economic metrics?",
    options: [
      "They deliberately falsify employment statistics",
      "They can overlook qualitative nuances in workers' actual conditions",
      "Part-time workers are always excluded from labor surveys",
      "Unemployment rates rise faster than inflation",
    ],
    correctIndex: 1,
    explanation:
      "El autor argumenta que las cifras generales pueden pasar por alto matices cualitativos como la precariedad de quienes combinan varios contratos parciales.",
  },
  {
    id: "c1-c2",
    level: "C1",
    skill: "comprehension",
    context: "Far from rendering human translators obsolete, neural machine translation has shifted their role toward nuanced cultural adaptation and high-stakes editorial oversight.",
    prompt: "According to the passage, how has neural translation affected human translators?",
    options: [
      "It has eliminated the need for cultural context",
      "It has redefined their value around judgment and cultural nuance",
      "It has made human oversight redundant in critical texts",
      "It has forced translators to stop using digital tools",
    ],
    correctIndex: 1,
    explanation:
      "'Far from rendering... obsolete' niega que los haya vuelto obsoletos y destaca que su rol ha evolucionado hacia la adaptación cultural y supervisión editorial.",
  },
];

const LEVEL_WEIGHT: Record<CEFRLevel, number> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
};

export function computeDeterministicPlacement(
  answers: PlacementAnswerRecord[]
): PlacementResult {
  if (!answers.length) {
    return {
      level: "A1",
      overallScore: 0,
      skillScores: { grammar: 0, vocabulary: 0, comprehension: 0 },
      strengths: ["Motivación para comenzar tu camino en inglés"],
      weaknesses: ["Necesitas consolidar vocabulario y estructuras base"],
      summary:
        "Empiezas en el nivel A1. Construiremos una base sólida paso a paso con ejemplos claros y práctica diaria.",
      recommendedFocus: "Comienza con vocabulario cotidiano y presente simple.",
      completedAt: new Date().toISOString(),
    };
  }

  let totalWeight = 0;
  let earnedWeight = 0;

  const skillBuckets: Record<
    "grammar" | "vocabulary" | "comprehension",
    { earned: number; total: number }
  > = {
    grammar: { earned: 0, total: 0 },
    vocabulary: { earned: 0, total: 0 },
    comprehension: { earned: 0, total: 0 },
  };

  for (const ans of answers) {
    const w = LEVEL_WEIGHT[ans.level] || 1;
    totalWeight += w;
    skillBuckets[ans.skill].total += w;
    if (ans.isCorrect) {
      earnedWeight += w;
      skillBuckets[ans.skill].earned += w;
    }
  }

  const rawCorrect = answers.filter((a) => a.isCorrect).length;
  const overallScore = Math.round((rawCorrect / answers.length) * 100);
  const weightedRatio = totalWeight > 0 ? earnedWeight / totalWeight : 0;

  // Determine CEFR level from highest sustained level + weighted performance
  const highCorrectLevels = answers
    .filter((a) => a.isCorrect)
    .map((a) => LEVEL_WEIGHT[a.level]);
  const avgCorrectLevel =
    highCorrectLevels.length > 0
      ? highCorrectLevels.reduce((s, v) => s + v, 0) / highCorrectLevels.length
      : 1;

  const composite = weightedRatio * 3.4 + (avgCorrectLevel / 5) * 1.6;

  let level: CEFRLevel = "A1";
  if (rawCorrect <= 2 || composite < 1.35) {
    level = "A1";
  } else if (composite < 2.25) {
    level = "A2";
  } else if (composite < 3.15) {
    level = "B1";
  } else if (composite < 4.05) {
    level = "B2";
  } else {
    level = "C1";
  }

  const calcSkill = (k: "grammar" | "vocabulary" | "comprehension") => {
    const b = skillBuckets[k];
    if (b.total === 0) return overallScore;
    return Math.round((b.earned / b.total) * 100);
  };

  const skillScores = {
    grammar: calcSkill("grammar"),
    vocabulary: calcSkill("vocabulary"),
    comprehension: calcSkill("comprehension"),
  };

  const skillNamesEs = {
    grammar: "Gramática y estructuras verbales",
    vocabulary: "Vocabulario y expresiones en contexto",
    comprehension: "Comprensión lectora",
  };

  const sortedSkills = (
    Object.entries(skillScores) as [
      "grammar" | "vocabulary" | "comprehension",
      number
    ][]
  ).sort((a, b) => b[1] - a[1]);

  const strengths: string[] = [];
  const weaknesses: string[] = [];

  if (sortedSkills[0][1] >= 55) {
    strengths.push(`Buen desempeño en ${skillNamesEs[sortedSkills[0][0]]} (${sortedSkills[0][1]}%)`);
  }
  if (sortedSkills[1][1] >= 65) {
    strengths.push(`Base sólida en ${skillNamesEs[sortedSkills[1][0]]} (${sortedSkills[1][1]}%)`);
  }
  if (strengths.length === 0) {
    strengths.push("Buena intuición inicial para identificar palabras clave");
    strengths.push("Excelente punto de partida para progresar rápido con práctica guiada");
  }

  const lowest = sortedSkills[sortedSkills.length - 1];
  weaknesses.push(
    `Reforzar ${skillNamesEs[lowest[0]].toLowerCase()} (${lowest[1]}%) con ejercicios guiados`
  );
  if (level === "A1" || level === "A2") {
    weaknesses.push("Ganar soltura con tiempos verbales cotidianos y vocabulario práctico");
  } else if (level === "B1") {
    weaknesses.push("Consolidar phrasal verbs, condicionales y conectores naturales");
  } else {
    weaknesses.push("Pulir matices idiomáticos, registro formal y estructuras complejas");
  }

  const summaries: Record<CEFRLevel, string> = {
    A1: "Estás en el nivel A1 (Principiante). Ya reconoces estructuras básicas y podrás construir fluidez rápidamente practicando frases cotidianas y audio lento.",
    A2: "Has alcanzado el nivel A2 (Elemental). Manejas situaciones diarias con claridad y ahora es el momento ideal para dominar el pasado y ampliar tu vocabulario.",
    B1: "Tu nivel es B1 (Intermedio). Comprendes ideas principales y puedes expresarte sobre experiencias y planes; enfocaremos tu práctica en mayor naturalidad.",
    B2: "Excelente resultado: nivel B2 (Intermedio Alto). Tienes buena precisión gramatical y comprensión crítica; trabajaremos fluidez avanzada y expresiones idiomáticas.",
    C1: "Sobresaliente: nivel C1 (Avanzado). Demuestras dominio de estructuras complejas y matices del idioma. Practicaremos conversaciones profesionales y vocabulario sofisticado.",
  };

  const focuses: Record<CEFRLevel, string> = {
    A1: "Combina flashcards diarias con Roleplay guiado usando frases cortas.",
    A2: "Practica Listening a velocidad 0.8x y ejercicios de pasado simple.",
    B1: "Alterna Reading de temas actuales con Roleplay para ganar fluidez espontánea.",
    B2: "Desafíate con Roleplay de reuniones y entrevistas para pulir tu naturalidad.",
    C1: "Explora lecturas avanzadas y debate matices complejos en el chat con tu Profe.",
  };

  return {
    level,
    overallScore,
    skillScores,
    strengths,
    weaknesses,
    summary: summaries[level],
    recommendedFocus: focuses[level],
    completedAt: new Date().toISOString(),
  };
}

function getLevelTier(level: CEFRLevel): "basic" | "intermediate" | "advanced" {
  if (level === "A1" || level === "A2") return "basic";
  if (level === "B1") return "intermediate";
  return "advanced";
}

export function getFallbackReading(
  level: CEFRLevel,
  topic: string
): ReadingLesson {
  const tier = getLevelTier(level);
  const cleanTopic = topic === "Aleatorio" ? "Tecnología" : topic;

  if (tier === "basic") {
    return {
      title:
        cleanTopic === "Viajes"
          ? "A Weekend Trip to Lisbon"
          : "Smart Homes Make Daily Life Easier",
      topic: cleanTopic,
      level,
      estimatedMinutes: 3,
      openQuestions: [],
      paragraphs:
        cleanTopic === "Viajes"
          ? [
              "Last weekend, Clara and her brother Mateo visited Lisbon for two days. They took an early morning train and arrived at ten o'clock. The weather was sunny and warm, so they walked through the old streets near the river.",
              "At lunchtime, they found a small café with blue tiles on the wall. Mateo ordered grilled fish with potatoes, and Clara tried a traditional custard tart called pastel de nata. Everything was fresh and delicious.",
              "In the afternoon, they rode a famous yellow tram up a steep hill to see the city from above. Before going back home on Sunday evening, they bought postcards for their grandparents and promised to return next spring.",
            ]
          : [
              "Today, many families use smart technology in their homes. A smart speaker can play music, set an alarm, or tell you the weather while you prepare breakfast in the kitchen.",
              "Smart lights are also very popular because you can turn them on or off with your phone. When you leave the house and forget a light in your bedroom, you do not need to go back. You just tap a button on an app.",
              "These tools save time and energy every day. Even people who do not know much about computers find them easy to use because you can speak to them in a normal voice.",
            ],
      keyVocabulary:
        cleanTopic === "Viajes"
          ? [
              {
                word: "steep hill",
                meaningEs: "colina empinada",
                phonetic: "/stiːp hɪl/",
                example: "The yellow tram goes up a steep hill.",
              },
              {
                word: "fresh",
                meaningEs: "fresco / recién hecho",
                phonetic: "/freʃ/",
                example: "The bread at this bakery is always fresh.",
              },
              {
                word: "return",
                meaningEs: "regresar / volver",
                phonetic: "/rɪˈtɜːrn/",
                example: "We plan to return next spring.",
              },
              {
                word: "traditional",
                meaningEs: "tradicional",
                phonetic: "/trəˈdɪʃənəl/",
                example: "She tried a traditional local dessert.",
              },
            ]
          : [
              {
                word: "alarm",
                meaningEs: "alarma / despertador",
                phonetic: "/əˈlɑːrm/",
                example: "I set my alarm for seven o'clock.",
              },
              {
                word: "save energy",
                meaningEs: "ahorrar energía",
                phonetic: "/seɪv ˈenərdʒi/",
                example: "Turning off lights helps save energy.",
              },
              {
                word: "turn off",
                meaningEs: "apagar",
                phonetic: "/tɜːrn ɒf/",
                example: "Please turn off the TV before sleeping.",
              },
              {
                word: "popular",
                meaningEs: "popular / común",
                phonetic: "/ˈpɒpjələr/",
                example: "Smart watches are very popular now.",
              },
            ],
      questions:
        cleanTopic === "Viajes"
          ? [
              {
                id: "rq1",
                question: "How did Clara and Mateo travel to Lisbon?",
                options: ["By train", "By plane", "By car", "By bus"],
                correctIndex: 0,
                explanation:
                  "Correcto: 'They took an early morning train'. Las demás opciones no aparecen en el texto.",
                optionExplanations: [
                  "Correcto: El primer párrafo dice que tomaron un tren temprano.",
                  "Incorrecto: No viajaron en avión.",
                  "Incorrecto: No usaron coche.",
                  "Incorrecto: Tomaron un tranvía en la ciudad, no un autobús para llegar.",
                ],
              },
              {
                id: "rq2",
                question: "What was the weather like during their trip?",
                options: [
                  "Cold and rainy",
                  "Windy and cloudy",
                  "Sunny and warm",
                  "Snowy",
                ],
                correctIndex: 2,
                explanation:
                  "El texto indica literalmente: 'The weather was sunny and warm'.",
              },
              {
                id: "rq3",
                question: "Why did they ride the yellow tram?",
                options: [
                  "To go to the airport",
                  "To see the city from a high hill",
                  "To buy fish for dinner",
                  "To visit their grandparents",
                ],
                correctIndex: 1,
                explanation:
                  "Subieron en el tranvía amarillo por una colina para ver la ciudad desde arriba ('see the city from above').",
              },
              {
                id: "rq4",
                question: "What did they buy before returning home?",
                options: [
                  "Blue tiles",
                  "Coffee cups",
                  "Postcards",
                  "Train tickets",
                ],
                correctIndex: 2,
                explanation:
                  "En el último párrafo dice: 'they bought postcards for their grandparents'.",
              },
            ]
          : [
              {
                id: "rq1",
                question: "What can a smart speaker do while you make breakfast?",
                options: [
                  "Cook your food",
                  "Tell you the weather",
                  "Clean the kitchen",
                  "Drive you to work",
                ],
                correctIndex: 1,
                explanation:
                  "El primer párrafo menciona que puede poner música, fijar una alarma o decirte el tiempo ('tell you the weather').",
              },
              {
                id: "rq2",
                question: "How can you control smart lights when you are outside?",
                options: [
                  "By calling a friend",
                  "By going back home",
                  "By tapping a button on a phone app",
                  "By writing an email",
                ],
                correctIndex: 2,
                explanation:
                  "El segundo párrafo explica que solo tienes que pulsar un botón en una app del teléfono.",
              },
              {
                id: "rq3",
                question: "What do smart home tools help families save?",
                options: [
                  "Time and energy",
                  "Water and food",
                  "Paper and pens",
                  "Shoes and clothes",
                ],
                correctIndex: 0,
                explanation:
                  "El tercer párrafo dice: 'These tools save time and energy every day.'",
              },
              {
                id: "rq4",
                question: "Why are these devices easy for beginners?",
                options: [
                  "They have no buttons at all",
                  "They only work in kitchens",
                  "You can talk to them naturally",
                  "They do not need electricity",
                ],
                correctIndex: 2,
                explanation:
                  "Son fáciles de usar porque puedes hablarles con una voz normal ('speak to them in a normal voice').",
              },
            ],
    };
  }

  if (tier === "intermediate") {
    return {
      title: `How ${cleanTopic} Is Changing Everyday Habits`,
      topic: cleanTopic,
      level,
      estimatedMinutes: 4,
      openQuestions: [],
      paragraphs: [
        "Over the past decade, digital tools have quietly reshaped the way we organize both our work and leisure time. Tasks that once required phone calls, printed forms, or long queues can now be completed in a few minutes from a smartphone.",
        "Yet convenience often comes with an unexpected trade-off. Because notifications arrive constantly, many people feel pressure to stay reachable even during weekends or holidays. As a result, setting healthy boundaries around screen time has become just as important as learning new technical skills.",
        "Interestingly, experts suggest that small adjustments make the biggest difference. Turning off non-essential alerts, keeping phones out of the bedroom, and scheduling focused blocks of offline time help people enjoy the benefits of modern innovation without feeling overwhelmed.",
      ],
      keyVocabulary: [
        {
          word: "reshape",
          meaningEs: "transformar / redefinir",
          phonetic: "/ˌriːˈʃeɪp/",
          example: "Remote work has reshaped modern office culture.",
        },
        {
          word: "trade-off",
          meaningEs: "contrapartida / compensación",
          phonetic: "/ˈtreɪd ɒf/",
          example: "Working faster sometimes involves a trade-off in quality.",
        },
        {
          word: "reachable",
          meaningEs: "localizable / disponible",
          phonetic: "/ˈriːtʃəbl/",
          example: "My manager is always reachable by email.",
        },
        {
          word: "overwhelmed",
          meaningEs: "abrumado / saturado",
          phonetic: "/ˌoʊvərˈwelmd/",
          example: "She felt overwhelmed by too many messages.",
        },
      ],
      questions: [
        {
          id: "rq1",
          question: "According to the first paragraph, how have digital tools changed daily tasks?",
          options: [
            "They made queues longer than before",
            "They replaced smartphones with printed forms",
            "They allow quick completion of once slow tasks",
            "They eliminated all leisure activities",
          ],
          correctIndex: 2,
          explanation:
            "Correcto: el texto explica que tareas que antes requerían llamadas o colas largas ahora se hacen en pocos minutos desde el móvil.",
        },
        {
          id: "rq2",
          question: "What 'trade-off' is described in the second paragraph?",
          options: [
            "Apps are becoming too expensive",
            "Constant notifications create pressure to stay always available",
            "People forget how to make phone calls",
            "Smartphones run out of battery too quickly",
          ],
          correctIndex: 1,
          explanation:
            "La contrapartida es la presión de estar siempre localizable debido a las notificaciones constantes.",
        },
        {
          id: "rq3",
          question: "What does the word 'boundaries' mean in this context?",
          options: [
            "Country borders",
            "Technical software updates",
            "Clear personal limits",
            "Public Wi-Fi networks",
          ],
          correctIndex: 2,
          explanation:
            "'Setting healthy boundaries' se refiere a establecer límites personales saludables frente a las pantallas.",
        },
        {
          id: "rq4",
          question: "Which recommendation do experts give in the final paragraph?",
          options: [
            "Stop using smartphones completely",
            "Check messages every hour on weekends",
            "Make small habits like disabling unnecessary alerts",
            "Install more productivity apps",
          ],
          correctIndex: 2,
          explanation:
            "Los expertos recomiendan pequeños ajustes como desactivar alertas no esenciales y reservar bloques de tiempo sin conexión.",
        },
      ],
    };
  }

  // Advanced (B2 / C1)
  return {
    title: `Navigating the Paradox of Choice in ${cleanTopic}`,
    topic: cleanTopic,
    level,
    estimatedMinutes: 5,
    openQuestions: [],
    paragraphs: [
      "Conventional wisdom holds that expanding options inevitably empowers consumers and professionals alike. Whether selecting a career path, a software ecosystem, or a travel itinerary, abundance is routinely equated with freedom. Yet behavioral psychologists have long observed a subtler phenomenon: beyond a certain threshold, excessive choice can induce decision fatigue rather than satisfaction.",
      "When individuals confront dozens of nearly indistinguishable alternatives, the cognitive cost of comparison rises sharply. Even after committing to a decision, people frequently experience lingering doubt—wondering whether an overlooked option might have yielded a superior outcome. In fast-paced industries, this hesitation often delays execution far more than a genuine lack of resources.",
      "High-performing teams counter this paralysis by establishing clear decision criteria before evaluating possibilities. By intentionally narrowing the field to three or four viable contenders and embracing 'good enough' thresholds for reversible choices, organizations preserve mental bandwidth for the strategic judgment calls that genuinely warrant deep scrutiny.",
    ],
    keyVocabulary: [
      {
        word: "threshold",
        meaningEs: "umbral / límite",
        phonetic: "/ˈθreʃhoʊld/",
        example: "Beyond a certain threshold, extra data adds noise.",
      },
      {
        word: "lingering doubt",
        meaningEs: "duda persistente",
        phonetic: "/ˈlɪŋɡərɪŋ daʊt/",
        example: "A clear explanation removed any lingering doubt.",
      },
      {
        word: "viable contenders",
        meaningEs: "candidatos o alternativas viables",
        phonetic: "/ˈvaɪəbl kənˈtendərz/",
        example: "We shortlisted three viable contenders for the role.",
      },
      {
        word: "warrant",
        meaningEs: "justificar / ameritar",
        phonetic: "/ˈwɒrənt/",
        example: "This issue does not warrant an emergency meeting.",
      },
    ],
    questions: [
      {
        id: "rq1",
        question: "What challenge does 'excessive choice' create according to the passage?",
        options: [
          "It guarantees higher customer loyalty",
          "It leads to mental exhaustion and hesitation",
          "It eliminates the need for comparison",
          "It lowers the quality of every product",
        ],
        correctIndex: 1,
        explanation:
          "El texto describe la 'decision fatigue' (fatiga de decisión) y la duda persistente al comparar demasiadas opciones similares.",
      },
      {
        id: "rq2",
        question: "Why do people feel doubt even after choosing an option?",
        options: [
          "They worry a skipped option could have been better",
          "They never had enough alternatives",
          "They dislike reversible decisions",
          "They refuse to consult their teams",
        ],
        correctIndex: 0,
        explanation:
          "En el segundo párrafo se indica que se preguntan si una alternativa descartada habría dado un resultado superior.",
      },
      {
        id: "rq3",
        question: "What does 'preserve mental bandwidth' mean in the final paragraph?",
        options: [
          "Upgrade internet connection speed",
          "Save cognitive energy for truly important decisions",
          "Avoid making any strategic decisions",
          "Outsource comparisons to competitors",
        ],
        correctIndex: 1,
        explanation:
          "Metafóricamente significa conservar la capacidad de concentración y energía mental para las decisiones estratégicas clave.",
      },
      {
        id: "rq4",
        question: "How do effective teams avoid decision paralysis?",
        options: [
          "By evaluating every possible option indefinitely",
          "By defining selection criteria upfront and limiting finalists",
          "By letting only one person make all reversible choices",
          "By ignoring reversible choices altogether",
        ],
        correctIndex: 1,
        explanation:
          "Fijan criterios claros antes de evaluar y reducen la lista a tres o cuatro opciones viables.",
      },
    ],
  };
}

export function getFallbackListening(
  level: CEFRLevel,
  topic: string,
  format: "dialogue" | "monologue"
): ListeningLesson {
  const tier = getLevelTier(level);
  const cleanTopic = topic === "Aleatorio" ? "Viajes" : topic;

  if (format === "monologue") {
    return {
      title:
        tier === "basic"
          ? "Morning Routine Voice Note"
          : "Weekly Productivity Podcast Clip",
      topic: cleanTopic,
      format: "monologue",
      level,
      openQuestions: [],
      contextEs:
        tier === "basic"
          ? "Escucharás una nota de voz de Sam explicando su rutina de los sábados."
          : "Escucharás un breve fragmento de podcast sobre cómo organizar una semana ocupada.",
      lines:
        tier === "basic"
          ? [
              { speaker: "Sam", text: "Hi everyone! On Saturdays, I never set an alarm." },
              { speaker: "Sam", text: "I usually wake up around nine o'clock and make fresh coffee." },
              { speaker: "Sam", text: "Then I walk to the local market to buy fruit and vegetables." },
              { speaker: "Sam", text: "In the afternoon, I meet my friend Leo at the park to play tennis." },
              { speaker: "Sam", text: "In the evening, I cook pasta and watch a movie at home." },
            ]
          : [
              { speaker: "Host", text: "Welcome back to Five-Minute Focus. Today we are talking about Monday mornings." },
              { speaker: "Host", text: "Instead of opening your inbox first thing, try spending fifteen minutes reviewing your top three priorities." },
              { speaker: "Host", text: "When you react to emails immediately, someone else's urgency quietly takes over your schedule." },
              { speaker: "Host", text: "Protect your first hour for deep work, and check messages in planned batches later on." },
              { speaker: "Host", text: "Give it a try tomorrow and notice how much calmer your afternoon feels." },
            ],
      questions:
        tier === "basic"
          ? [
              {
                id: "lq1",
                question: "When does Sam usually wake up on Saturdays?",
                options: ["At seven", "Around nine", "At noon", "At six"],
                correctIndex: 1,
                explanation: "Sam dice: 'I usually wake up around nine o'clock'.",
              },
              {
                id: "lq2",
                question: "Where does Sam buy fruit and vegetables?",
                options: ["At a supermarket", "Online", "At the local market", "At the park"],
                correctIndex: 2,
                explanation: "Camina al mercado local ('walk to the local market').",
              },
              {
                id: "lq3",
                question: "What sport does Sam play with Leo?",
                options: ["Football", "Basketball", "Tennis", "Swimming"],
                correctIndex: 2,
                explanation: "Se reúne con Leo en el parque para jugar al tenis.",
              },
              {
                id: "lq4",
                question: "What does Sam do on Saturday evening?",
                options: [
                  "Goes to a restaurant",
                  "Cooks pasta and watches a movie",
                  "Studies English at a café",
                  "Visits the market again",
                ],
                correctIndex: 1,
                explanation: "Cocina pasta y ve una película en casa.",
              },
            ]
          : [
              {
                id: "lq1",
                question: "What does the host suggest doing before opening your inbox?",
                options: [
                  "Answering urgent messages",
                  "Reviewing your top three priorities",
                  "Attending a team meeting",
                  "Taking a fifteen-minute walk",
                ],
                correctIndex: 1,
                explanation: "Recomienda dedicar 15 minutos a revisar tus tres prioridades principales.",
              },
              {
                id: "lq2",
                question: "What happens if you check emails immediately?",
                options: [
                  "Your computer runs slower",
                  "Other people's urgency controls your schedule",
                  "You finish deep work faster",
                  "You receive fewer messages",
                ],
                correctIndex: 1,
                explanation: "Advierte que la urgencia de otros acaba dominando tu agenda.",
              },
              {
                id: "lq3",
                question: "How should you use your first hour of the day?",
                options: [
                  "For deep work",
                  "For replying to newsletters",
                  "For organizing folders",
                  "For scheduling lunch",
                ],
                correctIndex: 0,
                explanation: "Dice: 'Protect your first hour for deep work'.",
              },
              {
                id: "lq4",
                question: "How does the host recommend handling messages later?",
                options: [
                  "Ignore them all week",
                  "Check them in planned batches",
                  "Reply only by phone",
                  "Delete old threads",
                ],
                correctIndex: 1,
                explanation: "Sugiere revisar los mensajes en bloques planificados ('planned batches').",
              },
            ],
    };
  }

  // Dialogue format
  if (tier === "basic") {
    return {
      title: "Checking In at the Hotel",
      topic: cleanTopic,
      format: "dialogue",
      level,
      openQuestions: [],
      contextEs:
        "Escucharás un diálogo entre una recepcionista de hotel y un huésped que acaba de llegar.",
      lines: [
        { speaker: "Receptionist", text: "Good afternoon! Welcome to the Harbor Hotel. How can I help you?" },
        { speaker: "Carlos", text: "Hi! I have a reservation for three nights under Carlos Ruiz." },
        { speaker: "Receptionist", text: "Let me check... Yes, a single room with a city view. May I see your passport, please?" },
        { speaker: "Carlos", text: "Of course, here it is. By the way, is breakfast included?" },
        { speaker: "Receptionist", text: "Yes, breakfast is served from seven to ten on the second floor." },
        { speaker: "Carlos", text: "Great! And what is the Wi-Fi password?" },
        { speaker: "Receptionist", text: "It is written on your key card folder. Your room is 408 on the fourth floor." },
      ],
      questions: [
        {
          id: "lq1",
          question: "How many nights is Carlos staying at the hotel?",
          options: ["Two nights", "Three nights", "Four nights", "One week"],
          correctIndex: 1,
          explanation: "Carlos dice: 'I have a reservation for three nights'.",
        },
        {
          id: "lq2",
          question: "What kind of room did Carlos book?",
          options: [
            "A double room with sea view",
            "A single room with a city view",
            "A suite on the second floor",
            "A family room",
          ],
          correctIndex: 1,
          explanation: "La recepcionista confirma: 'a single room with a city view'.",
        },
        {
          id: "lq3",
          question: "Where is breakfast served?",
          options: [
            "In room 408",
            "On the first floor",
            "On the second floor",
            "In the garden",
          ],
          correctIndex: 2,
          explanation: "Indica que el desayuno se sirve de 7 a 10 en la segunda planta ('second floor').",
        },
        {
          id: "lq4",
          question: "Where can Carlos find the Wi-Fi password?",
          options: [
            "On the lobby wall",
            "In an email",
            "On his key card folder",
            "At the restaurant",
          ],
          correctIndex: 2,
          explanation: "Está escrita en la funda de su tarjeta llave ('key card folder').",
        },
      ],
    };
  }

  return {
    title: "Planning a Hybrid Team Offsite",
    topic: cleanTopic,
    format: "dialogue",
    level,
    openQuestions: [],
    contextEs:
      "Escucharás a dos compañeros, Elena y Jordan, organizando un evento anual para su equipo.",
    lines: [
      { speaker: "Elena", text: "Hey Jordan, have you had a chance to look at the venues for our October team offsite?" },
      { speaker: "Jordan", text: "I did! There's a lakeside retreat two hours outside the city, and a boutique conference hotel downtown." },
      { speaker: "Elena", text: "The lakeside place sounds peaceful, though I'm slightly worried about travel logistics for people flying in." },
      { speaker: "Jordan", text: "Good point. If we pick the downtown hotel, everyone can take the express train straight from the airport in twenty minutes." },
      { speaker: "Elena", text: "True, and we could still book a boat tour on Friday afternoon so the team gets outdoors." },
      { speaker: "Jordan", text: "That gives us the best of both worlds. I'll request a formal quote from the downtown hotel this afternoon." },
    ],
    questions: [
      {
        id: "lq1",
        question: "When is the team offsite scheduled to take place?",
        options: ["In August", "In October", "Next week", "In December"],
        correctIndex: 1,
        explanation: "Elena menciona 'our October team offsite'.",
      },
      {
        id: "lq2",
        question: "Why is Elena hesitant about the lakeside retreat?",
        options: [
          "It is too expensive",
          "It has no meeting rooms",
          "Travel could be inconvenient for colleagues flying in",
          "The food received poor reviews",
        ],
        correctIndex: 2,
        explanation: "Le preocupa la logística de desplazamiento para quienes llegan en avión.",
      },
      {
        id: "lq3",
        question: "How long does the express train from the airport to downtown take?",
        options: ["Two hours", "Ten minutes", "Twenty minutes", "Forty-five minutes"],
        correctIndex: 2,
        explanation: "Jordan señala que el tren expreso tarda veinte minutos.",
      },
      {
        id: "lq4",
        question: "What compromise does Elena suggest for Friday afternoon?",
        options: [
          "Finishing work early",
          "Booking an outdoor boat tour",
          "Moving to the lakeside hotel",
          "Holding a virtual workshop",
        ],
        correctIndex: 1,
        explanation: "Propone reservar un paseo en barco el viernes por la tarde para disfrutar al aire libre.",
      },
    ],
  };
}

export function getFallbackVocabulary(
  level: CEFRLevel,
  topic: string
): VocabularyLesson {
  const tier = getLevelTier(level);
  const cleanTopic = topic === "Aleatorio" ? "Trabajo y Vida Diaria" : topic;

  if (tier === "basic") {
    return {
      topic: cleanTopic,
      level,
      grammarFocus: "Present Simple, Past Simple y preposiciones básicas",
      sentencePrompts: [],
      flashcards: [
        {
          id: "fc1",
          word: "schedule",
          phonetic: "/ˈskedʒuːl/",
          partOfSpeech: "noun",
          definitionEn: "A plan of activities or times for things to happen.",
          definitionEs: "Horario / agenda",
          example: "I have a busy schedule on Mondays.",
          grammarNoteEs: "Se usa mucho con 'on my schedule' o 'busy schedule'.",
        },
        {
          id: "fc2",
          word: "arrive",
          phonetic: "/əˈraɪv/",
          partOfSpeech: "verb",
          definitionEn: "To reach a place at the end of a journey.",
          definitionEs: "Llegar",
          example: "The train will arrive at six o'clock.",
          grammarNoteEs: "Usa 'arrive at' para lugares concretos y 'arrive in' para ciudades/países.",
        },
        {
          id: "fc3",
          word: "borrow",
          phonetic: "/ˈbɒroʊ/",
          partOfSpeech: "verb",
          definitionEn: "To take and use something that belongs to someone else for a short time.",
          definitionEs: "Pedir prestado",
          example: "Can I borrow your pen for a second?",
          grammarNoteEs: "No confundir con 'lend' (prestar a alguien).",
        },
        {
          id: "fc4",
          word: "luggage",
          phonetic: "/ˈlʌɡɪdʒ/",
          partOfSpeech: "noun",
          definitionEn: "Bags and suitcases that you carry when traveling.",
          definitionEs: "Equipaje",
          example: "Please keep your luggage next to your seat.",
          grammarNoteEs: "Es incontable en inglés: nunca lleva '-s' ('luggages' es incorrecto).",
        },
        {
          id: "fc5",
          word: "neighborhood",
          phonetic: "/ˈneɪbərhʊd/",
          partOfSpeech: "noun",
          definitionEn: "A particular area of a town or city where people live.",
          definitionEs: "Barrio / vecindario",
          example: "Our neighborhood has two parks and a bakery.",
        },
        {
          id: "fc6",
          word: "helpful",
          phonetic: "/ˈhelpfəl/",
          partOfSpeech: "adjective",
          definitionEn: "Willing to help, or useful in a situation.",
          definitionEs: "Servicial / útil",
          example: "The hotel staff was very helpful.",
        },
      ],
      fillBlanks: [
        {
          id: "fb1",
          sentence: "The flight will ___ in Madrid at 9:30 a.m.",
          answer: "arrive",
          options: ["arrive", "arrived", "arriving", "arrives"],
          hintEs: "Después de 'will' va el verbo en infinitivo sin 'to'.",
          explanationEs: "Usamos 'arrive' porque el auxiliar modal 'will' siempre va seguido de la forma base del verbo.",
        },
        {
          id: "fb2",
          sentence: "Yesterday, we ___ a great Italian restaurant near the station.",
          answer: "found",
          options: ["find", "found", "finding", "finds"],
          hintEs: "La palabra 'Yesterday' indica pasado simple.",
          explanationEs: "El pasado simple del verbo irregular 'find' es 'found'.",
        },
        {
          id: "fb3",
          sentence: "Could I ___ your umbrella? It is starting to rain.",
          answer: "borrow",
          options: ["borrow", "lend", "stay", "spend"],
          hintEs: "Significa pedir prestado algo para ti.",
          explanationEs: "'Borrow' significa recibir algo prestado temporalmente; 'lend' es darlo prestado.",
        },
        {
          id: "fb4",
          sentence: "The meeting starts ___ Monday morning at ten.",
          answer: "on",
          options: ["in", "on", "at", "to"],
          hintEs: "Preposición para días de la semana.",
          explanationEs: "Siempre usamos 'on' con días específicos ('on Monday', 'on Monday morning').",
        },
        {
          id: "fb5",
          sentence: "She doesn't have much ___ because it is only a weekend trip.",
          answer: "luggage",
          options: ["luggage", "luggages", "suitcase", "bags"],
          hintEs: "Sustantivo incontable que acompaña a 'much'.",
          explanationEs: "'Much' se usa con sustantivos incontables como 'luggage' (equipaje).",
        },
      ],
    };
  }

  if (tier === "intermediate") {
    return {
      topic: cleanTopic,
      level,
      grammarFocus: "Phrasal Verbs, Present Perfect y Condicionales",
      sentencePrompts: [],
      flashcards: [
        {
          id: "fc1",
          word: "figure out",
          phonetic: "/ˈfɪɡjər aʊt/",
          partOfSpeech: "phrasal verb",
          definitionEn: "To understand or solve something after thinking carefully.",
          definitionEs: "Descifrar / resolver / entender",
          example: "It took me an hour to figure out the spreadsheet formula.",
          grammarNoteEs: "Es separable: 'figure it out' o 'figure out the problem'.",
        },
        {
          id: "fc2",
          word: "reliable",
          phonetic: "/rɪˈlaɪəbl/",
          partOfSpeech: "adjective",
          definitionEn: "Able to be trusted to work well or behave as promised.",
          definitionEs: "Confiable / fiable",
          example: "Public transport here is clean and reliable.",
        },
        {
          id: "fc3",
          word: "deadline",
          phonetic: "/ˈdedlaɪn/",
          partOfSpeech: "noun",
          definitionEn: "The latest time or date by which something must be completed.",
          definitionEs: "Fecha límite / plazo",
          example: "We managed to meet the deadline despite the delay.",
          grammarNoteEs: "Verbos frecuentes: 'meet a deadline' (cumplir) y 'miss a deadline' (incumplir).",
        },
        {
          id: "fc4",
          word: "approach",
          phonetic: "/əˈproʊtʃ/",
          partOfSpeech: "noun / verb",
          definitionEn: "A particular way of dealing with a problem or task.",
          definitionEs: "Enfoque / acercarse a",
          example: "Let's try a more practical approach to this project.",
        },
        {
          id: "fc5",
          word: "postpone",
          phonetic: "/poʊstˈpoʊn/",
          partOfSpeech: "verb",
          definitionEn: "To arrange for an event to take place at a later time.",
          definitionEs: "Posponer / aplazar",
          example: "They decided to postpone the launch until May.",
          grammarNoteEs: "Sinónimo formal del phrasal verb 'put off'.",
        },
        {
          id: "fc6",
          word: "worthwhile",
          phonetic: "/ˌwɜːrθˈwaɪl/",
          partOfSpeech: "adjective",
          definitionEn: "Important, enjoyable, or useful enough to justify the effort.",
          definitionEs: "Que vale la pena",
          example: "Practicing ten minutes a day is definitely worthwhile.",
        },
      ],
      fillBlanks: [
        {
          id: "fb1",
          sentence: "I still haven't ___ out how to connect the new printer.",
          answer: "figured",
          options: ["figured", "made", "looked", "turned"],
          hintEs: "Participio del phrasal verb que significa resolver o entender.",
          explanationEs: "'Haven't figured out' usa el Present Perfect del phrasal verb 'figure out'.",
        },
        {
          id: "fb2",
          sentence: "If we leave early, we ___ miss the rush-hour traffic.",
          answer: "won't",
          options: ["won't", "wouldn't", "didn't", "haven't"],
          hintEs: "Primer condicional (situación real y probable).",
          explanationEs: "En el First Conditional combinamos 'If + Present Simple' con 'will / won't + infinitivo'.",
        },
        {
          id: "fb3",
          sentence: "Working late helped the team ___ the Friday deadline.",
          answer: "meet",
          options: ["meet", "arrive", "touch", "reach to"],
          hintEs: "Colocación natural con 'deadline'.",
          explanationEs: "En inglés se dice 'meet a deadline' (cumplir un plazo), no 'arrive' ni 'reach to'.",
        },
        {
          id: "fb4",
          sentence: "She has worked at this design studio ___ almost four years.",
          answer: "for",
          options: ["for", "since", "during", "from"],
          hintEs: "Indica la duración de un periodo de tiempo.",
          explanationEs: "Usamos 'for' con duraciones ('for four years') y 'since' con un punto concreto ('since 2022').",
        },
        {
          id: "fb5",
          sentence: "The trip was exhausting, but seeing the mountains made it ___.",
          answer: "worthwhile",
          options: ["worthwhile", "reliable", "postponed", "crowded"],
          hintEs: "Adjetivo que significa que mereció la pena.",
          explanationEs: "'Worthwhile' describe algo que justifica el esfuerzo o tiempo invertido.",
        },
      ],
    };
  }

  // Advanced
  return {
    topic: cleanTopic,
    level,
    grammarFocus: "Colocaciones avanzadas, inversión y conectores de contraste",
    sentencePrompts: [],
    flashcards: [
      {
        id: "fc1",
        word: "mitigate",
        phonetic: "/ˈmɪtɪɡeɪt/",
        partOfSpeech: "verb",
        definitionEn: "To make something harmful, unpleasant, or bad less severe.",
        definitionEs: "Mitigar / atenuar",
        example: "Clear communication helps mitigate the risk of misunderstandings.",
        grammarNoteEs: "Suele combinarse con 'risk', 'impact', 'damage' o 'effects'.",
      },
      {
        id: "fc2",
        word: "streamline",
        phonetic: "/ˈstriːmlaɪn/",
        partOfSpeech: "verb",
        definitionEn: "To make a system or process simpler, faster, and more efficient.",
        definitionEs: "Agilizar / optimizar",
        example: "We automated invoicing to streamline our monthly workflow.",
      },
      {
        id: "fc3",
        word: "compelling",
        phonetic: "/kəmˈpelɪŋ/",
        partOfSpeech: "adjective",
        definitionEn: "So convincing or interesting that it holds your attention.",
        definitionEs: "Convincente / fascinante",
        example: "She presented a compelling argument backed by real data.",
      },
      {
        id: "fc4",
        word: "pivotal",
        phonetic: "/ˈpɪvətl/",
        partOfSpeech: "adjective",
        definitionEn: "Of crucial importance in relation to the development of something.",
        definitionEs: "Fundamental / decisivo / clave",
        example: "User feedback played a pivotal role in the redesign.",
      },
      {
        id: "fc5",
        word: "accountability",
        phonetic: "/əˌkaʊntəˈbɪləti/",
        partOfSpeech: "noun",
        definitionEn: "The willingness or obligation to accept responsibility for outcomes.",
        definitionEs: "Responsabilidad / rendición de cuentas",
        example: "Transparent goals foster stronger accountability across teams.",
      },
      {
        id: "fc6",
        word: "unprecedented",
        phonetic: "/ʌnˈpresɪdentɪd/",
        partOfSpeech: "adjective",
        definitionEn: "Never having happened or existed in the past.",
        definitionEs: "Sin precedentes",
        example: "The platform experienced unprecedented growth this quarter.",
      },
    ],
    fillBlanks: [
      {
        id: "fb1",
        sentence: "Rarely ___ such a well-researched proposal in a kickoff meeting.",
        answer: "have I seen",
        options: ["have I seen", "I have seen", "did I saw", "I saw"],
        hintEs: "La oración comienza con un adverbio restrictivo ('Rarely').",
        explanationEs: "Tras adverbios negativos/restrictivos al inicio ('Rarely', 'Seldom', 'Never'), se invierte el auxiliar y el sujeto: 'Rarely have I seen...'.",
      },
      {
        id: "fb2",
        sentence: "New safety protocols were introduced to ___ potential delays.",
        answer: "mitigate",
        options: ["mitigate", "escalate", "provoke", "abandon"],
        hintEs: "Verbo que significa reducir la gravedad o impacto.",
        explanationEs: "'Mitigate' es el término preciso para reducir riesgos, impactos o retrasos.",
      },
      {
        id: "fb3",
        sentence: "___ the tight budget, the engineering team delivered ahead of schedule.",
        answer: "Notwithstanding",
        options: ["Notwithstanding", "Whereas", "Provided that", "Consequently"],
        hintEs: "Conector formal equivalente a 'Despite' (a pesar de).",
        explanationEs: "'Notwithstanding' va seguido de un sintagma nominal ('the tight budget') y expresa contraste.",
      },
      {
        id: "fb4",
        sentence: "Her analysis offered a ___ case for expanding into European markets.",
        answer: "compelling",
        options: ["compelling", "negligible", "redundant", "tentative"],
        hintEs: "Adjetivo que significa muy convincente.",
        explanationEs: "'A compelling case' es una colocación natural de nivel C1 para un argumento muy sólido.",
      },
      {
        id: "fb5",
        sentence: "Automating repetitive approvals helped ___ the entire onboarding process.",
        answer: "streamline",
        options: ["streamline", "complicate", "postpone", "hesitate"],
        hintEs: "Significa agilizar y hacer más eficiente un proceso.",
        explanationEs: "'Streamline' se usa ampliamente en negocios y tecnología para indicar optimización de flujos.",
      },
    ],
  };
}

export interface RoleplayScenarioConfig {
  id: RoleplayScenarioId;
  titleEs: string;
  subtitleEs: string;
  personaName: string;
  personaRoleEs: string;
  badgeEs: string;
  goalEs: string;
  openingByTier: Record<"basic" | "intermediate" | "advanced", string>;
  starterChips: string[];
}

export const ROLEPLAY_SCENARIOS: RoleplayScenarioConfig[] = [
  {
    id: "job-interview",
    titleEs: "Entrevista de Trabajo",
    subtitleEs: "Responde preguntas sobre tu experiencia, fortalezas y motivación.",
    personaName: "Sarah Collins",
    personaRoleEs: "Hiring Manager",
    badgeEs: "Profesional",
    goalEs: "Presentarte con confianza y describir logros concretos.",
    openingByTier: {
      basic:
        "Hello! Thank you for coming today. I'm Sarah. Could you please tell me a little bit about yourself and your current job?",
      intermediate:
        "Hi there, thanks for joining me today! I'm Sarah from the hiring team. To get started, could you walk me through your background and tell me what attracted you to this role?",
      advanced:
        "Good morning, and thank you for making the time today. I've reviewed your résumé with great interest—could you share a recent project where you had to navigate ambiguity or lead a challenging initiative?",
    },
    starterChips: [
      "Hi Sarah! Thank you for having me. I have three years of experience in...",
      "I am looking for a new challenge where I can grow my skills.",
      "My main strength is solving problems and working well in a team.",
    ],
  },
  {
    id: "restaurant",
    titleEs: "Pedir en un Restaurante",
    subtitleEs: "Reserva mesa, pregunta por platos y pide la cuenta con naturalidad.",
    personaName: "Marco",
    personaRoleEs: "Camarero en Bistró",
    badgeEs: "Vida diaria",
    goalEs: "Usar peticiones educadas ('Could I have...', 'I'd like...') sin bloquearte.",
    openingByTier: {
      basic:
        "Good evening and welcome! Do you have a reservation, or would you like a table for one or two?",
      intermediate:
        "Good evening, welcome to Bistro Verde! My name is Marco. Would you like to start with something to drink while you look at today's specials?",
      advanced:
        "Good evening and welcome! I'm Marco, and I'll be taking care of you tonight. Before I walk you through our seasonal tasting menu, do you have any dietary preferences or allergies I should keep in mind?",
    },
    starterChips: [
      "Good evening! A table for two, please.",
      "Could I see the menu and have a glass of sparkling water?",
      "What do you recommend from today's specials?",
    ],
  },
  {
    id: "airport",
    titleEs: "Aeropuerto y Check-in",
    subtitleEs: "Factura equipaje, resuelve cambios de asiento y pregunta por tu puerta.",
    personaName: "Emily",
    personaRoleEs: "Agente de Aerolínea",
    badgeEs: "Viajes",
    goalEs: "Manejar documentos, horarios, equipaje y posibles imprevistos.",
    openingByTier: {
      basic:
        "Hello! Welcome to SkyLine Airways. Where are you flying today, and may I see your passport please?",
      intermediate:
        "Good morning! Welcome to the check-in desk. Are you checking any bags today, and do you have a preference between a window or an aisle seat?",
      advanced:
        "Good morning! I see you're booked on our London departure, which looks quite full today. May I scan your passport, and would you be interested in a complimentary seat change near the exit row?",
    },
    starterChips: [
      "Hi! I'm flying to London. Here is my passport.",
      "I have one suitcase to check in. Could I have a window seat, please?",
      "What time does boarding start, and which gate is it?",
    ],
  },
  {
    id: "business-meeting",
    titleEs: "Reunión de Negocios",
    subtitleEs: "Actualiza avances de proyecto, propón ideas y acuerda próximos pasos.",
    personaName: "David",
    personaRoleEs: "Product Lead",
    badgeEs: "Corporativo",
    goalEs: "Expresar opiniones diplomáticamente y alinear fechas límite.",
    openingByTier: {
      basic:
        "Hi! Thanks for joining the weekly meeting. How is your part of the project going this week?",
      intermediate:
        "Morning! Glad you could make it to our sprint sync. Before we review the client feedback, could you give us a quick update on your deliverables?",
      advanced:
        "Thanks for hopping on early. As we approach Friday's stakeholder review, I'd love your candid take on whether our current timeline is realistic or if we should reprioritize any scope.",
    },
    starterChips: [
      "Good morning David! Things are going well—I finished the first draft yesterday.",
      "We might need two extra days to test everything properly.",
      "In my opinion, we should prioritize the main user flow first.",
    ],
  },
];

export function getRoleplayScenario(id: RoleplayScenarioId): RoleplayScenarioConfig {
  return (
    ROLEPLAY_SCENARIOS.find((s) => s.id === id) || ROLEPLAY_SCENARIOS[0]
  );
}

export function generateDemoRoleplayTurn(
  scenario: RoleplayScenarioId | string,
  level: CEFRLevel,
  history: RoleplayMessage[],
  userMessage: string,
  customTopic?: string
): { reply: string; feedback: TeacherFeedback } {
  const trimmed = userMessage.trim();
  const lower = trimmed.toLowerCase();
  const turnCount = history.filter((m) => m.role === "user").length;

  // Lightweight heuristic feedback so demo mode provides genuinely helpful teacher notes
  let isCorrect = true;
  let scoreLabel: TeacherFeedback["scoreLabel"] = "Excelente";
  let correctedVersion = trimmed;
  let explanationEs =
    "¡Muy buena respuesta! Tu mensaje es claro, natural y adecuado para la situación.";
  let naturalTipEs =
    "Para sonar aún más fluido, recuerda conectar ideas con 'and', 'actually' o 'by the way'.";

  if (/\bi am agree\b/i.test(trimmed)) {
    isCorrect = false;
    scoreLabel = "Mejorable";
    correctedVersion = trimmed.replace(/\bi am agree\b/gi, "I agree");
    explanationEs =
      "En inglés 'agree' es un verbo, no un adjetivo. Por eso se dice 'I agree' y nunca 'I am agree'.";
    naturalTipEs = "También puedes decir 'I totally agree' o 'That makes sense'.";
  } else if (/\bi have (\d+) years\b/i.test(trimmed)) {
    isCorrect = false;
    scoreLabel = "Mejorable";
    correctedVersion = trimmed.replace(/\bi have (\d+) years\b/gi, "I am $1 years old");
    explanationEs =
      "Para expresar la edad en inglés usamos el verbo 'to be' ('I am ... years old'), no 'have'.";
    naturalTipEs = "Si hablas de experiencia laboral, sí dices 'I have 3 years of experience'.";
  } else if (/\bi want\b/i.test(lower) && scenario === "restaurant") {
    isCorrect = true;
    scoreLabel = "Muy bien";
    correctedVersion = trimmed.replace(/\bi want\b/gi, "I'd like");
    explanationEs =
      "Es gramaticalmente correcto, aunque en restaurantes 'I want' puede sonar algo directo.";
    naturalTipEs =
      "Usa 'I'd like...' o 'Could I have...?' para sonar mucho más educado y natural.";
  } else if (trimmed.split(/\s+/).length < 4) {
    isCorrect = true;
    scoreLabel = "Muy bien";
    correctedVersion = trimmed;
    explanationEs =
      "Tu respuesta se entiende perfectamente, aunque es bastante breve.";
    naturalTipEs =
      "Intenta añadir un pequeño detalle extra (un motivo o una pregunta de vuelta) para practicar más.";
  } else if (trimmed[0] && trimmed[0] === trimmed[0].toLowerCase() && /^[a-z]/.test(trimmed)) {
    isCorrect = true;
    scoreLabel = "Muy bien";
    correctedVersion = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
    explanationEs =
      "El vocabulario y el sentido son correctos; solo recuerda empezar la frase con mayúscula (y el pronombre 'I' siempre en mayúscula).";
    naturalTipEs = "Muy bien estructurado para tu nivel " + level + ".";
  }

  const repliesByScenario: Record<RoleplayScenarioId, string[]> = {
    "job-interview": [
      "That's great to hear! What kind of daily tasks did you enjoy most in that role?",
      "Impressive. How do you usually handle tight deadlines when two tasks are urgent at the same time?",
      "Makes complete sense. Do you have any questions for me about our team culture or next steps?",
    ],
    restaurant: [
      "Wonderful choice! Today we also have fresh homemade lemon pasta and grilled salmon. Would you like to order a starter first?",
      "Perfect, I'll bring that right away. How would you like your main dish prepared, and can I get you anything else?",
      "I hope you enjoyed your meal! Would you like to see the dessert menu, or shall I bring you the check?",
    ],
    airport: [
      "Thank you! Everything looks good on your ticket. Your flight leaves from Gate B12, and boarding starts in 45 minutes.",
      "Sure, I've assigned you a great window seat. Just remember that liquids over 100ml must go in your checked bag.",
      "You're all set! Here is your boarding pass—have a smooth and pleasant flight to London.",
    ],
    "business-meeting": [
      "Thanks for the update! Are there any blockers where you need support from design or engineering?",
      "Good call. Let's adjust our schedule slightly so we still hit Friday's milestone comfortably.",
      "Sounds like a solid action plan. I'll summarize these next steps in Slack right after our call.",
    ],
  };

  let reply: string;
  if (customTopic) {
    const customReplies = [
      `That's really interesting regarding ${customTopic}! What part of it excites or challenges you the most?`,
      `I see what you mean! If we look closer at ${customTopic}, how would you handle a sudden change of plans?`,
      `Great perspective! Let's wrap up this part—what is the main takeaway you'd share with someone new to ${customTopic}?`,
    ];
    reply = customReplies[turnCount % customReplies.length];
  } else {
    const options =
      repliesByScenario[scenario as RoleplayScenarioId] ||
      repliesByScenario["job-interview"];
    reply = options[turnCount % options.length];
  }

  return {
    reply,
    feedback: {
      isCorrect,
      scoreLabel,
      correctedVersion,
      explanationEs,
      naturalTipEs,
    },
  };
}

export function getFallbackCustomRoleplay(
  level: CEFRLevel,
  topic: string
): CustomRoleplayConfig {
  const cleanTopic = topic.trim() || "Conversación cotidiana";
  const openingByLevel =
    level === "A1" || level === "A2"
      ? `Hello! Welcome! I'm Alex, and today we are talking about "${cleanTopic}". How do you feel about this topic, or what is your experience with it?`
      : level === "B1"
        ? `Hi there! I'm Alex. Glad we could meet to discuss "${cleanTopic}". To kick things off, what has been your most memorable experience or opinion about it?`
        : `Great to connect with you! I'm Alex. Since we're diving into "${cleanTopic}", I'd love to hear your take on what makes it so relevant right now.`;

  return {
    id: `custom-${Date.now()}`,
    isCustom: true,
    topic: cleanTopic,
    titleEs: `Roleplay: ${cleanTopic}`,
    subtitleEs: `Conversación guiada adaptada a nivel ${level} sobre "${cleanTopic}".`,
    personaName: "Alex",
    personaRoleEs: `Especialista en ${cleanTopic}`,
    badgeEs: "Tema libre",
    goalEs: `Desenvolverte con fluidez hablando sobre "${cleanTopic}".`,
    openingLine: openingByLevel,
    starterChips: [
      `Hi Alex! I really like talking about ${cleanTopic}.`,
      `In my opinion, the most interesting part is...`,
      `Could you give me an example or recommendation about ${cleanTopic}?`,
    ],
  };
}

export function getFallbackWriting(
  level: CEFRLevel,
  topic: string
): WritingLesson {
  const cleanTopic = topic.trim() || "Tecnología y vida diaria";
  const tier = getLevelTier(level);

  if (tier === "basic") {
    return {
      title: `My Thoughts on ${cleanTopic}`,
      topic: cleanTopic,
      level,
      taskTypeEs: "Párrafo descriptivo",
      promptEn: `Write a short paragraph about "${cleanTopic}". Explain why it is interesting to you, when you usually experience it, and one thing you like or want to do next.`,
      promptEs: `Escribe un párrafo breve sobre "${cleanTopic}". Cuenta por qué te interesa, cuándo lo practicas o disfrutas y qué te gustaría hacer en el futuro.`,
      minWords: level === "A1" ? 40 : 60,
      maxWords: level === "A1" ? 70 : 95,
      targetKeywords: ["usually", "because", "favorite", "interesting", "next year"],
      tipsEs: [
        "Usa frases cortas con Sujeto + Verbo + Complemento.",
        "Conecta tus ideas con 'and', 'but' y 'because'.",
        "Recuerda escribir siempre el pronombre 'I' en mayúscula.",
      ],
    };
  }

  if (tier === "intermediate") {
    return {
      title: `Sharing a Personal Perspective on ${cleanTopic}`,
      topic: cleanTopic,
      level,
      taskTypeEs: "Artículo de opinión",
      promptEn: `Write a structured short article about "${cleanTopic}". Describe how it has changed in recent years, mention one clear advantage and one challenge, and give a practical recommendation.`,
      promptEs: `Redacta un artículo breve sobre "${cleanTopic}". Explica cómo ha cambiado últimamente, menciona una ventaja y un reto, y cierra con una recomendación práctica.`,
      minWords: 90,
      maxWords: 140,
      targetKeywords: [
        "however",
        "nowadays",
        "advantage",
        "challenge",
        "in my opinion",
      ],
      tipsEs: [
        "Divide tu texto en 2 o 3 párrafos claros (introducción, desarrollo y cierre).",
        "Usa conectores de contraste como 'however' o 'although'.",
        "Combina Present Perfect para cambios recientes con modales como 'should'.",
      ],
    };
  }

  return {
    title: `Critical Essay: The Impact of ${cleanTopic}`,
    topic: cleanTopic,
    level,
    taskTypeEs: "Ensayo analítico",
    promptEn: `Write a concise analytical essay examining "${cleanTopic}". Contrast two differing viewpoints, evaluate long-term implications for society or professionals, and propose a balanced conclusion.`,
    promptEs: `Escribe un ensayo breve analizando "${cleanTopic}". Contrasta dos puntos de vista, evalúa sus implicaciones a largo plazo y formula una conclusión equilibrada.`,
    minWords: level === "B2" ? 130 : 170,
    maxWords: level === "B2" ? 190 : 240,
    targetKeywords: [
      "nevertheless",
      "substantial",
      "framework",
      "implications",
      "consequently",
    ],
    tipsEs: [
      "Mantén un registro claro y preciso evitando repeticiones innecesarias.",
      "Introduce argumentos con estructuras como 'While some argue...', 'From another perspective...'.",
      "Respalda cada afirmación con un ejemplo breve o consecuencia concreta.",
    ],
  };
}

export function evaluateDemoWriting(
  level: CEFRLevel,
  topic: string,
  targetKeywords: string[],
  text: string
): WritingEvaluation {
  const original = text.trim();
  const words = original.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lower = original.toLowerCase();

  const errors: WritingErrorItem[] = [];
  let working = original;

  const rules: {
    regex: RegExp;
    replace: string;
    origLabel: string;
    corrLabel: string;
    category: WritingErrorItem["category"];
    explanationEs: string;
  }[] = [
    {
      regex: /\bi am agree\b/gi,
      replace: "I agree",
      origLabel: "I am agree",
      corrLabel: "I agree",
      category: "Gramática",
      explanationEs: "En inglés 'agree' es un verbo; se dice 'I agree', sin el verbo 'to be'.",
    },
    {
      regex: /\bi have (\d+) years\b/gi,
      replace: "I am $1 years old",
      origLabel: "I have ... years",
      corrLabel: "I am ... years old",
      category: "Gramática",
      explanationEs: "La edad en inglés se expresa con 'to be' ('I am ... years old').",
    },
    {
      regex: /\bpeople is\b/gi,
      replace: "people are",
      origLabel: "people is",
      corrLabel: "people are",
      category: "Gramática",
      explanationEs: "'People' es plural en inglés y siempre concuerda con 'are'.",
    },
    {
      regex: /\binformations\b/gi,
      replace: "information",
      origLabel: "informations",
      corrLabel: "information",
      category: "Vocabulario",
      explanationEs: "'Information' es incontable en inglés y no lleva '-s' final.",
    },
    {
      regex: /\bmore better\b/gi,
      replace: "much better",
      origLabel: "more better",
      corrLabel: "much better",
      category: "Gramática",
      explanationEs: "'Better' ya es comparativo; para intensificarlo usa 'much better'.",
    },
    {
      regex: /\bdepend of\b/gi,
      replace: "depend on",
      origLabel: "depend of",
      corrLabel: "depend on",
      category: "Vocabulario",
      explanationEs: "El verbo 'depend' siempre va acompañado de la preposición 'on'.",
    },
    {
      regex: /\bi\b/g,
      replace: "I",
      origLabel: "i",
      corrLabel: "I",
      category: "Ortografía",
      explanationEs: "El pronombre personal 'I' siempre se escribe con mayúscula en inglés.",
    },
  ];

  for (const r of rules) {
    if (r.regex.test(working)) {
      working = working.replace(r.regex, r.replace);
      errors.push({
        original: r.origLabel,
        correction: r.corrLabel,
        category: r.category,
        explanationEs: r.explanationEs,
      });
    }
  }

  if (working.length > 0 && working[0] === working[0].toLowerCase() && /[a-z]/.test(working[0])) {
    errors.push({
      original: working.slice(0, Math.min(18, working.length)),
      correction: working.charAt(0).toUpperCase() + working.slice(1, Math.min(18, working.length)),
      category: "Ortografía",
      explanationEs: "Recuerda comenzar la redacción con letra mayúscula.",
    });
    working = working.charAt(0).toUpperCase() + working.slice(1);
  }

  if (working.length > 0 && !/[.!?]$/.test(working)) {
    working = `${working}.`;
    errors.push({
      original: "(final sin punto)",
      correction: ".",
      category: "Estilo",
      explanationEs: "Cierra siempre tu último enunciado con punto final.",
    });
  }

  // Build inline diff segments comparing original words vs working words cleanly
  const origWords = original.split(/\s+/);
  const corrWords = working.split(/\s+/);
  const correctedSegments: WritingDiffSegment[] = [];

  const maxLen = Math.max(origWords.length, corrWords.length);
  for (let i = 0; i < maxLen; i++) {
    const ow = origWords[i];
    const cw = corrWords[i];
    if (ow !== undefined && cw !== undefined) {
      if (ow === cw) {
        correctedSegments.push({ text: ow + " ", type: "unchanged" });
      } else {
        correctedSegments.push({ text: ow + " ", type: "removed" });
        correctedSegments.push({ text: cw + " ", type: "added" });
      }
    } else if (ow !== undefined) {
      correctedSegments.push({ text: ow + " ", type: "removed" });
    } else if (cw !== undefined) {
      correctedSegments.push({ text: cw + " ", type: "added" });
    }
  }

  const usedKeywords = targetKeywords.filter((kw) =>
    lower.includes(kw.toLowerCase())
  );

  const lengthScore = wordCount >= 35 ? 85 : Math.max(45, wordCount * 2);
  const grammarScore = Math.max(55, 94 - errors.length * 9);
  const vocabScore = Math.min(
    95,
    68 + usedKeywords.length * 6 + (wordCount >= 50 ? 6 : 0)
  );
  const coherenceScore = wordCount >= 40 ? 84 : 68;
  const rawScore =
    (grammarScore * 0.3 +
      vocabScore * 0.25 +
      coherenceScore * 0.25 +
      lengthScore * 0.2) /
    10;
  const score = Math.round(rawScore * 10) / 10;

  const nativeRewrite =
    level === "A1" || level === "A2"
      ? `I really enjoy talking about ${topic} because it is part of my daily life. ${working} In the future, I would like to learn much more about it and practice my English every day.`
      : `When it comes to ${topic}, there is a lot worth exploring today. ${working} Overall, staying curious and balanced allows us to make the most of new opportunities in this area.`;

  return {
    score,
    cefrMatchEs: score >= 8 ? `Nivel ${level} sólido` : `En progreso hacia ${level}`,
    subscores: {
      grammar: grammarScore,
      vocabulary: vocabScore,
      coherence: coherenceScore,
      taskAchievement: lengthScore,
    },
    correctedSegments,
    correctedText: working,
    errors,
    nativeRewrite,
    strengthsEs: [
      `Has expresado ideas claras sobre "${topic}" (${wordCount} palabras).`,
      usedKeywords.length > 0
        ? `Incluiste ${usedKeywords.length} palabra(s) clave sugerida(s): ${usedKeywords.join(", ")}.`
        : "Buena iniciativa para construir oraciones completas en inglés.",
    ],
    improvementsEs: [
      errors.length > 0
        ? "Presta atención a los pequeños ajustes gramaticales y de puntuación marcados abajo."
        : "Intenta incorporar más conectores ('however', 'in addition') para dar mayor fluidez.",
      usedKeywords.length < 3
        ? "Prueba a incluir al menos 3 de las palabras clave propuestas en tu próximo borrador."
        : "Amplía tus ejemplos con un detalle concreto para enriquecer el párrafo.",
    ],
    overallFeedbackEs:
      errors.length === 0
        ? "¡Excelente redacción! Tu texto es limpio, claro y bien estructurado. Echa un vistazo a la versión nativa para descubrir expresiones aún más naturales."
        : `Buen trabajo redactando sobre "${topic}". Detectamos ${errors.length} detalle(s) fáciles de pulir que elevarán tu texto rápidamente.`,
  };
}

export function generateDemoTutorResponse(
  message: string,
  level: CEFRLevel,
  pageContext?: string
): string {
  const lower = message.toLowerCase();

  if (lower.includes("in") && lower.includes("on") && lower.includes("at")) {
    return `¡Excelente pregunta! Para tu nivel **${level}**, la regla más práctica de **in, on, at** va de lo más general a lo más específico:

**1. Para tiempo:**
- **IN** → meses, años, estaciones y partes del día (*in May*, *in 2026*, *in the morning*).
- **ON** → días de la semana y fechas concretas (*on Monday*, *on July 4th*).
- **AT** → horas exactas y momentos puntuales (*at 8:30*, *at noon*, *at night*).

**2. Para lugar:**
- **IN** → espacios cerrados, ciudades y países (*in the kitchen*, *in Madrid*).
- **ON** → superficies y calles (*on the table*, *on Main Street*).
- **AT** → puntos exactos (*at the door*, *at the airport*).

**Truco rápido:** Piensa en un embudo: **IN** (grande) → **ON** (medio) → **AT** (punto exacto).`;
  }

  if (lower.includes("present perfect") || lower.includes("past simple")) {
    return `La diferencia entre **Past Simple** y **Present Perfect** depende de si el momento está cerrado o conectado con el presente:

- **Past Simple** (*I visited London in 2023*): acción terminada en un tiempo pasado cerrado (**yesterday, last week, in 2023**).
- **Present Perfect** (*I have visited London twice*): experiencia de vida o acción que afecta al presente, sin decir cuándo ocurrió exactamente (**ever, already, since, for**).

**Ejemplo comparativo:**
- *I **lost** my keys yesterday.* (Pasado cerrado: ayer)
- *I **have lost** my keys!* (Consecuencia ahora: no puedo entrar a casa)`;
  }

  if (lower.includes("make") && lower.includes("do")) {
    return `En nivel **${level}**, recuerda esta diferencia práctica entre **MAKE** y **DO**:

- **DO** → actividades, rutinas, tareas y trabajo (*do homework*, *do the dishes*, *do exercise*, *do your best*).
- **MAKE** → crear, construir o producir un resultado (*make coffee*, *make a decision*, *make a mistake*, *make money*).

**Regla de oro:** Si al terminar queda algo nuevo (un café, un plan, un error), suele ser **MAKE**.`;
  }

  if (lower.includes("phrasal")) {
    return `Aquí tienes **4 phrasal verbs** muy útiles para tu nivel **${level}**:

1. **Figure out** → descifrar o resolver (*I need to figure out this problem*).
2. **Put off** → posponer (*Don't put off studying until tomorrow*).
3. **Look forward to** → tener muchas ganas de algo (*I look forward to seeing you* — va seguido de **-ing**).
4. **Run out of** → quedarse sin algo (*We ran out of milk*).

¿Quieres que hagamos un mini ejercicio rápido con alguno de ellos?`;
  }

  const contextNote = pageContext
    ? `\n\nVeo que estás trabajando en: **${pageContext.slice(0, 90)}...** — si quieres, copia cualquier frase exacta de la lección y la desglosamos palabra por palabra.`
    : "";

  return `¡Buena consulta! Como tutor para tu nivel **${level}**, te recomiendo abordar "${message.slice(0, 60)}" dividiéndolo en estructura + ejemplo real:

1. **Identifica la idea principal:** En inglés el orden natural casi siempre sigue **Sujeto + Verbo + Complemento** (*She usually works from home*).
2. **Fíjate en las palabras clave de tiempo o contexto:** Te indican si necesitas presente, pasado o un verbo modal (*could, would, should*).
3. **Ejemplo práctico:** *"Could you explain that again, please?"* → (*¿Podrías explicar eso otra vez, por favor?*).${contextNote}`;
}
