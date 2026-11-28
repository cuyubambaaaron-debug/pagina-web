// Catálogo clínico compacto (DSM-5-TR + código equivalente CIE-10 "F").
// Cero texto de relleno: cada ficha tiene experiencia en 1.ª persona, red cerebral 3D y síntesis clínica directa.

export const REGIONES_GLOBAL = {
  Amygdaloid_body: 'Detector rápido de relevancia y amenaza social o emocional. Cuando sobrerreacciona, dispara alarma antes de evaluar evidencias.',
  Frontal_Lobe: 'Redes prefrontales de regulación emocional, flexibilidad cognitiva, planificación y freno de impulsos.',
  Insula: 'Integra las señales viscerales del cuerpo (taquicardia, nudo gástrico, rubor) con la experiencia subjetiva de malestar o vergüenza.',
  Limbic_Lobe: 'Corteza cingulada y circuito límbico: procesa dolor por rechazo social, conflicto interno y detección constante de errores.',
  Hippocampus: 'Conecta el presente con memorias previas y contexto; si falla el encuadre contextual, una situación neutra se siente como un peligro pasado.',
  Putamen: 'Parte del cuerpo estriado implicada en hábitos automáticos, rigidez conductual y dificultad para soltar rutinas.',
  Thalamus: 'Estación de relevo sensorial que filtra qué estímulos del entorno pasan con prioridad a la conciencia.',
  Hypothalamus: 'Activa el eje autonómico y hormonal del estrés (cortisol, sudoración, pulso acelerado).'
};

export const TRASTORNOS = [
  {
    id: 'f40-10',
    f: 'F40.10',
    nombre: 'Trastorno de Ansiedad Social',
    familia: 'ansiedad',
    grupoTxt: 'Ansiedad · DSM-5-TR',
    resumen: 'Temor intenso y persistente a ser evaluado, humillado o notar síntomas de nerviosismo frente a otros.',
    aula3d: './experiencias/aula-real/',
    afuera: 'Parece distante, cortante o que no preparó el tema; evita levantar la mano o cancela a última hora.',
    adentro: 'Sí sabe la respuesta, pero siente que cada parpadeo, temblor de voz o silencio será juzgado sin piedad.',
    criterios: [
      'Miedo marcado a situaciones donde pueda ser observado o evaluado (hablar, comer o exponer).',
      'Temor central a mostrar signos de ansiedad (rubor, voz quebrada, quedarse en blanco) y ser rechazado.',
      'La situación social casi siempre provoca ansiedad inmediata y desproporcionada al riesgo real.',
      'Evitación activa o resistencia con malestar físico intenso durante más de 6 meses.'
    ],
    diferencial: 'En Personalidad Evitativa (F60.6) la sensación de inadecuación tiñe toda la identidad; en Agorafobia el miedo es no poder escapar si da pánico, no el juicio social.',
    terapia: 'TCC con exposición gradual + reestructuración de foco atencional',
    cerebro: {
      Amygdaloid_body: 'Interpreta las miradas neutras del grupo como señal inminente de evaluación hostil.',
      Insula: 'Amplifica el latido, el calor en la cara y el nudo en la garganta hasta volverlos el centro de atención.',
      Frontal_Lobe: 'En vez de sostener la tarea, gasta recursos en automonitorearse («¿se nota que me tiembla la voz?»).',
      Hippocampus: 'Reactiva recuerdos de momentos previos de vergüenza al entrar a un salón o reunión.'
    },
    sim: {
      titulo: 'En carne propia · El turno de hablar',
      medidor: 'Activación autonómica',
      pasos: [
        {
          nivel: 58,
          escena: 'Estás sentado en la tercera fila. Sabes el tema de memoria. El profesor cierra su carpeta, levanta la vista y empieza a recorrer la lista buscando un apellido.',
          pensamiento: '«No mires arriba. Si dice mi nombre me va a temblar la voz delante de los treinta y todos se van a dar cuenta.»',
          opciones: [
            { txt: 'Bajar la mirada al cuaderno y fingir que escribes rápido', delta: 24, fb: 'Alivio de 3 segundos, pero tu cuerpo confirma que hablar es un peligro real: sube el pulso y se cierra la garganta.' },
            { txt: 'Repasar mentalmente la primera frase una y otra vez sin respirar', delta: 18, fb: 'El hipermonitoreo bloquea tu memoria de trabajo: cuanto más vigilas cómo sonarás, más en blanco te quedas.' },
            { txt: 'Apoyar los pies, soltar hombros y mirar un punto fijo real del aula', delta: -16, fb: 'Sacar la atención de tus síntomas internos hacia el entorno externo reduce la sobrecarga de la ínsula.' }
          ]
        },
        {
          nivel: 78,
          escena: 'Escuchas tu nombre. Dos compañeros de adelante giran a mirarte. Sientes calor súbito en las mejillas.',
          pensamiento: '«Ya me puse rojo. Están notando que me quedé mudo. Qué ridículo.»',
          opciones: [
            { txt: 'Decir «no sé» rápido para que pasen a otro y terminar el momento', delta: 16, fb: 'La evitación corta el pico hoy, pero graba en la amígdala que «escapaste por poco» y multiplica el miedo mañana.' },
            { txt: 'Hablar aunque tiemble el primer segundo, enfocándote solo en la idea', delta: -28, fb: 'Descubres en vivo que el temblor inicial baja a los 15 segundos y que nadie reaccionó con la catástrofe que anticipabas.' }
          ]
        }
      ]
    }
  },
  {
    id: 'f60-3',
    f: 'F60.3',
    nombre: 'Trastorno Límite de la Personalidad (TLP)',
    familia: 'grupoB',
    grupoTxt: 'Personalidad · Grupo B',
    resumen: 'Inestabilidad intensa en vínculos, autoimagen y emociones, con terror al abandono e impulsividad reactiva.',
    afuera: 'Cambios bruscos de idealizar a reclamar con furia, mensajes urgentes o cortes repentinos de relación.',
    adentro: 'Una señal ambigua de distancia se siente físicamente como abandono total; la emoción sube de 0 a 100 sin freno intermedio.',
    criterios: [
      'Esfuerzos intensos para evitar un abandono real o imaginado.',
      'Relaciones intensas que oscilan entre idealización («eres todo») y devaluación («nunca te importé»).',
      'Alteración de la identidad y sensación crónica de vacío.',
      'Reactividad afectiva rápida (horas, no semanas) e impulsividad ante el dolor emocional.'
    ],
    diferencial: 'En Trastorno Bipolar los episodios duran días o semanas seguidas; en TLP los giros ocurren en minutos u horas disparados por eventos vinculares.',
    terapia: 'DBT (Terapia Dialéctico-Conductual) · Terapia Basada en Mentalización',
    cerebro: {
      Amygdaloid_body: 'Dispara una respuesta emocional mucho más rápida, intensa y lenta en volver a la calma.',
      Limbic_Lobe: 'El rechazo o silencio interpersonal enciende circuitos de dolor equivalentes a daño físico.',
      Frontal_Lobe: 'Bajo tormenta emocional alta, disminuye el freno prefrontal sobre respuestas impulsivas.',
      Hippocampus: 'Tiende a teñir la lectura del vínculo actual con claves previas de desprotección o ruptura.'
    },
    sim: {
      titulo: 'En carne propia · 21:14 · Visto sin respuesta',
      medidor: 'Tormenta emocional',
      pasos: [
        {
          nivel: 62,
          escena: 'Tuviste una tarde increíble con alguien clave para ti. A las 20:55 le escribiste algo personal. A las 21:14 aparece el doble check azul… y pasa media hora sin respuesta.',
          pensamiento: '«Se arrepintió de verme hoy. Ya se cansó de mí. Sabía que en cuanto me mostrara tal cual soy se iba a alejar.»',
          opciones: [
            { txt: 'Mandar tres mensajes seguidos preguntando qué hiciste mal', delta: 24, fb: 'Buscas apagar la angustia ya, pero cada segundo sin contestación aumenta el pánico de abandono.' },
            { txt: 'Bloquearlo antes de que te deje: «mejor corto yo primero»', delta: 28, fb: 'El corte preventivo protege por un instante del rechazo, pero deja culpa aguda y confirma la soledad.' },
            { txt: 'Pausa STOP: soltar el celular 10 min y separar el hecho («está ocupado») de la historia', delta: -22, fb: 'Darle 10 minutos al córtex prefrontal evita actuar en el pico de la ola emocional.' }
          ]
        },
        {
          nivel: 76,
          escena: 'A las 21:52 responde corto: «Perdón, estaba cerrando algo urgente, mañana hablamos bien». Sin emojis.',
          pensamiento: '«Ese tono seco lo dice todo. Me está poniendo excusas porque ya no quiere saber nada.»',
          opciones: [
            { txt: 'Responder con ironía hiriente: «Tranquilo, no te molestes más en escribir»', delta: 22, fb: 'El dolor se disfraza de rabia y empuja al otro exactamente a la distancia que más temías.' },
            { txt: 'Validar tu susto interno sin atacar: responder breve y descansar hoy', delta: -30, fb: 'Sostienes la ambigüedad sin destruir el vínculo; a la mañana siguiente la alarma bajó y el vínculo sigue intacto.' }
          ]
        }
      ]
    }
  },
  {
    id: 'f60-81',
    f: 'F60.81',
    nombre: 'Trastorno de la Personalidad Narcisista',
    familia: 'grupoB',
    grupoTxt: 'Personalidad · Grupo B',
    resumen: 'Necesidad constante de admiración, autoimagen grandiosa defensiva y fragilidad extrema ante la crítica.',
    afuera: 'Seguridad arrolladora, monopoliza el mérito, desprecia lo «común» y reacciona con frialdad o ira si lo corrigen.',
    adentro: 'La valía personal depende 100 % de estar por encima; quedar como «uno más» se siente como humillación insoportable.',
    criterios: [
      'Sentido grandioso de importancia y fantasías de éxito o brillantez sin límites.',
      'Creencia de ser especial y de que solo personas de alto estatus pueden entenderlo.',
      'Necesidad excesiva de admiración como regulador continuo de autoestima.',
      'Déficit para reconocer necesidades ajenas y rabia o desdén ante críticas mínimas.'
    ],
    diferencial: 'En Antisocial (F60.2) prima la transgresión fría por beneficio sin buscar admiración; en Histriónico (F60.4) se busca calidez y atención afectiva, no superioridad.',
    terapia: 'Terapia de Esquemas · Psicoterapia Focalizada en la Transferencia',
    cerebro: {
      Insula: 'Menor activación espontánea en la ínsula anterior al registrar el malestar emocional de otra persona.',
      Frontal_Lobe: 'Alta activación en redes mediales de autorreferencia y comparación jerárquica de estatus.',
      Limbic_Lobe: 'Hipersensibilidad del cíngulo anterior ante cualquier señal de exclusión o herida al estatus.'
    },
    sim: {
      titulo: 'En carne propia · El espejo frágil en la reunión',
      medidor: 'Amenaza al estatus',
      pasos: [
        {
          nivel: 48,
          escena: 'Terminas de presentar tu propuesta frente al equipo esperando elogios. Una colega más joven levanta la mano y señala con calma un error real en una cifra clave.',
          pensamiento: '«¿Me acaba de corregir delante de todos? Si acepto eso quedo como incompetente frente a toda la mesa.»',
          opciones: [
            { txt: 'Desacreditarla en público: «Ese detalle es irrelevante si entiendes la visión macro»', delta: 28, fb: 'Proteges la fachada un minuto, pero el equipo percibe rigidez defensiva y quedas más aislado.' },
            { txt: 'Cambiar de tema enumerando tus logros anteriores para recuperar altura', delta: 20, fb: 'Inflar el ego calma el golpe un instante, pero te deja hipervigilante a si te creyeron o no.' },
            { txt: 'Tolerar el pinchazo de orgullo y decir: «Buen ojo, ajustemos ese dato»', delta: -22, fb: 'Aceptar un límite humano sin sentir que vales cero desactiva la trampa todo-o-nada del estatus.' }
          ]
        }
      ]
    }
  },
  {
    id: 'f60-6',
    f: 'F60.6',
    nombre: 'Trastorno de la Personalidad Evitativa',
    familia: 'grupoC',
    grupoTxt: 'Personalidad · Grupo C',
    resumen: 'Inhibición social generalizada, convicción profunda de ser inferior y evitación de vínculos salvo certeza de aceptación.',
    afuera: 'Reservado, rechaza ascensos, reuniones o citas; parece preferir estar solo.',
    adentro: 'Sí anhela cercanía y afecto, pero está convencido de ser defectuoso y de que cuando lo conozcan de cerca lo rechazarán.',
    criterios: [
      'Evita trabajos o actividades con contacto interpersonal por miedo a críticas o desaprobación.',
      'Poco dispuesto a involucrarse con gente si no está 100 % seguro de agradar.',
      'Se percibe socialmente inepto, poco interesante o inferior a los demás.',
      'Reacio a asumir riesgos personales o iniciar algo nuevo por temor a pasar vergüenza.'
    ],
    diferencial: 'A diferencia del Esquizoide (F60.1), quien no desea intimidad, el Evitativo sufre profundamente su aislamiento porque sí desea conectar.',
    terapia: 'Terapia de Esquemas · TCC interpersonal y experimentos conductuales',
    cerebro: {
      Amygdaloid_body: 'Hiperactivación sostenida ante rostros ambiguos y evaluación de cercanía.',
      Insula: 'Sensación corporal persistente de incomodidad y exposición vulnerable.',
      Frontal_Lobe: 'Sobreesfuerzo en suprimir expresión emocional por temor a equivocarse.'
    },
    sim: {
      titulo: 'En carne propia · A dos metros de la puerta',
      medidor: 'Certeza de rechazo',
      pasos: [
        {
          nivel: 64,
          escena: 'Un colega amable te invitó a tomar café con tres personas del trabajo. Ya estás en la esquina del local y los ves riendo adentro a través del vidrio.',
          pensamiento: '«Se llevan increíble entre ellos. Apenas me siente se va a cortar el ambiente y no voy a tener nada interesante que decir.»',
          opciones: [
            { txt: 'Dar media vuelta y mandar mensaje: «Me surgió una urgencia familiar»', delta: 22, fb: 'Sientes alivio físico inmediato en la esquina… y veinte minutos después un vacío pesado camino a casa.' },
            { txt: 'Entrar, pero quedarte callado mirando el celular para no arriesgarte', delta: 12, fb: 'Estás presente en cuerpo pero blindado; los demás creen que estás incómodo con ellos y te hablan menos.' },
            { txt: 'Entrar con una meta mínima: saludar, pedir un café y hacer una sola pregunta abierta', delta: -24, fb: 'Rompes la regla de «necesito garantía total antes de acercarme» y compruebas recepción real.' }
          ]
        }
      ]
    }
  },
  {
    id: 'f60-5',
    f: 'F60.5',
    nombre: 'Personalidad Obsesivo-Compulsiva (TOCP)',
    familia: 'grupoC',
    grupoTxt: 'Personalidad · Grupo C',
    resumen: 'Preocupación rígida por el orden, el perfeccionismo y el control mental e interpersonal a costa de la flexibilidad.',
    afuera: 'Hiperresponsable, detallista al extremo, le cuesta delegar, pospone entregas y se frustra si otros no siguen su método.',
    adentro: 'Siente que sus reglas son la única forma correcta (egosintónico); soltar el control equivale a caos e irresponsabilidad.',
    criterios: [
      'Atención excesiva a detalles, listas, reglas y orden hasta perder el objetivo principal.',
      'Perfeccionismo que interfiere con terminar las tareas a tiempo.',
      'Dedicación excesiva al trabajo y la productividad desplazando descanso y vínculos.',
      'Reticencia a delegar salvo que los demás se sometan exactamente a su manera de hacer las cosas.'
    ],
    diferencial: 'En el TOC (F42) hay obsesiones intrusivas angustiantes (egodistónicas) y rituales; en el TOCP es un estilo rígido de personalidad que el sujeto defiende como «hacer bien las cosas».',
    terapia: 'RO-DBT (Apertura Radical) · TCC para perfeccionismo clínico',
    cerebro: {
      Frontal_Lobe: 'Sobreactividad en circuitos prefrontales y orbitofrontales de control, reglas y planificación.',
      Limbic_Lobe: 'Cíngulo anterior con señal constante de «algo todavía no está exacto».',
      Putamen: 'Preferencia rígida por secuencias habituales sobre respuestas flexibles.'
    },
    sim: {
      titulo: 'En carne propia · 17:55 · La trampa del 100 %',
      medidor: 'Rigidez de control',
      pasos: [
        {
          nivel: 60,
          escena: 'El informe grupal vence a las 18:00. Tu compañero ya subió su parte completa y correcta en fondo, pero usó otra estructura de subtítulos distinta a la tuya.',
          pensamiento: '«Así se ve desprolijo. Si no rehago toda su sección yo mismo ahora, este trabajo no tiene nivel profesional.»',
          opciones: [
            { txt: 'Reescribir toda su parte tú solo aunque entregues tarde y sin cenar', delta: 26, fb: 'Refuerzas la creencia de que nadie más es confiable, te agotas y resientes al equipo.' },
            { txt: 'Enviar el documento a tiempo al 92 % aceptando que cumple su función real', delta: -24, fb: 'Entrenas tolerancia a lo «suficientemente bueno» y descubres que el resultado fue aprobado sin reparos.' }
          ]
        }
      ]
    }
  },
  {
    id: 'f60-0',
    f: 'F60.0',
    nombre: 'Trastorno de la Personalidad Paranoide',
    familia: 'grupoA',
    grupoTxt: 'Personalidad · Grupo A',
    resumen: 'Desconfianza y suspicacia generalizada: interpreta las intenciones de los demás como maliciosas sin pruebas suficientes.',
    afuera: 'Reservado, hipervigilante, lee segundas intenciones en comentarios neutros y no olvida agravios.',
    adentro: 'El mundo se percibe como un terreno donde bajar la guardia significa ser usado, engañado o traicionado.',
    criterios: [
      'Sospecha sin base suficiente de que los demás lo explotan, dañan o engañan.',
      'Reticencia a confiar información personal por temor a que la usen en su contra.',
      'Descubre significados ocultos degradantes o amenazantes en observaciones benignas.',
      'Rencor persistente y contraataque rápido ante supuestos ataques a su reputación.'
    ],
    diferencial: 'A diferencia de la Esquizofrenia o Trastorno Delirante, aquí no hay delirios psicóticos fijos ni alucinaciones, sino un sesgo interpretativo crónico.',
    terapia: 'TCC adaptada a esquemas de desconfianza · Alianza colaborativa transparente',
    cerebro: {
      Amygdaloid_body: 'Vigilancia tónica elevada ante señales sociales ambiguas.',
      Thalamus: 'Prioriza indicios mínimos de tono o gesto como alertas prioritarias.',
      Frontal_Lobe: 'Sesgo atribucional rígido que descarta explicaciones casuales o benignas.'
    },
    sim: {
      titulo: 'En carne propia · Todo tiene doble filo',
      medidor: 'Suspicacia activa',
      pasos: [
        {
          nivel: 65,
          escena: 'Entras a la cocina de la oficina y dos colegas bajan la voz justo cuando abres la puerta; uno te ofrece café con una sonrisa.',
          pensamiento: '«Estaban hablando de mí y ahora se hace el amable para sacarme información.»',
          opciones: [
            { txt: 'Responder cortante: «Sé perfectamente de qué hablaban» y salir', delta: 24, fb: 'Tu reacción hostil desconcierta a los demás; luego te tratan con cautela y eso «confirma» tu sospecha.' },
            { txt: 'Considerar dos hipótesis neutras (p. ej. un tema privado de ellos) antes de concluir', delta: -22, fb: 'Abrir margen a explicaciones no personales frena la profecía autocumplida de hostilidad.' }
          ]
        }
      ]
    }
  },
  {
    id: 'f60-1',
    f: 'F60.1',
    nombre: 'Trastorno de la Personalidad Esquizoide',
    familia: 'grupoA',
    grupoTxt: 'Personalidad · Grupo A',
    resumen: 'Distanciamiento persistente de las relaciones sociales y rango muy restringido de expresión emocional.',
    afuera: 'Solitario, indiferente tanto a los halagos como a las críticas, prefiere tareas individuales.',
    adentro: 'No evita a la gente por miedo al rechazo, sino porque la interacción social le resulta ajena, agotadora y sin recompensa.',
    criterios: [
      'No desea ni disfruta las relaciones íntimas, incluido formar parte de una familia.',
      'Elige casi siempre actividades solitarias.',
      'Escaso interés en experiencias sexuales o sensoriales compartidas.',
      'Indiferencia aparente a alabanzas o críticas y frialdad emocional observable.'
    ],
    diferencial: 'En Evitativo (F60.6) sí hay deseo de vínculo frenado por temor; en TEA predominan intereses restringidos y alteraciones del neurodesarrollo temprano.',
    terapia: 'Psicoterapia de apoyo respetuosa del espacio personal · Habilidades funcionales',
    cerebro: {
      Putamen: 'Baja respuesta en circuitos estriatales de recompensa social y afiliativa.',
      Insula: 'Menor resonancia interoceptiva ante estímulos afectivos interpersonales.',
      Frontal_Lobe: 'Procesamiento predominantemente cognitivo y desapegado.'
    },
    sim: {
      titulo: 'En carne propia · El ruido social sin eco',
      medidor: 'Saturación social',
      pasos: [
        {
          nivel: 50,
          escena: 'Tu equipo organiza una celebración sorpresa por un proyecto terminado. Te aplauden y esperan una reacción efusiva.',
          pensamiento: '«No estoy molesto, simplemente no siento nada especial con el festejo; solo quiero volver a mi escritorio en silencio.»',
          opciones: [
            { txt: 'Desaparecer sin avisar de la sala', delta: 15, fb: 'El entorno lo lee como desprecio aunque solo buscabas silencio.' },
            { txt: 'Agradecer con una frase breve y clara antes de retirarte a tu ritmo', delta: -18, fb: 'Un puente comunicativo mínimo cuida la convivencia laboral sin forzarte a fingir euforia.' }
          ]
        }
      ]
    }
  },
  {
    id: 'f21',
    f: 'F21',
    nombre: 'Trastorno Esquizotípico de la Personalidad',
    familia: 'grupoA',
    grupoTxt: 'Personalidad · Grupo A',
    resumen: 'Malestar agudo en vínculos cercanos acompañado de distorsiones perceptivas, pensamiento mágico y excentricidad.',
    afuera: 'Lenguaje metafórico inusual, creencias de sexto sentido o telepatía y ansiedad social que no baja con la familiaridad.',
    adentro: 'Coincidencias cotidianas parecen mensajes personales («ideas de referencia») y el mundo social nunca termina de sentirse seguro.',
    criterios: [
      'Ideas de referencia (sin llegar a delirio psicótico fijo) y pensamiento mágico extraño.',
      'Experiencias perceptivas inhabituales e ilusiones corporales.',
      'Pensamiento y discurso vagos, circunstanciales o estereotipados.',
      'Ansiedad social excesiva asociada a temores paranoides más que a autocrítica.'
    ],
    diferencial: 'En Ansiedad Social el miedo cede al conocer bien al grupo; en Esquizotípico persiste por desconfianza referencial, sin cumplir criterios de Esquizofrenia.',
    terapia: 'TCC orientada a realidad cotidiana + entrenamiento metacognitivo',
    cerebro: {
      Temporal_Lobe: 'Asociaciones semánticas hiperconectadas que enlazan hechos fortuitos como significativos.',
      Thalamus: 'Filtrado sensorial menos selectivo ante estímulos del entorno.',
      Amygdaloid_body: 'Alerta sostenida que no se habitúa fácilmente con la cercanía.'
    },
    sim: {
      titulo: 'En carne propia · Cuando todo parece una señal',
      medidor: 'Salencia referencial',
      pasos: [
        {
          nivel: 60,
          escena: 'Pensabas en un problema personal cuando un anuncio en la calle muestra exactamente la misma palabra y alguien tose detrás de ti.',
          pensamiento: '«Eso no fue casualidad; es un aviso directo sobre lo que va a pasar hoy.»',
          opciones: [
            { txt: 'Seguir buscando más señales ocultas en la calle toda la tarde', delta: 22, fb: 'Cuanto más buscas patrones, el cerebro resalta más coincidencias al azar y crece la tensión.' },
            { txt: 'Anotar la coincidencia como azar estadístico y volver a tu tarea concreta', delta: -20, fb: 'Anclarte en hechos verificables reduce la sobrecarga interpretativa.' }
          ]
        }
      ]
    }
  },
  {
    id: 'f60-2',
    f: 'F60.2',
    nombre: 'Trastorno de la Personalidad Antisocial',
    familia: 'grupoB',
    grupoTxt: 'Personalidad · Grupo B',
    resumen: 'Patrón persistente de desprecio y violación de los derechos ajenos, engaño instrumental e impulsividad sin remordimiento.',
    afuera: 'Encanto superficial cuando conviene, manipulación, incumplimiento crónico de normas y racionalización del daño causado.',
    adentro: 'Las reglas se ven como obstáculos para gente débil; el malestar ajeno no activa freno empático espontáneo.',
    criterios: [
      'Incumplimiento repetido de normas sociales y legales (con antecedente de trastorno de conducta antes de los 15 años).',
      'Engaño reiterado o manipulación por beneficio personal o placer.',
      'Impulsividad, irritabilidad e irresponsabilidad laboral o económica constante.',
      'Ausencia de remordimiento; indiferencia o justificación tras perjudicar a otros.'
    ],
    diferencial: 'Distinguir de conductas delictivas aisladas o asociadas solo a consumo de sustancias, y del Narcisista (que busca admiración sin necesariamente violar la ley).',
    terapia: 'Programas estructurados de control de impulsos y consecuencias claras',
    cerebro: {
      Amygdaloid_body: 'Hipoactivación ante señales de miedo o sufrimiento en el rostro de terceros.',
      Frontal_Lobe: 'Alteración en corteza ventromedial que evalúa consecuencias morales y futuras.',
      Putamen: 'Alta búsqueda de recompensa inmediata frente a baja sensibilidad al castigo.'
    },
    sim: {
      titulo: 'En carne propia · Cálculo sin freno empático',
      medidor: 'Impulso instrumental',
      pasos: [
        {
          nivel: 55,
          escena: 'Descubres un error contable de un socio confiado: puedes quedarte con el margen sin que lo note hoy, aunque eso hunda su negocio el próximo mes.',
          pensamiento: '«Si no revisa sus números, es problema suyo. En la vida gana el más rápido.»',
          opciones: [
            { txt: 'Tomar la ventaja y preparar una excusa convincente por si pregunta', delta: 25, fb: 'Ganancia inmediata a costa de quemar puentes, acumular conflictos legales y vivir en rotación constante.' },
            { txt: 'Evaluar el costo real a mediano plazo (reputación, sanción y pérdida del socio)', delta: -20, fb: 'Cuando la empatía afectiva es baja, el freno cognitivo de consecuencias a largo plazo es la vía clínica clave.' }
          ]
        }
      ]
    }
  },
  {
    id: 'f60-4',
    f: 'F60.4',
    nombre: 'Trastorno Histriónico de la Personalidad',
    familia: 'grupoB',
    grupoTxt: 'Personalidad · Grupo B',
    resumen: 'Emocionalidad intensa y búsqueda constante de ser el centro de atención para sentirse valorado y seguro.',
    afuera: 'Expresivo, dramático, seductor o entusiasta; considera relaciones recientes mucho más íntimas de lo que son.',
    adentro: 'Si la atención del grupo se desplaza a otro lado, aparece una sensación inmediata de invisibilidad y desamparo.',
    criterios: [
      'Incomodidad intensa en situaciones donde no es el centro de atención.',
      'Expresión emocional cambiante, teatral y de apariencia superficial.',
      'Uso constante del aspecto físico o el encanto para captar miradas.',
      'Alta influenciabilidad y lectura de los vínculos como más íntimos de lo real.'
    ],
    diferencial: 'En TLP (F60.3) predominan vacío crónico, ira autodestructiva y terror de ruptura; en Histriónico prima cautivar la atención sin esa desorganización.',
    terapia: 'Psicoterapia psicodinámica focal · TCC centrada en validación interna',
    cerebro: {
      Limbic_Lobe: 'Alta reactividad afectiva orientada a señales inmediatas de aprobación grupal.',
      Frontal_Lobe: 'Estilo de procesamiento global e impresionista, con menor pausa analítica.',
      Insula: 'Amplificación expresiva de estados emocionales pasajeros.'
    },
    sim: {
      titulo: 'En carne propia · Cuando se apaga el reflector',
      medidor: 'Urgencia de atención',
      pasos: [
        {
          nivel: 58,
          escena: 'En una cena todos escuchan absortos la anécdota de otra persona durante diez minutos seguidos; nadie te mira.',
          pensamiento: '«Es como si no existiera en esta mesa. Necesito contar algo más impactante ahora mismo.»',
          opciones: [
            { txt: 'Interrumpir dramatizando una crisis reciente para recuperar todas las miradas', delta: 22, fb: 'Captas la sala un minuto, pero agotas a tus amigos y nunca sientes calma estable.' },
            { txt: 'Escuchar con curiosidad genuina y notar que seguirás siendo valioso sin actuar', delta: -22, fb: 'Construyes intimidad real en vez de aplauso momentáneo.' }
          ]
        }
      ]
    }
  },
  {
    id: 'f60-7',
    f: 'F60.7',
    nombre: 'Trastorno de la Personalidad Dependiente',
    familia: 'grupoC',
    grupoTxt: 'Personalidad · Grupo C',
    resumen: 'Necesidad excesiva de que otros se ocupen de uno, con sumisión, dificultad para decidir solo y pánico a quedarse sin apoyo.',
    afuera: 'Pide consejo hasta para decisiones mínimas, nunca expresa desacuerdo y tolera tratos injustos con tal de no perder al otro.',
    adentro: 'Convicción profunda de ser incapaz de funcionar por cuenta propia en un mundo demasiado grande.',
    criterios: [
      'Dificultad para tomar decisiones cotidianas sin consejo y reaseguramiento repetido.',
      'Cede la responsabilidad de las áreas principales de su vida a otros.',
      'Dificultad para expresar desacuerdo por temor a perder apoyo o aprobación.',
      'Búsqueda urgente de otro vínculo protector apenas termina una relación estrecha.'
    ],
    diferencial: 'Ante el abandono, el TLP (F60.3) reacciona con vacío e ira intensa; el Dependiente reacciona con apaciguamiento, sumisión y búsqueda urgente de cuidado.',
    terapia: 'TCC enfocada en autoeficacia gradual y asertividad',
    cerebro: {
      Amygdaloid_body: 'Alarma de desprotección intensa ante la perspectiva de decidir en soledad.',
      Frontal_Lobe: 'Inhibición de la iniciativa autónoma delegando el juicio ejecutivo en figuras externas.',
      Limbic_Lobe: 'Alta sensibilidad a gestos de desaprobación de la figura de apego.'
    },
    sim: {
      titulo: 'En carne propia · Decidir sin red',
      medidor: 'Ansiedad de autonomía',
      pasos: [
        {
          nivel: 62,
          escena: 'Te ofrecen un horario laboral que te conviene mucho, pero a tu pareja le incomoda un poco cambiar la rutina. Debes responder hoy.',
          pensamiento: '«Si elijo lo mío se va a enfriar conmigo; y si me equivoco solo, no voy a saber manejarlo.»',
          opciones: [
            { txt: 'Rechazar la oferta de inmediato para que no se moleste', delta: 20, fb: 'Evitas tensión hoy, pero achicas tu autonomía y refuerzas la creencia de que no puedes valerte por ti mismo.' },
            { txt: 'Aceptar lo que necesitas expresando con calma el desacuerdo', delta: -24, fb: 'Compruebas que un vínculo sano resiste decisiones propias y tu autoeficacia crece.' }
          ]
        }
      ]
    }
  },
  {
    id: 'f42',
    f: 'F42',
    nombre: 'Trastorno Obsesivo-Compulsivo (TOC)',
    familia: 'ansiedad',
    grupoTxt: 'TOC y relacionados · DSM-5-TR',
    resumen: 'Pensamientos o imágenes intrusivas no deseadas (obsesiones) que empujan a realizar rituales físicos o mentales (compulsiones).',
    afuera: 'Verifica cerraduras, lava, pregunta por seguridad o se queda callado haciendo conteos y neutralizaciones mentales.',
    adentro: 'No es «gusto por el orden»: es una duda intrusiva angustiante («¿y si causé una desgracia?») que exige un ritual para callarse cinco minutos.',
    criterios: [
      'Obsesiones: pensamientos, impulsos o imágenes recurrentes, intrusivos y egodistónicos que causan gran ansiedad.',
      'Compulsiones: conductas o actos mentales repetitivos para neutralizar la obsesión o evitar un daño temido.',
      'Consume más de 1 hora al día o deteriora seriamente la vida diaria.'
    ],
    diferencial: 'En TOCP (F60.5) no hay intrusiones absurdas ni rituales mágicos, sino perfeccionismo rígido que la persona considera correcto.',
    terapia: 'EPR (Exposición con Prevención de Respuesta) — tratamiento de primera línea',
    cerebro: {
      Frontal_Lobe: 'Hiperactividad orbitofrontal que dispara señales falsas de peligro o error pendiente.',
      Limbic_Lobe: 'Cíngulo anterior bloqueado en «aún no es seguro», impidiendo sensación de cierre.',
      Putamen: 'Bucle cortico-estriado-tálamo-cortical que automatiza la compulsión.'
    },
    sim: {
      titulo: 'En carne propia · El bucle de la duda',
      medidor: 'Urgencia compulsiva',
      pasos: [
        {
          nivel: 68,
          escena: 'Cerraste la llave del gas, la miraste y saliste. En el ascensor cruza una imagen nítida: «¿Y si quedó un milímetro abierta y pasa una tragedia por tu culpa?».',
          pensamiento: '«Sé que la miré, pero no estoy 100 % seguro. Si no subo a comprobar y pasa algo, no me lo perdonaré jamás.»',
          opciones: [
            { txt: 'Subir a revisar y tomar foto a la llave para quedar tranquilo', delta: 24, fb: 'Cae la ansiedad 4 minutos, pero le enseñas al circuito orbitofrontal que la duda era peligrosa: mañana te pedirá revisar tres veces.' },
            { txt: 'Seguir tu camino tolerando la incertidumbre sin hacer el ritual (EPR)', delta: -26, fb: 'Los primeros 10 minutos incomodan, pero luego la alarma cae sola sin compulsión y el bucle pierde fuerza.' }
          ]
        }
      ]
    }
  }
];

export const TERAPIAS = [
  {
    sigla: 'TCC · COGNITIVO-CONDUCTUAL',
    nombre: 'Terapia Cognitivo-Conductual',
    enfoque: 'Identifica sesgos automáticos y cambia patrones de evitación mediante experimentos conductuales y exposición gradual.',
    codigos: 'Primera línea en F40.10 (Ansiedad Social), F41.0 (Pánico) y depresión.',
    ejemplo: 'En consulta: pasar de evitar hablar en grupo a diseñar escalones medibles semana a semana.'
  },
  {
    sigla: 'DBT · DIALÉCTICO-CONDUCTUAL',
    nombre: 'Terapia Dialéctico-Conductual',
    enfoque: 'Une validación radical con entrenamiento práctico en 4 módulos: mindfulness, tolerancia al malestar, regulación emocional y eficacia interpersonal.',
    codigos: 'Estándar de oro en F60.3 (Personalidad Límite / TLP) y desregulación intensa.',
    ejemplo: 'En consulta: usar habilidades STOP y TIPP para atravesar un pico emocional sin dañar el vínculo.'
  },
  {
    sigla: 'ESQUEMAS · JEFFREY YOUNG',
    nombre: 'Terapia de Esquemas',
    enfoque: 'Trabaja heridas tempranas profundas («abandono», «imperfección», «estándares inflexibles») y los modos defensivos que se activan en la adultez.',
    codigos: 'Alta eficacia en Personalidad: F60.81 (Narcisista), F60.6 (Evitativo), F60.7 (Dependiente) y F60.3.',
    ejemplo: 'En consulta: reconocer cuándo habla el «Crítico Punitivo» o el «Protector Distante» y fortalecer al Adulto Sano.'
  },
  {
    sigla: 'EPR · PREVENCIÓN DE RESPUESTA',
    nombre: 'Exposición con Prevención de Respuesta',
    enfoque: 'Entrena al cerebro a sostener el disparador obsesivo sin ejecutar el ritual físico ni la neutralización mental hasta que la alarma se extingue.',
    codigos: 'Primera elección específica en F42 (TOC).',
    ejemplo: 'En consulta: exponerse a la duda sin pedir reaseguramiento ni volver a verificar.'
  },
  {
    sigla: 'ACT · TERCERA GENERACIÓN',
    nombre: 'Aceptación y Compromiso (ACT)',
    enfoque: 'Reduce la lucha estéril contra pensamientos incómodos (defusión cognitiva) para dirigir la energía hacia acciones guiadas por valores.',
    codigos: 'Transdiagnóstica en ansiedad crónica, rigidez (F60.5) y rumiación.',
    ejemplo: 'En consulta: notar el pensamiento «no soy suficiente» como palabras pasajeras y aun así asistir al encuentro.'
  },
  {
    sigla: 'FOCAL · PSICODINÁMICA / MBT',
    nombre: 'Mentalización (MBT) y Psicodinámica Focal',
    enfoque: 'Entrena la capacidad de entender los estados mentales propios y ajenos sin dar por ciertas suposiciones rápidas bajo estrés.',
    codigos: 'Clave en F60.3 (TLP), F60.4 (Histriónico) y conflictos relacionales repetitivos.',
    ejemplo: 'En consulta: recuperar la curiosidad («¿qué más podría explicar su silencio?») cuando antes solo había certeza de rechazo.'
  }
];
