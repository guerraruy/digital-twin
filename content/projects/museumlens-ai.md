---
schemaVersion: 1
id: project-museumlens-ai
slug: museumlens-ai
title: MuseumLens AI
sourceLocale: en-US
stack:
  - Next.js
  - TypeScript
  - LangChain.js
  - OpenAI
  - Python
  - PostgreSQL / pgvector
provenance: Curated from the MuseumLens AI implementation, recorded retrieval experiments and launch verification. Screenshots show the public application in English.
demoUrl: https://museumlens.ruyguerra.dev
screenshots:
  - file: home.jpg
    sha256: b978a8d37949875135177627295ca74b9e0b85b6db64f2565cdb796e87034506
    alt: MuseumLens AI homepage with the discovery search and illustrated collection.
  - file: catalog.jpg
    sha256: f52adf392483a89d86afb5bf369dcf2100bc13fb98d29867ca702623b25458f0
    alt: Explore page with collection filters and a grid of photographed museum objects.
  - file: exhibitions.jpg
    sha256: 8d2b829b26bed821945a72636985cc9286304495ba78b7454ee08a4558878d9d
    alt: Exhibitions page with the personalized tour builder and curator-led tours.
architecture:
  - Smithsonian EDAN and Deutsches Museum LIDO records
  - Python curation, scoped evidence and WebP preparation
  - Versioned PostgreSQL collection and pgvector embeddings
  - Next.js catalog, multilingual interface and visitor queries
  - Exact catalog matches or separate visual and evidence retrieval
  - LangChain.js, original passages and OpenAI structured generation
  - Validated citations, object gallery and exhibition stops
claims:
  technical-architecture: implemented
  technical-data: implemented
  technical-index: implemented
  technical-retrieval: implemented
  technical-generation: implemented
  technical-evaluation: documented
  technical-exhibitions: implemented
  technical-frontend: implemented
  technical-operations: implemented
  technical-verification: documented
translations:
  it-IT:
    section.overview.title:
      sourceTextHash: f82745f8413486e55c821975f8bbd6bc25eaa22e620d4ba1d2c8c6122121e7d4
      text: Panoramica
    section.overview.markdown:
      sourceTextHash: fa858fae9443b86c72db3cc7f5ef3bc8be3457973d18e46f32b5d36e2d8c1895
      text: Un museo digitale trilingue dedicato alla storia della scienza e della tecnologia. Si possono esplorare fotografie di oggetti reali, porre domande con accesso alle fonti originali e trasformare un tema in una mostra personalizzata.
    section.problem.title:
      sourceTextHash: e31f2b93410266feb9a1c0968ebf7e9280ce1a13967fabfbf640ad7c03909561
      text: L’obiettivo
    section.problem.markdown:
      sourceTextHash: c827fe563551392746e214b8447f1ef6c051fd4e678a1612becf23a4f854c713
      text: Riunire i record dello Smithsonian e del Deutsches Museum in un’unica esperienza che preservi provenienza, diritti delle immagini e distinzione tra l’esemplare fotografato e la storia che racconta.
    section.functionality.title:
      sourceTextHash: 790f0791b326246727bee686a45a7c9554614a2c1809c07766af09b3724e53f1
      text: Cosa si può fare
    section.functionality.markdown:
      sourceTextHash: ed62f09e8209fc0c278b19a83367e5ecb1a3f803af07fb6859c4b40d6612985d
      text: |-
        - Esplorare e filtrare il catalogo illustrato in inglese, italiano o portoghese brasiliano.
        - Porre domande, leggere gli estratti originali citati e aprire i record dei musei.
        - Seguire una mostra curata o creare un itinerario personalizzato con oggetti idonei.
    section.decision.title:
      sourceTextHash: 24a04ba6cab0e48df407f0332be461b7a028d0a59afe675a9b29b433aafb43ba
      text: La scelta architetturale
    section.decision.markdown:
      sourceTextHash: 3d4703980463e0cea838ce3d5d380a6fea2b990ded887dd9a8c8b4a5a5e6fcc9
      text: Un embedding per record originale serve due flussi. La classifica degli oggetti illustrati alimenta la galleria. La ricerca delle evidenze può citare anche record senza fotografie. Python prepara la collezione offline, Next.js serve l’interfaccia e LangChain.js coordina recupero e generazione.
    section.challenge.title:
      sourceTextHash: 8455cc7082d5dc3fa86aca5b267f1d7009beb735348f7ff235e911bf407b22d5
      text: La sfida tecnica
    section.challenge.markdown:
      sourceTextHash: 0e1ed9bd6f9f16aa0a8f351610adebca9c43d84da80c56f986059ed89f5d3629
      text: Una didascalia pilota attribuiva al pacemaker storico il produttore della replica fotografata. La correzione ha associato ogni fatto in ingresso alla rispettiva entità e al suo ruolo. La selezione delle evidenze esclude anche le date ambigue di modelli e repliche e conserva quelle con un ruolo esplicito nel testo originale.
    section.technical-architecture.title:
      sourceTextHash: db9d00d515a5a9de648430fcbceee08973ba965c6f6ed026fe22cfa58cc2948f
      text: Componenti e flusso dei dati
    section.technical-architecture.markdown:
      sourceTextHash: 04e844bdead2dee2b7de43a54af5c7327390f08174507029d3a12c0a22557258
      text: |-
        MuseumLens AI è un’applicazione modulare in Next.js. Python prepara offline i dati versionati del catalogo, le immagini, le didascalie localizzate e i vettori. Un importatore separato convalida il pacchetto e lo attiva in PostgreSQL. Il catalogo e le mostre curate leggono la versione attiva. I Route Handler accettano richieste in testo libero. I servizi TypeScript integrano recupero, selezione delle evidenze, chiamate al provider, convalida e contabilizzazione.

        L’architettura documentata usa LangChain.js per comporre passaggi riutilizzabili di recupero, preparazione dei prompt e integrazione con il provider per la ricerca e le mostre personalizzate. RunnableLambda incapsula le query SQL parametrizzate per la galleria e le evidenze. Document trasporta le sezioni originali e la provenienza, e ChatPromptTemplate assembla gli estratti selezionati nel prompt per la generazione strutturata. L’adattatore condiviso fornisce punti di integrazione per embedding e generazione. La selezione dei brani, la convalida delle citazioni e l’autorizzazione della spesa rimangono nei servizi del museo.

        LangChain.js fornisce OpenAIEmbeddings, ChatOpenAI, template di prompt e composizione delle operazioni. Un adattatore SQL restituisce oggetti Document di LangChain da PostgreSQL con pgvector. L’applicazione controlla così l’idoneità della versione attiva, i filtri per istituzione e tema e il ruolo di ciascun record nella galleria o tra le fonti. Il provider genera vettori e risposte. L’applicazione seleziona i record idonei, costruisce i link alle fonti e verifica quali contenuti mostrare.
    section.technical-data.title:
      sourceTextHash: 63142235e75b0124be31d39fc03696699578207829cd008928c34dbba59f6820
      text: Normalizzazione, diritti e ambito delle entità
    section.technical-data.markdown:
      sourceTextHash: 5e81d402d6e4a6fa09827261ecb0df7d9a458cf04fd6e6edcfdc04bcc8de153c
      text: |-
        La pipeline offline riconduce i record EDAN dello Smithsonian e LIDO del Deutsches Museum a un formato comune. Conserva istituzione, identificativo, revisione, testo originale in inglese o tedesco e provenienza dei campi. La normalizzazione rimuove il markup residuo e i valori ripetuti dal testo destinato all’embedding. Le date mantengono qualificazioni e ruoli quando la fonte li documenta. Fonte, scheda localizzata e media hanno una propria provenienza. La selezione delle immagini verifica i diritti di ogni risorsa, oltre alla licenza dei metadati, controlla la decodifica e produce varianti WebP grandi e compatte.

        Il pilota del pacemaker ha evidenziato un problema di risoluzione delle entità. Il record citava Siemens-Elema nella produzione della replica e descriveva nello stesso testo il dispositivo storico. La prima didascalia assegnava al dispositivo originale il produttore della replica. La correzione ha legato ciascun fatto all’esemplare fotografato o al referente storico. I campi dall’ambito ambiguo sono stati esclusi dalla generazione della didascalia. Le otto didascalie corrette hanno superato la revisione fattuale in tutte e tre le lingue. Il testo canonico e gli hash degli embedding sono rimasti validi.
    section.technical-index.title:
      sourceTextHash: 121355599132d43010b01ad2895398dced449778aa154d8d75cddd42264b324b
      text: Identità degli embedding e attivazione della collezione
    section.technical-index.markdown:
      sourceTextHash: fcf5b7a64566eedf2e366188ad599eacbb7d232dc7941d53ea3b8cb1f79e81e1
      text: |-
        Ogni record originale normalizzato genera un vettore Float32 di 1.536 dimensioni con OpenAI text-embedding-3-large. La cache è riutilizzabile quando coincidono lo SHA-256 del testo canonico in UTF-8, il modello, la dimensione, il formato e la provenienza dell’API. Una modifica alla traduzione o alla foto può riutilizzare il vettore se l’input per l’embedding è identico. Una modifica a quell’input richiede un vettore corrispondente prima di attivare la versione indicizzata.

        La revisione immutabile della fonte conserva il testo originale e la provenienza. Ogni elemento della collezione indica la revisione esatta e distingue i record illustrati dalle sole evidenze. I record illustrati richiedono tre schede localizzate e media verificati. Importazione e attivazione sono operazioni separate. L’attivazione aggiorna il puntatore alla versione attiva dopo le verifiche. Per ripristinare una versione conservata servono anche i media corrispondenti. Il pacchetto di lancio documentato conteneva 4.984 oggetti illustrati, 503 record complementari, 14.952 schede localizzate e 5.487 vettori esistenti.
    section.technical-retrieval.title:
      sourceTextHash: 70947cccdaa05c9b94158ada91347834f8904837a21101f22c3311d694d645c9
      text: Instradamento e due percorsi di ricerca
    section.technical-retrieval.markdown:
      sourceTextHash: 718de3cf65baa62b64ba0ff8d2102168f5e46a7e87037d775a77d63e31076e79
      text: |-
        Identificativi riconosciuti e corrispondenze forti di catalogo possono risolvere la ricerca senza chiamate al provider. La navigazione e le ricerche nel solo catalogo funzionano anche senza IA a pagamento. Quando serve la ricerca semantica, il sistema calcola un embedding della richiesta e usa la similarità coseno esatta in pgvector. La ricerca visiva è circoscritta agli oggetti illustrati e ai filtri applicabili. Per le domande esplicative il sistema recupera anche fonti originali, comprese quelle complementari. Una ricerca di oggetti può concludersi dopo il recupero visivo.

        Il server consulta prima il catalogo attivo con i filtri selezionati. La modalità solo catalogo, una ricerca vuota dopo la normalizzazione, una corrispondenza esatta dell’intero input o un input con la forma di un identificativo di inventario seguono il percorso del catalogo. Una ricerca con la forma di un identificativo rimane in questo percorso anche quando non trova risultati. Per le richieste rimanenti, regole deterministiche riconoscono le richieste di oggetti, come “mostrami”, e segnali esplicativi come il punto interrogativo, “come”, “perché” e “confronta”, con equivalenti nelle tre lingue. Una richiesta breve di un massimo di tre parole priva di questi segnali usa i risultati del catalogo se presenti e passa al recupero visivo semantico se la ricerca nel catalogo è vuota. Descrizioni più lunghe prive di questi segnali passano al recupero visivo. Negli esempi documentati, l’identificativo del Wright Flyer è rimasto nel catalogo, la ricerca di computer a memoria magnetica ha usato il recupero semantico e un confronto tra dispositivi telegrafici ha recuperato anche gli estratti per la generazione.

        Dopo il ranking dei record interi, il sistema usa termini della ricerca, titoli e metadati per selezionare estratti originali entro il limite di contesto. Può includere estratti più brevi di epoche diverse quando le fonti permettono una cronologia. Ogni evidenza rimanda a un record e al suo estratto originale. La galleria parte dai risultati illustrati e applica separatamente le esclusioni per ambito. Una spiegazione valida priva di schede selezionate dal modello conserva così gli oggetti utili. Se la risposta è fuori tema, la galleria dei risultati viene svuotata.
    section.technical-generation.title:
      sourceTextHash: 091271c9e1b8522262573866d82d5451e2da215433f74fef73b04c4245ad5af4
      text: Generazione con LangChain, citazioni e risultati parziali
    section.technical-generation.markdown:
      sourceTextHash: cc90c0b61084235ef9496bc7803841a3e7fe159e85a606d5231e5ffb313b7528
      text: |-
        LangChain.js compone i prompt con gli estratti originali e richiede a GPT-6 Luna una risposta conforme a un JSON Schema rigoroso attraverso la Responses API. Il provider usa archiviazione disattivata, un tempo limite e nessun nuovo tentativo automatico. La pagina mostra lo stato di caricamento mentre il server attende la risposta completa da convalidare.

        L’identificativo esatto nell’API OpenAI è `gpt-6-luna` per la generazione di risposte e mostre. I vettori delle richieste usano `text-embedding-3-large` con 1.536 dimensioni. L’adattatore usa la Responses API con output strutturato rigoroso, servizio Standard e ragionamento disattivato. Il pilota di sviluppo documentato ha completato richieste con entrambi gli identificativi configurati.

        Lo schema vincola le schede della galleria o della mostra a identificativi idonei. L’applicazione confronta i riferimenti con gli estratti forniti e verifica i token relativi alle date. Costruisce poi la citazione a partire dal record e dall’estratto conservati. I dettagli mostrano testo originale, lingua, crediti e link al catalogo di origine. Le affermazioni valide possono formare una risposta parziale se un’altra viene respinta. Ambiguità, evidenza insufficiente, richieste fuori tema e indisponibilità hanno stati distinti. I controlli strutturali verificano riferimenti e date. Per valutare l’interpretazione storica occorre leggere la fonte.
    section.technical-evaluation.title:
      sourceTextHash: 92b26d852221596c2a56d2775da34d9138ae1923900e53108b0ad1d22a3051bf
      text: Esperimenti di ricerca e alternative
    section.technical-evaluation.markdown:
      sourceTextHash: 20d9dd7230f8e75ea23889ca406afa9f20764eda14c460218237ac33748d76e7
      text: |-
        La valutazione documentata ha confrontato i modelli small e large di OpenAI a 512 e 1.536 dimensioni, con similarità coseno esatta, BM25, reciprocal rank fusion e segmentazione selettiva. Il campione comprendeva 2.000 oggetti illustrati e 700 record complementari. Il primo confronto sugli oggetti illustrati usava 69 richieste con obiettivi noti in inglese, italiano e portoghese brasiliano. Il modello large a 1.536 dimensioni ha trovato un obiettivo noto tra i primi cinque risultati in 67 casi su 69 e ha ottenuto un MRR@10 di 0,885. La variante large a 512 dimensioni ha eguagliato Hit@5 usando un terzo dello spazio grezzo dei vettori, con MRR@10 di 0,856. La differenza stimata è soggetta a una rilevante incertezza campionaria.

        Il criterio di selezione documentato ammetteva una perdita di 0,025 in MRR@10 per preferire il vettore più piccolo. A 512 dimensioni la perdita osservata è stata di 0,029, superiore alla soglia. La variante a 1.536 dimensioni ha guadagnato 0,047 in MRR@10 sia in italiano sia in portoghese brasiliano. I 2.000 vettori grezzi occupavano 12,29 MB a 1.536 dimensioni e 4,10 MB a 512. A parità di testo il costo dell’API era lo stesso. La decisione ha mantenuto 512 dimensioni come alternativa qualora lo spazio diventasse un vincolo.

        La fusione testata ha ottenuto un MRR@10 di 0,728. Le corrispondenze esatte per identificativi e modelli restavano utili per consultare il catalogo. La segmentazione selettiva ha aggiunto 573 vettori e ridotto dal 90,6% all’84,8% la copertura degli aspetti attesi negli estratti esaminati. In una ricerca sui microscopi entrambe le strategie hanno trovato l’oggetto corretto, ma il segmento vincente ha perso il confronto ottico presente altrove nel record. I risultati hanno orientato il ranking dei record interi, la selezione degli estratti al momento della ricerca e la separazione tra galleria ed evidenze. I giudizi di rilevanza erano parziali, specifici del dominio e verificati da una sola persona.
    section.technical-exhibitions.title:
      sourceTextHash: 57717e14cdaa88f2005f393563bdf9f03bc1aed5e8da0f96ec198c9caeb47ac5
      text: Creazione e recupero di una mostra personalizzata
    section.technical-exhibitions.markdown:
      sourceTextHash: 2db6e6bff714497e41589f1469e06313151f6afffb17d73c85134dcf40562616
      text: |-
        Il passaggio dalla ricerca alla creazione di una mostra trasferisce tema, filtri e candidati illustrati. Il server ricostruisce l’idoneità rispetto alla versione attiva e può riutilizzare l’embedding della richiesta. Il prompt usa estratti originali idonei e lo schema propone solo gli oggetti con evidenze nel contesto finale. La risposta può contenere tappe ordinate, transizioni esplicative e citazioni. La convalida controlla ammissibilità, unicità delle tappe, collegamenti e riferimenti.

        Una bozza di astronomia respinta ha portato a un meccanismo di recupero. Se una tappa o un collegamento fallisce, il validatore può conservare la sequenza continua più lunga con almeno due tappe valide e collegamenti supportati, introducendola in termini neutri. In assenza di una sequenza valida, l’interfaccia mostra uno stato localizzato e gli oggetti idonei disponibili. Una visita salvata usa un identificativo opaco legato alla versione. Cambiando lingua si può riutilizzare una narrazione salvata oppure mostrare gli stessi oggetti con didascalie localizzate. Generare una nuova narrazione richiede un’azione esplicita.
    section.technical-frontend.title:
      sourceTextHash: 2902546830d359da31e3111b2679b3038c8df086a9a8b8b2d1b5eda6b873f478
      text: Frontend e presentazione multilingue
    section.technical-frontend.markdown:
      sourceTextHash: e417cf1040fdd1719df3a58f423768bc072fccd69c434f94d76b094ea4fab6b7
      text: |-
        MuseumLens AI usa l’App Router di Next.js per generare le pagine del catalogo, le schede degli oggetti e le mostre curate a partire dai dati del server. I componenti React lato client gestiscono la ricerca, le transizioni tra filtri, le preferenze, le sezioni espandibili, la galleria fotografica e l’avanzamento della visita. La lingua originale della fonte è indipendente dalla lingua dell’interfaccia. Le schede in inglese, italiano e portoghese brasiliano condividono l’identità del record e i riferimenti originali.

        Le fotografie usano varianti responsive e conservano l’inquadratura originale. Durante la verifica, risultati illustrati utili potevano sparire quando la generazione non selezionava schede. Le catture a pagina intera mostravano talvolta foto ancora da caricare. La galleria ha quindi iniziato a usare direttamente la classifica visiva. Le gallerie con un numero limitato di risultati richiedono subito le foto e gestiscono gli errori delle varianti. Il pannello tecnico facoltativo mostra tempi disponibili, modello, consumo di token, citazioni e uso della cache.
    section.technical-operations.title:
      sourceTextHash: 3a26deb5168a0ef4843a061ab5c1ed876ebab9e1243bd4805536863aa11dc28d
      text: Privacy, costi e rilascio
    section.technical-operations.markdown:
      sourceTextHash: 4d70723168b4876534a4658109167d459dad8386a347d11ecce3376c3d8770a0
      text: |-
        Il testo libero viaggia in richieste POST con JSON e risposte HTTP senza cache. Le cache interne per risultati e vettori usano identificativi derivati con chiave. Le ricerche e le mostre possono riusare i vettori compatibili. In produzione, l’accesso alle chiamate a pagamento usa ammissione anonima firmata, quote per visitatore, limiti di spesa cumulativi e un limite globale alla concorrenza. I risultati compatibili possono restare disponibili dalla cache mentre le nuove chiamate a pagamento sono sospese.

        Prima della chiamata un registro transazionale prenota un importo massimo e protegge le acquisizioni concorrenti con un blocco temporaneo. Il consumo dichiarato dal provider chiude la prenotazione, anche per gli output non validi ma addebitati. Gli esiti incerti lasciano la prenotazione in sospeso fino alla riconciliazione, evitando nuove chiamate prive di contabilizzazione. Preparazione della collezione e traffico dei visitatori hanno contabilità separate. Il deployment usa Vercel, un pool di lettura PostgreSQL su Neon e un progetto pubblico separato per le immagini. Migrazioni e importazioni usano ruoli limitati fuori dalle richieste. Lo staging è protetto e la promozione è controllata.
    section.technical-verification.title:
      sourceTextHash: 959ba32ad8cff2c58520c55b7721ca1c332525f7aa11fefe9f9dd9a15f8bcba0
      text: Verifica e limiti noti
    section.technical-verification.markdown:
      sourceTextHash: 8d4d54f1d5fb08e56621701211cec3ec09ec86aa32e8c0a9e1c66275f9d03377
      text: |-
        Il progetto documenta test d’integrazione su un database temporaneo con adattatori LangChain reali e risposte simulate del provider. I test coprono instradamento, filtri, citazioni, astensione, riuso della cache, richieste duplicate e spesa. Piloti locali con il provider hanno verificato separatamente il supporto delle fonti originali alle affermazioni nelle tre lingue. Il registro del lancio descrive una risposta sui telegrafi seguita da una visita personalizzata di tre tappe che ha riusato l’embedding. La ripetizione non ha generato ulteriori chiamate al provider. Le osservazioni riguardano gli scenari verificati.

        La collezione e gli estratti selezionati delimitano le risposte possibili. In un caso storico il sistema ha chiesto al visitatore di scegliere tra due oggetti del museo chiamati Columbia. Una domanda sui costi di produzione ha ricevuto una risposta di evidenza insufficiente. Ricerche multilingue indipendenti e misurazioni in hosting a caldo e a freddo aiuterebbero a orientare le decisioni sulla scalabilità. L’indicizzazione approssimata e il reranking sono stati rinviati. La similarità coseno esatta resta la soluzione di riferimento finché soddisfa la domanda osservata.
    architecture.0:
      sourceTextHash: e6c35840db1eeaeb087c372295733ee50d8685f2709cb8c0cc251577848c562d
      text: Record EDAN dello Smithsonian e LIDO del Deutsches Museum
    architecture.1:
      sourceTextHash: e735a30698c1652d1cb804da1709f0b5c1091b077f41749a05085b147f04b376
      text: Curatela in Python, evidenze per entità e immagini WebP
    architecture.2:
      sourceTextHash: a9bdb86262c6dd6dad36f4bc8b88cd3920236aed85414a674067642d77798275
      text: Collezione versionata in PostgreSQL ed embedding in pgvector
    architecture.3:
      sourceTextHash: dc537c91ca936e288a50a8c1b430d511451c859c7557a2d8e0e129016bf09a43
      text: Catalogo e ricerche nell’interfaccia multilingue in Next.js
    architecture.4:
      sourceTextHash: 020a9d704c090d6e9ea6479d7a0e9296dab2d6a4e427bc0209ec14a956dc6285
      text: Ricerca esatta o recupero separato di oggetti e fonti
    architecture.5:
      sourceTextHash: 761f4af40168ecbb8553830a215269799bd8772ef485d83e8ba88671a8356431
      text: LangChain.js, estratti originali e generazione strutturata con OpenAI
    architecture.6:
      sourceTextHash: 6674433989f447ef9d04e22f1b24aab34d96baafa06918b3d3f2e9cac7f9549b
      text: Citazioni convalidate, galleria e tappe della mostra
    screenshot.home.jpg:
      sourceTextHash: 679124fc20a653d02e9f5e8845d55d2a0e602e970f090a41ca666876d70c97a7
      text: Homepage di MuseumLens AI con la ricerca e la collezione illustrata.
    screenshot.catalog.jpg:
      sourceTextHash: 51534b18a66d16f7ea1a99f9f24ab3f6ce75f146dc1af79ca0393434ad72263b
      text: Pagina di esplorazione con i filtri e la galleria fotografica degli oggetti.
    screenshot.exhibitions.jpg:
      sourceTextHash: d7ef94134107a56a5ccf338beb35efd35f69587d63acba02fa15fff5ad9f5048
      text: Pagina delle mostre con lo strumento per creare una visita personalizzata e i percorsi curati.
    provenance:
      sourceTextHash: f514c3d948c6e58662a04366bbea77d09887c0da45253ff7157f52fc92cd81fc
      text: Scheda basata dell’implementazione di MuseumLens AI, degli esperimenti di ricerca e delle verifiche del lancio. Le schermate mostrano l’applicazione pubblica in inglese.
  pt-BR:
    section.overview.title:
      sourceTextHash: f82745f8413486e55c821975f8bbd6bc25eaa22e620d4ba1d2c8c6122121e7d4
      text: Visão geral
    section.overview.markdown:
      sourceTextHash: fa858fae9443b86c72db3cc7f5ef3bc8be3457973d18e46f32b5d36e2d8c1895
      text: Um museu digital trilíngue sobre a história da ciência e da tecnologia. Explore fotografias de objetos reais, faça perguntas com acesso às fontes originais e transforme um tema em uma exposição personalizada.
    section.problem.title:
      sourceTextHash: e31f2b93410266feb9a1c0968ebf7e9280ce1a13967fabfbf640ad7c03909561
      text: O objetivo
    section.problem.markdown:
      sourceTextHash: c827fe563551392746e214b8447f1ef6c051fd4e678a1612becf23a4f854c713
      text: Reunir registros do Smithsonian e do Deutsches Museum em uma experiência que preserve a proveniência, os direitos das imagens e a distinção entre o objeto fotografado e a história que ele ilustra.
    section.functionality.title:
      sourceTextHash: 790f0791b326246727bee686a45a7c9554614a2c1809c07766af09b3724e53f1
      text: O que o visitante pode fazer
    section.functionality.markdown:
      sourceTextHash: ed62f09e8209fc0c278b19a83367e5ecb1a3f803af07fb6859c4b40d6612985d
      text: |-
        - Navegar e filtrar o catálogo ilustrado em inglês, italiano ou português brasileiro.
        - Fazer perguntas, ler os trechos originais citados e abrir os registros dos museus.
        - Percorrer exposições com curadoria ou montar um roteiro personalizado com objetos elegíveis.
    section.decision.title:
      sourceTextHash: 24a04ba6cab0e48df407f0332be461b7a028d0a59afe675a9b29b433aafb43ba
      text: A escolha arquitetural
    section.decision.markdown:
      sourceTextHash: 3d4703980463e0cea838ce3d5d380a6fea2b990ded887dd9a8c8b4a5a5e6fcc9
      text: Um embedding por registro original atende a dois fluxos. O ranking de objetos ilustrados alimenta a galeria, enquanto a busca de evidências também pode citar registros sem fotografia. Python prepara a coleção offline, Next.js serve a interface e LangChain.js coordena recuperação e geração.
    section.challenge.title:
      sourceTextHash: 8455cc7082d5dc3fa86aca5b267f1d7009beb735348f7ff235e911bf407b22d5
      text: O desafio técnico
    section.challenge.markdown:
      sourceTextHash: 0e1ed9bd6f9f16aa0a8f351610adebca9c43d84da80c56f986059ed89f5d3629
      text: Uma legenda piloto atribuiu ao implante histórico o fabricante da réplica de marca-passo fotografada. A correção vinculou os fatos de entrada à entidade e ao papel correspondentes. A seleção de evidências também omite datas ambíguas de modelos e réplicas e preserva datas cujo papel está explícito no texto original.
    section.technical-architecture.title:
      sourceTextHash: db9d00d515a5a9de648430fcbceee08973ba965c6f6ed026fe22cfa58cc2948f
      text: Componentes e fluxo de dados
    section.technical-architecture.markdown:
      sourceTextHash: 04e844bdead2dee2b7de43a54af5c7327390f08174507029d3a12c0a22557258
      text: |-
        O MuseumLens AI é uma aplicação modular em Next.js. Python prepara offline os dados versionados do catálogo, as imagens, as legendas localizadas e os vetores. Um importador separado valida o pacote e o ativa no PostgreSQL. Em execução, o catálogo e as exposições com curadoria leem a versão ativa. Os Route Handlers recebem consultas em texto livre. Serviços em TypeScript integram recuperação, seleção de evidências, chamadas ao provedor, validação e contabilização.

        A arquitetura documentada usa LangChain.js para compor etapas reutilizáveis de recuperação, preparação de prompts e integração com o provedor na descoberta e nas exposições personalizadas. RunnableLambda encapsula as consultas SQL parametrizadas da galeria e das evidências. Document transporta as seções originais e a proveniência, e ChatPromptTemplate monta o prompt com os trechos selecionados para a geração estruturada. O adaptador compartilhado fornece pontos de integração para embeddings e geração. A seleção de trechos, a validação de citações e a autorização de gastos ficam nos serviços do museu.

        LangChain.js fornece OpenAIEmbeddings, ChatOpenAI, templates de prompt e composição de operações. Um adaptador SQL específico retorna objetos Document do LangChain a partir do PostgreSQL com pgvector. Assim, a aplicação controla a elegibilidade da versão, os filtros por instituição e tema e a função de cada registro na galeria ou na base de evidências. O provedor gera vetores e respostas. A aplicação seleciona os registros elegíveis, monta os links das fontes e valida o que pode exibir.
    section.technical-data.title:
      sourceTextHash: 63142235e75b0124be31d39fc03696699578207829cd008928c34dbba59f6820
      text: Normalização, direitos e escopo das entidades
    section.technical-data.markdown:
      sourceTextHash: 5e81d402d6e4a6fa09827261ecb0df7d9a458cf04fd6e6edcfdc04bcc8de153c
      text: |-
        A preparação offline reúne registros EDAN do Smithsonian e LIDO do Deutsches Museum em um formato comum e preserva a instituição, o identificador, a versão, o texto original em inglês ou alemão e a proveniência dos campos. A normalização remove marcação residual e valores repetidos do texto de embedding. Datas mantêm qualificadores e papéis quando a fonte os sustenta. Fonte, apresentação localizada e mídia têm proveniência própria. A seleção das fotos verifica os direitos de cada recurso, além da licença dos metadados, testa a decodificação e produz variantes WebP grandes e compactas.

        O piloto do marca-passo revelou um problema de resolução de entidades. O registro citava a Siemens-Elema na produção da réplica e descrevia o implante original no mesmo texto. A primeira legenda atribuiu ao original o fabricante da réplica. A correção vinculou cada fato à peça fotografada ou ao referente histórico. Campos de escopo ambíguo ficaram fora da entrada da legenda. As oito legendas corrigidas passaram pela revisão factual nos três idiomas. O texto canônico e os hashes de embedding permaneceram válidos.
    section.technical-index.title:
      sourceTextHash: 121355599132d43010b01ad2895398dced449778aa154d8d75cddd42264b324b
      text: Identidade dos embeddings e ativação da coleção
    section.technical-index.markdown:
      sourceTextHash: fcf5b7a64566eedf2e366188ad599eacbb7d232dc7941d53ea3b8cb1f79e81e1
      text: |-
        Cada registro original normalizado gera um vetor Float32 de 1.536 dimensões com OpenAI text-embedding-3-large. O cache é reutilizável quando o SHA-256 do texto canônico em UTF-8 coincide e o modelo, a dimensão, o formato e a origem da API são compatíveis. Uma alteração na tradução ou na foto pode reaproveitar o vetor se a entrada de embedding for idêntica. Uma alteração nessa entrada exige um vetor correspondente antes de ativar a versão indexada.

        A versão imutável da fonte guarda o texto original e a proveniência. Cada item da coleção referencia a versão exata do registro e indica se é ilustrado ou destinado apenas a evidências. Itens ilustrados exigem três apresentações localizadas e mídia verificada. Importação e ativação são operações distintas. A ativação troca o ponteiro da versão ativa após as verificações. Restaurar uma versão retida também depende da disponibilidade de sua mídia. O pacote de lançamento documentado reunia 4.984 objetos ilustrados, 503 registros complementares, 14.952 apresentações localizadas e 5.487 vetores existentes.
    section.technical-retrieval.title:
      sourceTextHash: 70947cccdaa05c9b94158ada91347834f8904837a21101f22c3311d694d645c9
      text: Roteamento e dois fluxos de recuperação
    section.technical-retrieval.markdown:
      sourceTextHash: 718de3cf65baa62b64ba0ff8d2102168f5e46a7e87037d775a77d63e31076e79
      text: |-
        Identificadores reconhecidos e correspondências fortes do catálogo podem resolver a consulta sem chamar o provedor. A navegação e a busca exclusiva no catálogo também funcionam sem IA paga. Quando a consulta pede descoberta semântica, a aplicação gera um embedding e usa similaridade de cosseno exata no pgvector. A busca visual se limita a registros ilustrados e aos filtros aplicáveis. Perguntas explicativas também recuperam evidência original, inclusive registros complementares. Uma busca por objetos pode terminar após a recuperação visual.

        O servidor consulta primeiro o catálogo ativo com os filtros selecionados. O modo exclusivo de catálogo, uma busca vazia após normalização, uma correspondência exata da entrada inteira ou uma entrada com formato de identificador de inventário seguem pelo catálogo. Consultas com formato de identificador permanecem nesse fluxo mesmo sem resultado. Para as demais, regras determinísticas reconhecem pedidos de objetos, como “mostre”, e sinais explicativos, como ponto de interrogação, “como”, “por que” e “compare”, com equivalentes nos três idiomas. Uma consulta curta de até três palavras, sem esses sinais, usa os resultados do catálogo quando existirem e segue para a busca visual semântica quando a busca de catálogo estiver vazia. Descrições mais longas sem esses sinais seguem para a busca visual. Nos exemplos documentados, o identificador do Wright Flyer ficou no catálogo, a busca por computadores com memória magnética usou recuperação semântica e uma comparação entre dispositivos telegráficos também recuperou trechos para geração.

        Após o ranking de registros completos, a seleção usa termos da pergunta, títulos e metadados para reunir trechos originais dentro do limite de contexto. Pode incluir passagens curtas de períodos diferentes quando as fontes sustentam uma cronologia. Cada evidência aponta para um registro e trecho original. A galeria parte dos resultados ilustrados e aplica separadamente as exclusões de escopo. Assim, uma explicação válida sem cartões selecionados pelo modelo preserva os itens visuais úteis. Uma resposta fora do escopo limpa a galeria relacionada.
    section.technical-generation.title:
      sourceTextHash: 091271c9e1b8522262573866d82d5451e2da215433f74fef73b04c4245ad5af4
      text: Geração com LangChain, citações e respostas parciais
    section.technical-generation.markdown:
      sourceTextHash: cc90c0b61084235ef9496bc7803841a3e7fe159e85a606d5231e5ffb313b7528
      text: |-
        LangChain.js monta os prompts com os trechos originais selecionados e solicita ao GPT-6 Luna uma resposta com JSON Schema estrito via Responses API. O provedor usa armazenamento desativado, tempo limitado e nenhuma repetição automática. A interface indica o carregamento enquanto o servidor aguarda a resposta completa para validar.

        O identificador exato do modelo na API da OpenAI é `gpt-6-luna` para gerar respostas e exposições. Os vetores de consulta usam `text-embedding-3-large` com 1.536 dimensões. O adaptador usa a Responses API com saída estruturada estrita, serviço Standard e esforço de raciocínio desativado. O piloto de desenvolvimento documentado concluiu chamadas com os dois identificadores configurados.

        O schema restringe candidatos da galeria ou exposição a identificadores elegíveis. A aplicação confere as referências das afirmações diante dos trechos fornecidos e valida tokens de datas. Depois, resolve a citação exibida pelo registro e pelo trecho armazenado. Os detalhes apresentam texto original, idioma, créditos e link para o catálogo de origem. Afirmações válidas podem compor uma resposta parcial se outra falhar. Há estados distintos para ambiguidade, falta de evidência, consulta fora do escopo e indisponibilidade. A checagem estrutural verifica referências e datas. A interpretação histórica requer leitura humana do trecho.
    section.technical-evaluation.title:
      sourceTextHash: 92b26d852221596c2a56d2775da34d9138ae1923900e53108b0ad1d22a3051bf
      text: Experimentos de recuperação e alternativas
    section.technical-evaluation.markdown:
      sourceTextHash: 20d9dd7230f8e75ea23889ca406afa9f20764eda14c460218237ac33748d76e7
      text: |-
        A avaliação registrada comparou os modelos small e large da OpenAI em 512 e 1.536 dimensões, com cosseno exato, BM25, reciprocal rank fusion e segmentação seletiva. A amostra continha 2.000 objetos ilustrados e 700 registros complementares. A comparação inicial de objetos ilustrados usou 69 consultas com alvos conhecidos em inglês, italiano e português brasileiro. O modelo large de 1.536 dimensões encontrou alvos no top 5 em 67 de 69 consultas e obteve MRR@10 de 0,885. A versão large de 512 dimensões igualou o Hit@5 usando um terço do espaço bruto dos vetores e obteve MRR@10 de 0,856. A diferença estimada tem incerteza amostral relevante.

        A regra de seleção documentada aceitava uma perda de até 0,025 em MRR@10 para preferir o vetor menor. Com 512 dimensões, a perda observada foi de 0,029, acima desse limite. A opção de 1.536 dimensões ganhou 0,047 em MRR@10 tanto em italiano quanto em português brasileiro. Os 2.000 vetores brutos ocupavam 12,29 MB em 1.536 dimensões e 4,10 MB em 512. A cobrança da API era igual para o mesmo texto. A decisão manteve 512 dimensões como alternativa caso o armazenamento se torne uma restrição.

        A fusão testada obteve MRR@10 de 0,728. A busca exata por identificadores e modelos continuou útil para consultar o catálogo. A segmentação seletiva adicionou 573 vetores e reduziu a cobertura dos aspectos esperados nos trechos inspecionados de 90,6% para 84,8%. Em uma consulta sobre microscópios, os dois métodos retornaram o objeto correto, mas o trecho vencedor perdeu a comparação óptica descrita em outra parte do registro. Os resultados orientaram o ranking de registros completos, a seleção de trechos na consulta e a separação de galeria e evidências. A referência de relevância era parcial, específica do domínio e revisada por uma pessoa.
    section.technical-exhibitions.title:
      sourceTextHash: 57717e14cdaa88f2005f393563bdf9f03bc1aed5e8da0f96ec198c9caeb47ac5
      text: Montagem e recuperação de exposições personalizadas
    section.technical-exhibitions.markdown:
      sourceTextHash: 2db6e6bff714497e41589f1469e06313151f6afffb17d73c85134dcf40562616
      text: |-
        A transição da exploração para o criador de exposições leva tema, filtros e candidatos ilustrados. O servidor recompõe a elegibilidade a partir da versão ativa e pode reutilizar o vetor da consulta. O prompt usa trechos originais elegíveis e o schema oferece somente objetos com evidência no contexto final. A resposta pode trazer etapas ordenadas, transições explicativas e citações. A validação verifica pertinência, unicidade das etapas, conexões e referências.

        Uma resposta rejeitada sobre astronomia motivou um mecanismo de recuperação. Se uma etapa ou conexão falhar, o validador pode preservar a sequência contínua mais longa com pelo menos duas etapas válidas e conexões sustentadas, com uma introdução neutra. Se nenhuma sequência sobreviver, a interface exibe um estado localizado e os objetos elegíveis disponíveis. A visita salva tem um identificador opaco vinculado à versão. Trocar de idioma pode reutilizar uma narrativa salva ou manter os mesmos objetos com legendas localizadas. Gerar outra narrativa exige uma ação explícita.
    section.technical-frontend.title:
      sourceTextHash: 2902546830d359da31e3111b2679b3038c8df086a9a8b8b2d1b5eda6b873f478
      text: Frontend e apresentação multilíngue
    section.technical-frontend.markdown:
      sourceTextHash: e417cf1040fdd1719df3a58f423768bc072fccd69c434f94d76b094ea4fab6b7
      text: |-
        O MuseumLens AI usa o App Router do Next.js para renderizar o catálogo, os detalhes dos objetos e as exposições com curadoria a partir de dados do servidor. Componentes React no cliente cuidam da busca, das transições entre filtros, das preferências, das seções expansíveis, da galeria de fotos e do progresso da visita. O idioma original da fonte é independente do idioma da interface. As apresentações em inglês, italiano e português brasileiro compartilham a identidade do registro e as referências originais.

        As fotografias usam variantes responsivas e preservam o enquadramento original. Durante a aceitação, resultados ilustrados úteis podiam desaparecer quando a geração não selecionava cartões. Capturas de página inteira às vezes mostravam fotos ainda não carregadas. A galeria passou a partir diretamente do ranking visual. Galerias com número limitado de resultados solicitam as fotos de imediato e tratam falhas nas variantes. O painel técnico opcional mostra tempos disponíveis, modelo, tokens, citações e indicação de cache.
    section.technical-operations.title:
      sourceTextHash: 3a26deb5168a0ef4843a061ab5c1ed876ebab9e1243bd4805536863aa11dc28d
      text: Privacidade, custos e implantação
    section.technical-operations.markdown:
      sourceTextHash: 4d70723168b4876534a4658109167d459dad8386a347d11ecce3376c3d8770a0
      text: |-
        Consultas em texto livre usam POST com JSON e respostas HTTP sem cache. Os caches internos de resultados e vetores usam identificadores derivados com chave. Vetores compatíveis de consultas podem ser reaproveitados entre descoberta e exposições. O acesso pago em produção usa admissão anônima assinada, cotas por visitante, limites acumulados e um limite global de concorrência. Resultados compatíveis podem continuar disponíveis pelo cache durante pausas nas chamadas pagas.

        Antes da chamada, um registro transacional reserva um valor máximo e protege aquisições concorrentes por um bloqueio temporário. O uso informado pelo provedor liquida a reserva, inclusive para saídas inválidas cobradas. Resultados incertos mantêm a reserva até a conciliação, o que evita repetições sem contabilização. A preparação da coleção usa contabilização separada do tráfego de visitantes. A aplicação roda na Vercel, lê o PostgreSQL do Neon por pool e usa um projeto público separado para imagens. Migrações e importações usam funções restritas fora das requisições. A homologação é protegida e a promoção é controlada.
    section.technical-verification.title:
      sourceTextHash: 959ba32ad8cff2c58520c55b7721ca1c332525f7aa11fefe9f9dd9a15f8bcba0
      text: Verificação e limites conhecidos
    section.technical-verification.markdown:
      sourceTextHash: 8d4d54f1d5fb08e56621701211cec3ec09ec86aa32e8c0a9e1c66275f9d03377
      text: |-
        O projeto registra testes de integração em banco descartável com adaptadores LangChain reais e respostas simuladas do provedor. Eles cobrem roteamento, filtros, citações, abstenção, cache, concorrência de solicitações idênticas e custos. Pilotos locais com o provedor verificaram separadamente o apoio das fontes originais às afirmações nos três idiomas. O registro de lançamento relata uma explicação sobre telégrafos seguida de uma exposição personalizada de três etapas que reutilizou o embedding. A repetição não acrescentou chamadas ao provedor. As observações se referem aos cenários exercitados.

        A coleção e os trechos selecionados limitam o que a aplicação pode responder. Em um caso histórico, ela pediu ao visitante que escolhesse entre dois objetos do museu chamados Columbia. Uma pergunta sobre custo de fabricação recebeu uma indicação de evidência insuficiente. Consultas multilíngues independentes e medições hospedadas com banco quente e frio ajudariam a orientar decisões de escala. Índices aproximados e reranking foram adiados. O ranking exato por cosseno segue como referência enquanto atende à demanda observada.
    architecture.0:
      sourceTextHash: e6c35840db1eeaeb087c372295733ee50d8685f2709cb8c0cc251577848c562d
      text: Registros EDAN do Smithsonian e LIDO do Deutsches Museum
    architecture.1:
      sourceTextHash: e735a30698c1652d1cb804da1709f0b5c1091b077f41749a05085b147f04b376
      text: Curadoria em Python, evidências por entidade e imagens WebP
    architecture.2:
      sourceTextHash: a9bdb86262c6dd6dad36f4bc8b88cd3920236aed85414a674067642d77798275
      text: Coleção versionada em PostgreSQL e embeddings no pgvector
    architecture.3:
      sourceTextHash: dc537c91ca936e288a50a8c1b430d511451c859c7557a2d8e0e129016bf09a43
      text: Catálogo e consultas na interface multilíngue em Next.js
    architecture.4:
      sourceTextHash: 020a9d704c090d6e9ea6479d7a0e9296dab2d6a4e427bc0209ec14a956dc6285
      text: Busca exata ou recuperação separada de imagens e evidências
    architecture.5:
      sourceTextHash: 761f4af40168ecbb8553830a215269799bd8772ef485d83e8ba88671a8356431
      text: LangChain.js, trechos originais e geração estruturada com OpenAI
    architecture.6:
      sourceTextHash: 6674433989f447ef9d04e22f1b24aab34d96baafa06918b3d3f2e9cac7f9549b
      text: Citações validadas, galeria de objetos e etapas da exposição
    screenshot.home.jpg:
      sourceTextHash: 679124fc20a653d02e9f5e8845d55d2a0e602e970f090a41ca666876d70c97a7
      text: Homepage do MuseumLens AI com busca e coleção ilustrada.
    screenshot.catalog.jpg:
      sourceTextHash: 51534b18a66d16f7ea1a99f9f24ab3f6ce75f146dc1af79ca0393434ad72263b
      text: Página de exploração com filtros e galeria de fotos de objetos do acervo.
    screenshot.exhibitions.jpg:
      sourceTextHash: d7ef94134107a56a5ccf338beb35efd35f69587d63acba02fa15fff5ad9f5048
      text: Página de exposições com o criador de roteiro personalizado e as visitas com curadoria.
    provenance:
      sourceTextHash: f514c3d948c6e58662a04366bbea77d09887c0da45253ff7157f52fc92cd81fc
      text: Elaborado a partir da implementação do MuseumLens AI, dos experimentos de recuperação e dos registros de verificação do lançamento. As capturas mostram a aplicação pública em inglês.
---

## Overview {#overview}

A trilingual digital museum for the history of science and technology. Explore photographs of real collection objects, ask questions with links to original evidence, and turn a topic into a personalized exhibition.

## The goal {#problem}

Bring Smithsonian and Deutsches Museum records into one visitor experience while preserving provenance, image rights, and the difference between the photographed specimen and the history it illustrates.

## What visitors can do {#functionality}

- Browse and filter an illustrated catalog in English, Italian or Brazilian Portuguese.
- Ask a question, inspect the cited original passages and open the museum's source records.
- Follow an editorial exhibition or build a personalized route with eligible collection objects.

## The architectural choice {#decision}

One embedding per original museum record serves two paths. The illustrated ranking drives the gallery, while a wider evidence ranking can cite records without photographs. Python prepares the collection offline, and Next.js serves the interface with LangChain.js coordinating retrieval and generation.

## The technical challenge {#challenge}

A pilot label attributed the maker of a photographed pacemaker replica to the historical implant. The correction bound every input fact to its entity and role. Runtime grounding also suppresses ambiguous specimen dates for models and replicas, while retaining dates with explicit roles in the source narrative.

## System boundaries and data flow {#technical-architecture}

MuseumLens AI is a modular Next.js application. Python prepares versioned catalog inputs, images, localized labels and vectors offline. A separate importer validates the package and activates it in PostgreSQL. At runtime, the catalog and editorial tours read the active release. Next.js Route Handlers accept free-text requests, and TypeScript services compose retrieval, grounding, provider calls, validation and accounting.

The documented design uses LangChain.js to compose reusable retrieval, prompt and provider steps for discovery and personalized exhibitions. RunnableLambda wraps the parameterized SQL for the gallery and evidence queries. Document carries the original source sections and provenance, and ChatPromptTemplate assembles the selected excerpts before structured generation. The shared embedding and generation adapter supplies reusable integration points. The museum keeps passage selection, citation validation and spending admission in its own services.

LangChain.js supplies OpenAIEmbeddings, ChatOpenAI, prompt templates and runnable composition. A custom SQL adapter returns LangChain Document objects from PostgreSQL with pgvector. It keeps release eligibility, institution and subject filters, and visual versus text-only roles under application control. The provider handles vector and response generation. The app decides which records can appear, assembles source links and determines what is safe to display after validation.

## Source normalization, rights and entity scope {#technical-data}

The offline pipeline brings Smithsonian EDAN records and Deutsches Museum LIDO records into a common shape while preserving institution, source identifier, revision, original English or German text, and field provenance. It removes residual markup and repeated values from the embedding text. Dates retain qualifications and roles where the source supports them. Source, localized presentation and media each carry their own provenance. Image admission checks the resource's rights separately from the catalog metadata license, verifies the image can be decoded, and produces large and compact WebP variants.

The pacemaker pilot exposed an entity-resolution problem. A record named Siemens-Elema in the replica's production line and described the original device in the same narrative. The first generated label assigned the replica's maker to the original. The corrected input scoped facts to the photographed specimen or to its historical referent. Scope-ambiguous fields were omitted from the label input. The eight corrected pilot labels passed factual review in all three languages. Their canonical source text and document embedding hashes remained valid.

## Embedding identity and release activation {#technical-index}

Each complete normalized original record is embedded with OpenAI text-embedding-3-large at 1,536 dimensions and stored as a Float32 vector. The cache is reusable when the canonical UTF-8 SHA-256, model, dimension, format and API origin agree. A translated label or a photo change can keep the same vector if the embedding input is identical. A change to that input requires a compatible matching vector before an indexed release can be activated.

An immutable source revision keeps the original text and provenance. Release membership points to the exact record revision and identifies illustrated and evidence-only records. Illustrated records need three localized presentations and verified media. Import and activation are separate operations. Activation switches the active pointer after checks, so restoring a retained release also depends on its matching media. The documented launch package held 4,984 illustrated objects, 503 complementary records, 14,952 localized presentations and 5,487 existing vectors.

## Catalog routing and two retrieval paths {#technical-retrieval}

Recognized identifiers and strong catalog matches can resolve without provider calls. Browsing and catalog-only requests also work without paid AI. When semantic discovery is warranted, the system embeds the query once and runs exact cosine ranking in pgvector. Visual retrieval is limited to illustrated records and the relevant filters. Explanatory requests also retrieve original evidence, which can include a complementary record. A request to find objects can stop after visual retrieval.

The server first checks the active catalog under the requested facets. Catalog-only mode, an empty normalized search, a whole-input exact match, or an input shaped like an inventory identifier returns through the catalog path. An identifier-shaped query stays on this path even when it has no match. For remaining queries, deterministic rules recognize object-list requests such as “show me” and explanatory signals such as a question mark or “how”, “why” and “compare”, with equivalents in the three interface languages. A short unmarked query of up to three words uses catalog results when present and falls through to visual retrieval when no results are found. Longer unmarked descriptions use visual retrieval. For example, the documented Wright Flyer identifier lookup stayed in the catalog, a request to show magnetic-memory computers used semantic retrieval, and a telegraph comparison also retrieved passages for generation.

After whole-record ranking, grounding selects original passages with term and title signals, relevant metadata and a bounded context. It can pack shorter excerpts from different periods when the sources support a chronology. Each evidence item is tied to a record and original passage. The gallery starts from illustrated results and applies scope exclusions separately, so a valid explanation with no model-selected cards does not erase the useful visual results. Out-of-scope responses clear the related gallery.

## LangChain generation, citations and fallback {#technical-generation}

LangChain.js composes prompts from selected original passages and requests a strict JSON Schema response from GPT-6 Luna through the Responses API. The provider is configured with store disabled, bounded time and no automatic retries. The user sees a loading state while the server holds the complete response for validation.

The exact OpenAI API model ID is `gpt-6-luna` for answer and exhibition generation. Query vectors use `text-embedding-3-large` at 1,536 dimensions. The generation adapter uses the Responses API with strict structured output, Standard service and reasoning effort set to none. The documented development pilot completed requests with both configured model IDs.

The schema constrains gallery or tour candidates to eligible identifiers. The app checks claim references against the supplied excerpts and validates date tokens, then resolves the displayed reference from the stored record and passage. The source disclosure shows original text, language and credit, with the original catalog link. Valid claims can survive as a partial answer when another claim fails validation. Distinct states cover ambiguity, insufficient evidence, out-of-scope requests and unavailable services. Structural checks establish reference membership and check dates. Human review of the passage is needed to validate a historical interpretation.

## Retrieval experiments and alternatives {#technical-evaluation}

The recorded evaluation compared OpenAI small and large embedding models at 512 and 1,536 dimensions, with exact cosine search, BM25, reciprocal rank fusion and selective splitting. It sampled 2,000 illustrated objects and 700 complementary records. The initial illustrated comparison used 69 queries with known targets across English, Italian and Brazilian Portuguese. The 1,536-dimension large model reached 67 of 69 known targets in the first five and MRR@10 of 0.885. The 512-dimension large model matched Hit@5 and used one third of the raw vector space, with MRR@10 of 0.856. The estimated difference had substantial sampling uncertainty.

The recorded selection rule allowed a loss of 0.025 in MRR@10 before preferring the smaller vector. The observed loss at 512 dimensions was 0.029, above that limit. The 1,536-dimensional option gained 0.047 in MRR@10 in both Italian and Brazilian Portuguese. The 2,000 raw vectors occupied 12.29 MB at 1,536 dimensions and 4.10 MB at 512. The API charge for the same text was equal. The decision retained 512 dimensions as an alternative if storage becomes limiting.

The tested fusion gave MRR@10 of 0.728. Exact identifier and model matching still offered value for catalog lookup. Selective splitting added 573 vectors and reduced expected-facet coverage in inspected passages from 90.6% to 84.8%. A microscope example retrieved the correct object with both methods, but the winning split dropped the optics comparison found elsewhere in the record. These results motivated whole-record ranking with passage selection at query time and separate visual and grounding candidate sets. The relevance reference was partial, domain-specific and reviewed by one person.

## Building and recovering a personalized exhibition {#technical-exhibitions}

An Explore-to-exhibition handoff carries the topic, filters and illustrated candidates. The server reconstructs eligibility against the current release and can reuse the query embedding. The exhibition prompt uses eligible original excerpts, and the schema offers only objects left with supporting passages in the final prompt. A response can contain ordered stops, explanatory transitions and citations. Validation checks membership, distinct stops, links between stops and references.

A rejected astronomy draft motivated a recovery path. With a broken stop or connection, the validator can retain the longest continuous sequence of at least two valid stops with supported links and neutral framing. If no such sequence survives, the interface returns a localized state and eligible objects when available. A saved visit uses an opaque release-bound ID. Switching language can reuse a saved narrative or display localized labels over the same selection, with generation offered as an explicit action.

## Frontend and multilingual presentation {#technical-frontend}

MuseumLens AI uses the Next.js App Router to render the catalog, object details and curated exhibitions from server data. Client-side React components handle search, filter transitions, preferences, expandable sections, the photo gallery and visit progress. Data lookups keep original source language independent of the interface locale. English, Italian and Brazilian Portuguese presentations share the same record identity and original references.

Object images use responsive variants and keep the original framing. During discovery acceptance, useful illustrated results could disappear when generation supplied no cards, and full-page captures sometimes showed unloaded photos. The gallery was decoupled from generation selection. Bounded result galleries now request their images up front and handle variant failure. The optional technical panel displays available stage timings, model and token usage, citations, and whether a result was served from cache.

## Privacy, spending and deployment {#technical-operations}

Free text is submitted in JSON POST requests with non-cacheable HTTP responses. The internal result and vector caches use keyed request identifiers. Compatible query vectors can be reused across discovery and exhibitions. Production paid access uses signed anonymous visitor admission, per-visitor quotas, cumulative spending caps and an installation-wide concurrency limit. Compatible cached results can remain available while paid calls are paused.

Before dispatch, a transactional ledger reserves an upper-bound amount and protects acquisitions with a lease. Usage reported by the provider settles the reservation, including billed invalid outputs. Unknown outcomes keep the reservation pending for reconciliation, avoiding unaccounted retries. Collection preparation and visitor traffic account for spending separately. Deployment uses Vercel, a pooled Neon PostgreSQL reader, and a separate public image project. Migrations and imports use restricted roles outside the request path. Staging is protected and promotion is controlled.

## Verification and remaining limits {#technical-verification}

The project records disposable-database integration tests that exercise the real LangChain adapters with simulated provider responses. They cover catalog routing, retrieval filters, citations, abstention, cache reuse, duplicate calls and spending. Local live pilots separately checked original-source claim support in all three visitor languages. The public launch record reports a grounded telegraph discovery followed by a three-stop personalized exhibition that reused the embedding. Replaying the run added no provider attempts. Those observations apply to the exercised scenarios.

The collection and selected excerpts bound answer coverage. One historical example distinguished the museum's two objects named Columbia by asking the visitor to choose the intended referent. A manufacturing-cost question produced an insufficient-evidence result. Broader independent multilingual evaluation and warm and cold hosted retrieval measurements would improve the evidence for future scale decisions. Approximate indexing and reranking were deferred. Exact cosine ranking remains the baseline while it meets observed demand.
