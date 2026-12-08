---
schemaVersion: 1
id: project-digital-twin
slug: digital-twin
title: Digital Twin
sourceLocale: en-US
stack:
  - Next.js
  - TypeScript
  - Python
  - Supabase / pgvector
  - Voyage
  - Gemini
provenance: Curated from the project implementation, design specification, and recorded verification.
screenshots: []
architecture:
  - Validate approved Markdown
  - Python builds ordered evidence groups
  - Voyage embeds document chunks
  - Ready corpus in PostgreSQL / pgvector
  - Embed the visitor’s question
  - Retrieve and select eligible evidence
  - Gemini drafts, server validates answer and citations
claims:
  technical-architecture: implemented
  technical-localization: implemented
  technical-curation: implemented
  technical-embeddings: implemented
  technical-indexing: implemented
  technical-retrieval: implemented
  technical-generation: implemented
  technical-boundaries: implemented
  technical-decisions: documented
  technical-citation-fix: implemented
  technical-delivery: implemented
  technical-limits: documented
translations:
  it-IT:
    section.overview.title:
      sourceTextHash: f82745f8413486e55c821975f8bbd6bc25eaa22e620d4ba1d2c8c6122121e7d4
      text: Panoramica
    section.overview.markdown:
      sourceTextHash: 81fd38f9fc470e77caf995492e72322cb31202121b80d3d613d55368f8df3714
      text: Un portfolio multilingue con curriculum, PDF in formato A4 e un assistente IA che rimanda alle fonti delle sue risposte.
    section.problem.title:
      sourceTextHash: acd88bbd28ad7856cc5341a2b40cc33183f882ef3897f0f27d1a16ffb8984cf5
      text: L’obiettivo
    section.problem.markdown:
      sourceTextHash: d70b8a97288ef2e67091a1f0f36ed02274525ed407c345c1f8fcf69fb975c9ec
      text: Chi si occupa di selezione deve potersi fare un’idea rapidamente e verificare un dettaglio. Digital Twin collega entrambi i percorsi agli stessi contenuti revisionati.
    section.functionality.title:
      sourceTextHash: 790f0791b326246727bee686a45a7c9554614a2c1809c07766af09b3724e53f1
      text: Cosa si può fare
    section.functionality.markdown:
      sourceTextHash: a269f477897429aca573e8f4141d4ce05fb1fb339f17c9ddb106967d9a66cc8f
      text: |-
        - Consultare il portfolio e il curriculum in inglese, italiano o portoghese brasiliano e scaricare il PDF corrispondente.
        - Esplorare la mappa dell’assistente e aprire le sezioni del curriculum, dei corsi o dei progetti citate nelle risposte.
        - Passare dalla panoramica di un progetto alle spiegazioni tecniche espandibili.
    section.decision.title:
      sourceTextHash: b2d36be22fa1218e084a6a2fb263bafa87731b5e9017388b1d922ede6dc45d7b
      text: La scelta architetturale principale
    section.decision.markdown:
      sourceTextHash: ffe40880becdabcca36a64df2aa5019bf02c9971f7fbeefd3469dd59573fd1c9
      text: Next.js gestisce l’esperienza di navigazione e le richieste della chat. Una pipeline Python offline separata prepara le fonti per la ricerca. In questo modo, la compilazione del sito e la generazione dei PDF sono indipendenti dai servizi di IA, mentre il corpus di ricerca segue un proprio percorso di revisione e rilascio.
    section.challenge.title:
      sourceTextHash: 4d6b8ab10e851f02f57db4aec3a92125a382c2f1039b157d15ad00a865628458
      text: La sfida tecnica
    section.challenge.markdown:
      sourceTextHash: 974e744ea2dcfc25f5a43ed47d53e05f600a20127c39a4d398e428c564a66d5d
      text: Una prima risposta sui progressi in un corso rientrava nel budget di token, ma non ha superato la convalida della citazione. L’implementazione ha ridotto il prompt e introdotto riferimenti brevi alle evidenze. Dopo la generazione, il server associa ogni riferimento a un estratto esatto e a una destinazione nella lingua richiesta. Una nuova prova mirata con i servizi effettivi ha verificato la risposta corretta.
    section.technical-architecture.title:
      sourceTextHash: 490c42b14224c0d0f93defe362eba0a734e353f069dd7d6899029bb24f14d87b
      text: Architettura e flusso dei dati
    section.technical-architecture.markdown:
      sourceTextHash: d2f49986fb9f43a32c245a8d37c09ac273747b88f645b5a7f3d37529190e59f0
      text: |-
        Il sito e il recupero delle evidenze partono dagli stessi contenuti registrati. I file Markdown contengono il curriculum canonico, i dati dei corsi e i contenuti selezionati per i progetti. Un manifesto stabilisce quali fonti possono essere visualizzate e indicizzate. Next.js serve le pagine localizzate, mentre Playwright produce il curriculum in A4 in una fase separata, in locale o in CI.

        Durante l’indicizzazione, Python convalida e normalizza le fonti approvate, genera frammenti tipizzati e invia gruppi ordinati a Voyage per gli embedding dei documenti. PostgreSQL di Supabase, con pgvector, memorizza testo, vettori e associazioni alle versioni del corpus. Quando arriva una domanda, il server TypeScript genera l’embedding della query, invoca una funzione di ricerca con accesso ristretto, prepara le evidenze approvate per Gemini e converte i riferimenti restituiti in link. Il browser riceve tramite la chat una risposta convalidata e le relative citazioni.

        La separazione circoscrive anche i guasti. Next.js non richiede a Voyage embedding di documenti durante una build o una visita. Il browser accede alla chat tramite una route del server, mentre l’adapter delle query non può scrivere nell’indice. Il server fissa la versione del corpus per la ricerca, anche se una versione più recente è già in preparazione. Schemi e casi di test condivisi definiscono ciò che Python e TypeScript devono interpretare allo stesso modo, come il tipo di fonte, la posizione del frammento nel gruppo e l’ancora della citazione. Ogni runtime può usare le proprie librerie.
    section.technical-localization.title:
      sourceTextHash: 12bd83eff68194897320f85a3a698dc845f47d4f29fdc04394735a434bb03965
      text: Localizzazione e PDF
    section.technical-localization.markdown:
      sourceTextHash: 41415ea9a0884b10e4d5a67dfc7acad63339d8800a1837392a5d9ac967dbdad0
      text: |-
        Il curriculum in inglese è la fonte fattuale canonica. I bundle derivati per ciascuna lingua usano identificativi di campo stabili e hash del testo di origine. La sincronizzazione conserva la traduzione e la relativa revisione se il campo di origine coincide. Una modifica al campo richiede una nuova revisione editoriale prima che una build di produzione possa accettarlo. Le etichette dell’interfaccia provengono da un catalogo separato. La lingua esplicita nell’URL ha precedenza sulla preferenza salvata e sulla lingua del browser.

        La sincronizzazione confronta il testo di origine campo per campo. Una modifica alla sintesi in inglese di un progetto nel CV cambia l’hash di quel campo e invalida la relativa revisione in italiano e portoghese brasiliano. Il titolo e gli altri campi possono conservare le revisioni se il testo di origine coincide. La revisione umana è legata ai testi esatti di origine e traduzione. Una bozza può indicare che un campo è mostrato nella lingua di origine. Il validatore di produzione richiede traduzioni complete, aggiornate e revisionate. Identificativi stabili e metadati fattuali provengono dal curriculum canonico per mantenere coerenti le versioni localizzate.

        I progetti hanno un proprio contratto. I campi localizzati portano gli hash del testo di origine e il file esatto nei tre idiomi fa parte della proposta revisionata. Le ancore tecniche sono condivise tra le versioni. Una domanda in italiano può recuperare un’evidenza approvata in inglese e aprire la relativa pagina in italiano. L’estratto citato resta quello dell’evidenza nell’indice.

        Le viste a schermo e per la stampa condividono gli stessi dati del curriculum. Il nome del PDF dipende da un’impronta calcolata dalla fonte, dalla lingua, dalla traduzione revisionata e dalla versione del modello di stampa. Controlli separati verificano i byte generati, le dimensioni A4, il testo localizzato e le annotazioni dei link. Il download usa un file statico individuato tramite il manifesto dei PDF ed è indipendente dalla pipeline di IA.
    section.technical-curation.title:
      sourceTextHash: a1bfa23c57add31702494a935689ebe071e4633a6a2a9b80c3690f3a9380d492
      text: Contenuti pubblici e tipi di evidenza
    section.technical-curation.markdown:
      sourceTextHash: 7d2ba93db97904984182427154d6308bf84dadd9f819badc2b9692f75c2f89bf
      text: |-
        Il manifesto è la fonte autorizzativa per la pubblicazione. Una fonte è idonea quando è registrata con visibilità pubblica e stato approvato. Un progetto selezionato ha uno slug stabile, campi localizzati soggetti a revisione ed eventuali immagini vincolate ai propri hash. La presentazione e gli approfondimenti provengono dallo stesso documento. Ogni sezione tecnica ha un’ancora per le citazioni e uno stato che qualifica le sue affermazioni.

        L’indicizzatore importa le sezioni tecniche canoniche. La sintesi per chi si occupa di selezione, le traduzioni, le immagini e i file del repository restano fuori dall’input degli embedding. Il curriculum può includere in modo indipendente un progetto con una breve descrizione. Tale voce è esclusa dalla suddivisione del CV in frammenti, così l’evidenza tecnica resta attribuita al progetto. Il programma dei corsi, i progressi e gli esercizi confermati mantengono attribuzioni distinte.

        La mappa dello stato delle affermazioni determina quali sezioni del progetto entrano nell’indice. La normalizzazione porta nel prompt l’identità del progetto, la sezione tecnica e il suo stato. L’assistente può così distinguere un meccanismo implementato da una motivazione progettuale o da un piano. La citazione HTML usa lo stesso identificativo della sezione. Per i corsi, il programma descrive i temi offerti, il progresso registra ciò che è stato studiato e un esercizio confermato documenta ciò che è stato fatto. Questi tipi danno all’indice e alla politica di risposta criteri distinti per ciascuna affermazione.
    section.technical-embeddings.title:
      sourceTextHash: 45042a6700bc28c46d5039f78da07e15983cb81a14388e6771064e40f72b51e0
      text: Suddivisione del testo ed embedding contestuali
    section.technical-embeddings.markdown:
      sourceTextHash: 4ab8c390408e9df896c7b3af5e346af0eb3bcc2b90c5cedb46822a4928405f30
      text: |-
        L’indicizzatore parte da unità semantiche, come un ruolo nel curriculum, un modulo di un corso o una sezione tecnica di progetto. Lo spazio vettoriale ha 1.024 dimensioni.

        Il programma, il progresso e un esercizio di un modulo possono essere evidenze distinte nello stesso gruppo ordinato. L’adapter invia a Voyage una lista di gruppi completi e richiede un vettore di valori finiti per frammento, con la suddivisione automatica disattivata. Verifica modello, dimensioni e indici di gruppo e di frammento prima di associare ciascun vettore al suo input. La domanda del visitatore usa un gruppo di un solo elemento in modalità query. Le modalità documento e query sono diverse, ma devono condividere l’impronta dello spazio vettoriale. La motivazione documentata per l’API contestuale è preservare l’operazione sull’intero gruppo, che una serie di embedding indipendenti non rappresenta. Il primo test con il provider ha usato testo sintetico per verificare le due modalità e la struttura delle risposte. Quel test non misurava la rilevanza rispetto agli embedding indipendenti.

        Ogni input comprende i metadati normalizzati di attribuzione e il corpo. L’algoritmo conta entrambi e tenta di dividere il testo ai confini dei blocchi o delle liste Markdown, poi tra paragrafi, frasi e posizioni sicure nel testo. Riconta ogni frammento e conserva l’intero testo senza sovrapposizioni. La chiave indica l’unità semantica e la posizione. L’hash del contenuto vincola testo e metadati. L’hash del gruppo comprende chiavi nell’ordine originale, testo e identità di preelaborazione. L’hash di input include il gruppo, la posizione e il profilo richiesto. L’impronta separata dello spazio verifica la compatibilità tra adapter. Avere lo stesso numero di dimensioni è insufficiente per usare vettori insieme.
    section.technical-indexing.title:
      sourceTextHash: 7c5c7e2d074a50b775a5d7f41c9223338e7efc08f319b68bce591546e9c3e434
      text: Indicizzazione incrementale e ammissione al rilascio
    section.technical-indexing.markdown:
      sourceTextHash: 071877e468522f74ed669e5c620ba7785076f25ae180d4be69ddc630a095f661
      text: |-
        Il pianificatore confronta la proposta con un corpus pronto. Verifica l’impronta degli embedding, l’identità del gruppo ordinato e gli input effettivi dei frammenti. Prima di riutilizzare i vettori, verifica anche i descrittori memorizzati e l’appartenenza al corpus. Una variazione di un frammento vicino o dell’ordine invalida i vettori contestuali del gruppo anche se il testo di un frammento è rimasto identico. Un cambio di impronta richiede il ricalcolo nello spazio vettoriale interessato.

        In una prova con PostgreSQL isolato e vettori sintetici, una modifica alla sola sintesi del CV ha ricalcolato un gruppo e un vettore, riutilizzandone rispettivamente sette e dieci. I valori riutilizzati del documento modificato sono stati copiati in nuove righe versionate con i metadati correnti. Cambiare l’ordine di due esercizi ha invece lasciato invariati gli hash dei contenuti individuali e richiesto di ricalcolare tutti e quattro i vettori del modulo. Una versione pronta con input identici ha richiesto zero chiamate. La prova ha confrontato il carico pianificato con i corpi delle richieste. Questi risultati verificano il riuso e l’invalidazione senza misurare la qualità degli embedding.

        L’identità del corpus deriva dal manifesto canonico del rilascio, che comprende revisioni delle fonti, appartenenza ai gruppi, descrittori e configurazione degli embedding. L’ammissione confronta i file revisionati, lo stato autorizzativo precedente nel database e l’hash del carico previsto. Con accesso di scrittura serializzato, la pipeline registra il tentativo, prepara i vettori e, dopo aver verificato la completezza, conferma in una transazione la nuova composizione e il passaggio allo stato pronto. Le versioni pronte precedenti conservano la propria identità. Un nuovo spazio vettoriale richiede una base pronta e compatibile prima dell’ammissione ordinaria per singola fonte.
    section.technical-retrieval.title:
      sourceTextHash: 8131141e40dd70ee0fa605633c66209e2838cb95ccdec06d522ac33a68c15c82
      text: Recupero e citazioni localizzate
    section.technical-retrieval.markdown:
      sourceTextHash: 88071e667985a1f0df2383e2ca6247b65dba5b26b2583203bcefc6513dd07e91
      text: |-
        Il componente TypeScript verifica la compatibilità dell’embedding della query con lo spazio vettoriale configurato e lo invia alla funzione del database con accesso ristretto. La funzione considera la versione del corpus fissata e pronta e applica le autorizzazioni attuali delle fonti. Ordina i vettori idonei per distanza euclidea. Prima di usare i risultati come contesto, il server ne verifica struttura, identità, ordine di classificazione e appartenenza al gruppo di contesto.

        La ricerca nel database è esatta sul sottoinsieme idoneo. In caso di parità, l’ordinamento è deterministico e usa l’identità della fonte e del frammento. Il ranking non applica filtri per lingua, ricerca lessicale, riordinamento o soglie minime di rilevanza. La distanza serve a ordinare i risultati, senza esprimere una probabilità. Il server verifica ordine, metadati e appartenenza ai gruppi rispetto alla versione richiesta e ai descrittori delle righe, così un risultato con la struttura giusta ma versione o fonte errata resta fuori dal contesto del modello.

        Il sistema recupera fino a otto candidati ordinati per rilevanza. La politica di risposta seleziona la sequenza iniziale più lunga di un massimo di quattro frammenti ammissibili e completi. Il corpo serializzato della richiesta di generazione ha una soglia di pianificazione di 12.288 byte. La richiesta preparata è soggetta a un limite indipendente di 16.384 byte. Per le domande riconosciute come relative all’esperienza lavorativa, il sistema mette al primo posto l’evidenza del CV con il punteggio migliore oppure rifiuta di rispondere se la ricerca non ne trova. Mantiene la cronologia recente quando rientra nei limiti insieme ai frammenti selezionati. Il conteggio ufficiale di Gemini, più la riserva per lo schema di output strutturato, deve rientrare in 4.096 token. Se supera il limite, il sistema può contare una sola richiesta ridotta. Mantiene la domanda intera, elimina la cronologia e scarta l’ultimo frammento selezionato se i frammenti sono almeno due. La generazione usa esattamente il corpo che ha superato il conteggio. Una replica offline del confronto registrato con MuseumLens AI ha incluso il frammento sulla valutazione, al quarto posto, e ne ha risolto la citazione. Restano da verificare il conteggio effettivo dei token e la qualità della risposta dal vivo con il contesto più ampio.

        Un riferimento identifica la versione di un frammento recuperato. Il risolutore ricontrolla l’appartenenza al corpus, l’approvazione attuale della fonte e l’esistenza dell’ancora di destinazione. Costruisce l’URL nella lingua della pagina e ricava l’estratto dall’evidenza convalidata. Una citazione di progetto apre una sezione tecnica espandibile e ne rende visibile il testo. Il selettore della lingua conserva l’ancora quando la destinazione corrispondente la supporta.
    section.technical-generation.title:
      sourceTextHash: f1afa0346c3501c7d5ec6fe7a433164f7ac99eb487a9e18cd79584b6c4ec2266
      text: Generazione e convalida con Gemini
    section.technical-generation.markdown:
      sourceTextHash: 71c986b7768f5fbe6e30ff24a288da2da4c29ffe55ac19e04c2d47dddbd5b49a
      text: |-
        Gemini riceve la domanda, la cronologia limitata e le evidenze selezionate tramite un adapter tipizzato. Le istruzioni identificano chi risponde come assistente del portfolio e delimitano le evidenze come dati. Il prompt richiede attribuzioni distinte per lavoro, corsi e progetti indipendenti.

        La bozza strutturata di Gemini contiene solo il testo e riferimenti locali alla richiesta, come e1. Il server respinge JSON malformato, chiavi duplicate, riferimenti ripetuti o sconosciuti e testo privo di evidenze. Risolve i riferimenti nelle versioni esatte dei frammenti e ne controlla approvazione, appartenenza al corpus, estratto letterale e destinazione renderizzata. La risposta pubblica riceve dal server lingua, identità della richiesta e identità del corpus. Una bozza vuota diventa un rifiuto localizzato. L’applicazione ricava URL ed estratto della citazione.

        I controlli su schema e identità dimostrano che la risposta ha la struttura prevista e che la citazione è idonea e tracciabile. Non provano che il testo sia una conseguenza semantica dell’evidenza. Regole specifiche intercettano errori di categoria noti, come dedurre un esercizio completato da un semplice progresso del corso. La decisione di verificare tutto il risultato prima di mostrarlo rinuncia al testo parziale per mantenere questo controllo. Il trasporto può comunicare l’avanzamento e consegnare poi la risposta verificata. La diagnostica interna distingue gli errori di decodifica del flusso, convalida della bozza strutturata, risoluzione delle citazioni e verifica del supporto offerto dalle evidenze. Il visitatore riceve un errore generico. Il log registra solo l’identificativo della richiesta, il tempo trascorso e codici predefiniti.
    section.technical-boundaries.title:
      sourceTextHash: e5b040f60842c12264512aff88bceb791f557a56217f272e9d777988caeffde4
      text: Privacy, affidabilità e controllo della spesa
    section.technical-boundaries.markdown:
      sourceTextHash: 871f54403fedd837125f907a6365809bde1cdee9ee6d007ba8179da1f25f1d91
      text: |-
        Il browser contatta l’applicazione. Le credenziali dei provider e i privilegi di indicizzazione restano sul server o in un ambiente amministrativo controllato. Le richieste di contatti privati prevedono un rifiuto e il flusso riduce al minimo la conservazione dei testi dei visitatori.

        Il ruolo di runtime può eseguire la funzione di ricerca ristretta, ma non scrivere nel corpus né leggere il registro dei tentativi. L’approvazione è verificata prima di includere un frammento nella richiesta al provider e di nuovo durante la risoluzione delle citazioni. Il prompt tratta domande, cronologia e Markdown recuperato come dati, e il server applica verifiche indipendenti all’output. Questi controlli mitigano rischi specifici senza fornire una garanzia semantica per ogni risposta.

        Il registro distribuito riserva un budget per il caso peggiore prima dell’embedding della query o della generazione. Le chiamate completate vengono contabilizzate con l’utilizzo aggregato dichiarato. Un risultato incompleto o ambiguo può mantenere la riserva, poiché l’addebito è incerto. L’annullamento si propaga attraverso embedding, ricerca, conteggio dei token e generazione. La cronologia limitata, il contesto ridotto e il ricalcolo selettivo contengono il lavoro. Il caching delle pagine e dei PDF versionati è indipendente da chat e anteprime private.
    section.technical-decisions.title:
      sourceTextHash: 6d46232471fa58173844d4279e696126f6c99793ac9a2fde94df67b8c4180681
      text: Scelte progettuali e alternative
    section.technical-decisions.markdown:
      sourceTextHash: 08929bf01a1abae3d32b245153972ace30c18efdb76a1af98c290fe57def2559
      text: |-
        La specifica ha scelto un curriculum canonico con traduzioni revisionate tra alternative come la modifica indipendente delle singole lingue e la traduzione a runtime. Questo riduce le divergenze fattuali ed evita una dipendenza dal servizio di traduzione durante compilazione e visita. Di contro, le modifiche fattuali richiedono una nuova revisione. I PDF statici con nomi versionati spostano anche la generazione al di fuori delle richieste di produzione.

        Python gestisce normalizzazione e indicizzazione offline, mentre TypeScript in Next.js gestisce le richieste online. Un servizio web Python permanente è fuori dall’architettura scelta. Adapter diretti e circoscritti preservano l’ordine del contesto e i contratti espliciti dei provider, senza ricorrere a un’interfaccia di embedding generica. PostgreSQL riunisce ricerca vettoriale e appartenenza al corpus, con un accesso ristretto per il recupero online.

        Una sola lingua per l’evidenza indicizzata evita tre copie indicizzate indipendentemente e lascia le traduzioni alla revisione editoriale. La scelta dipende dal recupero multilingue. Le prove devono distinguere la lingua della domanda da quella della fonte e della destinazione. La specifica ha rinviato la ricerca lessicale o ibrida fino a quando un bisogno misurabile per nomi esatti di tecnologie la giustifichi, e ha lasciato il reranking a una valutazione successiva. La ricerca vettoriale esatta dà un riferimento deterministico per il corpus ridotto. Il comportamento su un corpus più ampio e su domande con terminologia specifica resta da misurare prima di cambiare strategia.

        Identità dell’embedding, revisione del documento e identità del corpus hanno funzioni diverse. Le istantanee pronte e immutabili conservano i vettori e i metadati dei rilasci precedenti. Questo richiede più spazio e coordinamento e rende riproducibile la composizione del corpus per le verifiche di citazione e rollback.
    section.technical-citation-fix.title:
      sourceTextHash: afc1a43066f75b56e1d0f0f24ea485a298418702a70619ea1189454853af1da4
      text: Un errore che ha cambiato il contratto della risposta
    section.technical-citation-fix.markdown:
      sourceTextHash: 0917e8bb84bfa57f713d85e2f2c95a85502782a9116124bfe082412af923a5dd
      text: |-
        La prima valutazione multilingue ha rilevato una risposta sui progressi di un corso che ha superato il conteggio dei token, ma è stata scartata durante la convalida della citazione. Una richiesta successiva con evidenze sul progresso e sul programma ha superato il limite di input. La valutazione ha individuato la fase del rifiuto. Il campo esatto respinto nel primo tentativo è rimasto indeterminato.

        I conteggi storici mostrano una conseguenza concreta. Una richiesta più ampia con progresso e programma rientrava nel limite di byte, ma superava il budget di token. La versione corretta conteneva entrambi i frammenti e ha totalizzato 685 token, margine per lo schema compreso. La richiesta più ampia respinta ne aveva totalizzati 2.672. Il modello ha indicato il progresso registrato. Il server ha risolto il riferimento nell’ancora localizzata della settimana 5, e la risposta ha precisato che mancavano evidenze sugli esercizi. I valori descrivono quella specifica prova di accettazione.
    section.technical-delivery.title:
      sourceTextHash: 4d2ffd2c16e0c82e6f95c8145bf0124cb31090cda23889e50c596f848522240a
      text: Verifica e rilascio coordinato
    section.technical-delivery.markdown:
      sourceTextHash: b16b2286d61da11dc4ef12f11cfb398226b03d2e4940e501ef5d669af76b3971
      text: |-
        Schemi condivisi e casi di test tra runtime verificano la coerenza tra lettura delle fonti, normalizzazione delle evidenze e citazioni. Le verifiche su PostgreSQL isolato coprono il filtro di pubblicazione, la selezione del corpus pronto e la revoca. Le verifiche nel browser coprono la navigazione tra lingue, l’apertura diretta delle sezioni e la stampa del curriculum. La precedente valutazione multilingue ha incluso risposte motivate e rifiuti per domande prive di riscontri o su contatti privati.

        La revisione vincola i byte esatti della fonte, la proposta di manifesto, i campi tradotti, il codice di presentazione e gli asset dichiarati. Per il CV, associa anche gli input di ogni PDF e verifica gli hash dei file risultanti. Approvazione editoriale e autorizzazione a pubblicare la revisione sono registrate separatamente. Il coordinatore ricalcola il carico revisionato, verifica il rilascio precedente idoneo e collega le identità esatte attraverso ammissione del corpus, revisione protetta, convalida, staging dell’artefatto e verifica pubblica. Il riuso dei byte dei PDF mantiene i controlli sull’artefatto finale.

        Se si interrompe la conferma di un commit, l’esito è incerto. Il registro di ammissione vincola tentativo, autorizzazione e corpus, e il recupero legge il tentativo persistito e il manifesto pronto prima di altro lavoro con il provider. In una prova PostgreSQL il commit è avvenuto, ma la conferma è andata persa. Un secondo tentativo è stato bloccato e la riconciliazione ha individuato il corpus pronto senza un’altra chiamata di embedding. Il coordinatore del rilascio registra a sua volta l’intenzione e verifica l’esito osservato prima di ripetere un’operazione remota. Lo staging di un artefatto non prova che il traffico sia stato spostato.

        Un normale errore di correzione può conservare pagine, PDF e corpus del rilascio precedente idoneo. Una revoca modifica invece l’autorizzazione indipendentemente dalla build sostitutiva. In una prova isolata, il fallimento della sostituzione ha lasciato intatto il corpus storico e ha soppresso l’evidenza ritirata. Un vecchio artefatto statico con quell’evidenza è diventato non idoneo anche con chat disattivata. Le verifiche coprono sia il recupero sia le pagine e i file conservati.
    section.technical-limits.title:
      sourceTextHash: 640b3d956a3b717235f37f884ea61cd34ac9f9d6ebf5305de15c2b97119c2774
      text: Limiti attuali e prossime verifiche
    section.technical-limits.markdown:
      sourceTextHash: 93feecff7f685118ed54fb88b8db0ec14a305dc7e17ec1d47be873138bf0f35b
      text: |-
        Il primo rilascio ospitato di un progetto richiede una migrazione compatibile, un corpus pronto nello stesso spazio vettoriale e una verifica di sola lettura della preparazione operativa e del carico previsto.

        Il percorso dei progetti è stato esercitato con vettori di test deterministici e SQL reale in isolamento. Il risultato copre filtri, tipi di evidenza e ancore. La rilevanza delle risposte su questo progetto resta da misurare. Una valutazione può chiedere perché l’ordine invalida i vettori, quale prova dimostra l’invariante e cosa succede se si perde la conferma del commit. Ogni caso dovrebbe recuperare la sezione pertinente e verificare che la risposta sia sostenuta dall’estratto. Occorre anche verificare il rifiuto di dettagli riservati e il mantenimento dell’ancora in un’altra lingua. Nomi esatti e domande su più sezioni sono ulteriori aspetti da misurare.
    architecture.0:
      sourceTextHash: 160770e13a9c4ebea08037b9dc86e907932163c2b023c8266d072b531f86ff3f
      text: Convalida delle fonti Markdown approvate
    architecture.1:
      sourceTextHash: 64a421423648ba8449951603f16a5f983cce1a46326a783f92a4a121b71c04a6
      text: Python crea gruppi ordinati di evidenze
    architecture.2:
      sourceTextHash: 3ed0772430c2fdcc43decfc55cead06e868b73f4fee86ac1d0c627d14364fbc7
      text: Voyage genera gli embedding dei frammenti
    architecture.3:
      sourceTextHash: 1a1f3519f09c293d89f6116edd3caa8f4566ee794c41d28b36965bdfb9a7e921
      text: Corpus pronto in PostgreSQL / pgvector
    architecture.4:
      sourceTextHash: d1f67a8c11a3feb6ca7a73663571e3b3899810e42d9af1e70d07fc117ed008ee
      text: Embedding della domanda
    architecture.5:
      sourceTextHash: c13fd9653c306c80188aa75b9b3ced63eb59ebd91fe6b0505249aeb5e8bc570e
      text: Ricerca e selezione delle evidenze idonee
    architecture.6:
      sourceTextHash: 84b1d3e48f63fdad5e4213e235cadb30a8bc0166205f5d22dcd2f982548c6e98
      text: Gemini genera, il server convalida risposta e citazioni
    provenance:
      sourceTextHash: 58095d3e8701507e5f5c0a46b4ba5ff32827ee48dfd7870c96c43ab72d4769fd
      text: Contenuti selezionati a partire dall’implementazione, dalla specifica progettuale e dalle verifiche registrate.
  pt-BR:
    section.overview.title:
      sourceTextHash: f82745f8413486e55c821975f8bbd6bc25eaa22e620d4ba1d2c8c6122121e7d4
      text: Visão geral
    section.overview.markdown:
      sourceTextHash: 81fd38f9fc470e77caf995492e72322cb31202121b80d3d613d55368f8df3714
      text: Um portfólio multilíngue com currículo, PDFs em A4 e um assistente de IA que aponta para as fontes de suas respostas.
    section.problem.title:
      sourceTextHash: acd88bbd28ad7856cc5341a2b40cc33183f882ef3897f0f27d1a16ffb8984cf5
      text: O objetivo
    section.problem.markdown:
      sourceTextHash: d70b8a97288ef2e67091a1f0f36ed02274525ed407c345c1f8fcf69fb975c9ec
      text: Quem está recrutando precisa de uma leitura rápida e de um meio de conferir detalhes. O Digital Twin conecta os dois percursos ao mesmo conteúdo revisado.
    section.functionality.title:
      sourceTextHash: 790f0791b326246727bee686a45a7c9554614a2c1809c07766af09b3724e53f1
      text: O que o visitante pode fazer
    section.functionality.markdown:
      sourceTextHash: a269f477897429aca573e8f4141d4ce05fb1fb339f17c9ddb106967d9a66cc8f
      text: |-
        - Navegar pelo portfólio e pelo currículo em inglês, italiano ou português brasileiro e baixar o PDF correspondente.
        - Explorar o mapa do assistente e abrir as seções do currículo, dos cursos ou dos projetos citadas nas respostas.
        - Passar da visão geral de um projeto para explicações técnicas expansíveis.
    section.decision.title:
      sourceTextHash: b2d36be22fa1218e084a6a2fb263bafa87731b5e9017388b1d922ede6dc45d7b
      text: Principal decisão de arquitetura
    section.decision.markdown:
      sourceTextHash: ffe40880becdabcca36a64df2aa5019bf02c9971f7fbeefd3469dd59573fd1c9
      text: O Next.js atende à experiência do visitante e às solicitações do chat. Um pipeline Python offline separado prepara as evidências para busca. Assim, a compilação do site e a geração de PDFs independem dos serviços de IA, e o corpus de busca tem suas próprias verificações de revisão e publicação.
    section.challenge.title:
      sourceTextHash: 4d6b8ab10e851f02f57db4aec3a92125a382c2f1039b157d15ad00a865628458
      text: Desafio de engenharia
    section.challenge.markdown:
      sourceTextHash: 974e744ea2dcfc25f5a43ed47d53e05f600a20127c39a4d398e428c564a66d5d
      text: Uma resposta inicial sobre o progresso em um curso coube no orçamento de tokens, mas falhou na validação da citação. A implementação reduziu o prompt e passou a usar referências curtas às evidências. Após a geração, o servidor resolve cada referência para um trecho exato e um destino no idioma do visitante. Um reteste direcionado com serviços reais confirmou a resposta corrigida.
    section.technical-architecture.title:
      sourceTextHash: 490c42b14224c0d0f93defe362eba0a734e353f069dd7d6899029bb24f14d87b
      text: Arquitetura e fluxo de dados
    section.technical-architecture.markdown:
      sourceTextHash: d2f49986fb9f43a32c245a8d37c09ac273747b88f645b5a7f3d37529190e59f0
      text: |-
        O site e a recuperação de evidências partem do mesmo conteúdo registrado. Arquivos Markdown guardam o currículo canônico, os registros de cursos e o conteúdo curado dos projetos. Um manifesto determina quais fontes podem aparecer no site e entrar no índice. O Next.js serve as páginas localizadas, e o Playwright renderiza o currículo em A4 em uma etapa separada, local ou de CI.

        Na indexação, o Python valida e normaliza fontes aprovadas, gera fragmentos tipados e envia grupos ordenados à Voyage para criar embeddings dos documentos. O PostgreSQL da Supabase, com pgvector, armazena texto, vetores e vínculos com versões do corpus. Ao receber uma pergunta, o servidor TypeScript cria o embedding da consulta, chama uma função restrita de busca, prepara evidências aprovadas para o Gemini e transforma as referências retornadas em links. O navegador recebe uma resposta validada e suas citações pelo chat.

        Essa divisão também isola falhas. O Next.js não pede embeddings de documentos à Voyage durante a compilação ou a visita. O navegador entra no chat por uma rota do servidor, e o adaptador de consultas não tem acesso de escrita ao índice. O servidor fixa a versão do corpus para a busca, mesmo quando uma versão mais recente já está em preparação. Esquemas e casos de teste compartilhados definem o que Python e TypeScript precisam interpretar da mesma forma, como o tipo da fonte, a posição do fragmento no grupo e a âncora da citação. Os runtimes podem usar suas próprias bibliotecas.
    section.technical-localization.title:
      sourceTextHash: 12bd83eff68194897320f85a3a698dc845f47d4f29fdc04394735a434bb03965
      text: Localização e geração de PDFs
    section.technical-localization.markdown:
      sourceTextHash: 41415ea9a0884b10e4d5a67dfc7acad63339d8800a1837392a5d9ac967dbdad0
      text: |-
        O currículo em inglês é a fonte factual canônica. Os arquivos derivados para cada idioma usam identificadores estáveis de campo e hashes do texto de origem. A sincronização preserva a tradução e seu registro de revisão quando o campo de origem permanece igual. Se o campo mudar, o build de produção exige uma nova revisão editorial. Os rótulos da interface vêm de um catálogo separado. O idioma explícito na URL tem prioridade sobre a preferência salva e o idioma do navegador.

        A sincronização compara o texto de origem campo a campo. Uma mudança no resumo em inglês de um projeto no currículo altera o hash desse campo e invalida sua revisão em italiano e português brasileiro. O título e os demais campos podem conservar seus registros de revisão quando o texto de origem ainda corresponde. A revisão humana fica vinculada aos textos exatos da origem e da tradução. Um rascunho pode indicar que um campo está no idioma de origem. O validador de produção exige traduções completas, atuais e revisadas. Identificadores estáveis e metadados factuais vêm do currículo canônico para que as versões localizadas não se tornem currículos independentes.

        Os projetos têm contrato próprio. Os campos localizados carregam hashes de origem, e o arquivo exato com as três versões faz parte do candidato em revisão. As âncoras técnicas são compartilhadas entre os idiomas. Uma pergunta em português pode recuperar evidência aprovada em inglês e abrir a página em português. O trecho citado continua vindo da evidência original do índice.

        As versões para tela e impressão usam os mesmos dados. O nome do PDF depende de uma impressão digital do currículo, do idioma, da tradução revisada e da versão do modelo de impressão. Outras verificações validam os bytes produzidos, as dimensões A4, o texto localizado e os links anotados. O download usa um arquivo estático indicado pelo manifesto de PDFs e funciona independentemente do pipeline de IA.
    section.technical-curation.title:
      sourceTextHash: a1bfa23c57add31702494a935689ebe071e4633a6a2a9b80c3690f3a9380d492
      text: Conteúdo público e tipos de evidência
    section.technical-curation.markdown:
      sourceTextHash: 7d2ba93db97904984182427154d6308bf84dadd9f819badc2b9692f75c2f89bf
      text: |-
        O manifesto governa a publicação. Uma fonte precisa ter registro, visibilidade pública e status aprovado. Um projeto curado tem slug estável, campos localizados sujeitos a revisão e, opcionalmente, mídias vinculadas por hash. A apresentação e as seções técnicas saem do mesmo documento. Cada seção técnica tem uma âncora própria para citações e um status para suas afirmações.

        O indexador importa as seções técnicas canônicas. O resumo para recrutadores, as traduções, as imagens e os arquivos do repositório ficam fora desse insumo. O currículo pode selecionar um projeto de forma independente e guardar um resumo curto. Esse item fica fora da fragmentação do CV, preservando a atribuição da evidência técnica ao projeto. Programa de curso, progresso e exercícios confirmados também mantêm atribuições distintas.

        O mapa de status das afirmações define quais seções do projeto entram no índice. A normalização leva ao prompt a identidade do projeto, a seção técnica e seu status. Assim, o assistente pode distinguir um mecanismo implementado de uma justificativa de projeto ou de uma proposta futura. A citação HTML usa o mesmo ID. No caso de um curso, o programa descreve o que é oferecido, o progresso registra o que foi estudado e o exercício confirmado comprova o que foi realizado. Esses tipos dão ao índice e à política de resposta critérios diferentes para cada afirmação.
    section.technical-embeddings.title:
      sourceTextHash: 45042a6700bc28c46d5039f78da07e15983cb81a14388e6771064e40f72b51e0
      text: Fragmentação e embeddings contextuais
    section.technical-embeddings.markdown:
      sourceTextHash: 4ab8c390408e9df896c7b3af5e346af0eb3bcc2b90c5cedb46822a4928405f30
      text: |-
        O indexador parte de unidades semânticas, como um cargo do currículo, um módulo de curso ou uma seção técnica de projeto. O espaço vetorial usa 1.024 dimensões.

        Um módulo de curso pode ter programa, progresso e exercício como evidências separadas no mesmo grupo ordenado. O adaptador envia uma lista aninhada de grupos completos e solicita à Voyage um vetor de números finitos por fragmento, com a fragmentação automática desativada. Ele valida o modelo, as dimensões e os índices de grupo e de fragmento antes de associar cada vetor ao insumo correspondente. A pergunta do visitante usa um grupo com um único elemento no modo de consulta. O espaço vetorial precisa ter a mesma impressão digital, embora os modos de documento e consulta sejam distintos. A motivação documentada para usar a API contextual é preservar essa operação sobre o grupo inteiro, que uma coleção de embeddings independentes não representa. A verificação inicial com o provedor usou texto sintético para confirmar os dois modos e seus formatos de resposta. A avaliação não comparou a qualidade de classificação com a de embeddings independentes.

        Cada insumo inclui um cabeçalho normalizado de atribuição e o corpo do texto. O fragmentador conta os dois componentes e tenta cortar em limites de blocos ou listas Markdown, depois em parágrafos, frases e posições seguras no texto. Ele reconta cada trecho, preserva a sequência original e evita sobreposição. A chave do fragmento nomeia a unidade semântica e a posição. O hash de conteúdo vincula texto e metadados. O hash do grupo incorpora as chaves na ordem original, o texto e as identidades de pré-processamento. O hash do insumo incorpora o grupo, a posição e o perfil solicitado. A impressão digital do espaço vetorial verifica compatibilidade entre os adaptadores. Ter o mesmo número de dimensões é insuficiente para misturar vetores.
    section.technical-indexing.title:
      sourceTextHash: 7c5c7e2d074a50b775a5d7f41c9223338e7efc08f319b68bce591546e9c3e434
      text: Indexação incremental e admissão do corpus
    section.technical-indexing.markdown:
      sourceTextHash: 071877e468522f74ed669e5c620ba7785076f25ae180d4be69ddc630a095f661
      text: |-
        O planejador compara a proposta com um corpus pronto. Ele confere a impressão digital dos embeddings, a identidade do grupo ordenado e os insumos efetivos de cada fragmento. Em seguida, verifica os descritores armazenados e a associação ao corpus antes de reutilizar vetores. Uma alteração em um fragmento vizinho ou na ordem do grupo invalida os vetores contextuais do grupo, mesmo para um trecho cujo texto permaneceu igual. Uma nova impressão digital exige recálculo no espaço vetorial afetado.

        Em um ensaio com PostgreSQL isolado e vetores sintéticos, uma edição apenas no resumo do currículo recalculou um grupo e um vetor. Sete grupos e dez vetores foram reutilizados. Os valores reaproveitados do documento editado foram copiados para novas linhas versionadas com os metadados atualizados. Em outro cenário, trocar a ordem de dois exercícios manteve os hashes de conteúdo individuais e exigiu o recálculo dos quatro vetores do módulo. Um corpus pronto com os mesmos insumos exigiu zero chamadas. O ensaio comparou a carga prevista aos corpos de requisição gerados. Os resultados verificam invalidação e reutilização, sem medir a qualidade dos embeddings.

        A identidade do corpus deriva do manifesto canônico da versão, que inclui revisões de fontes, membros dos grupos, descritores dos fragmentos e configuração de embeddings. A admissão compara os arquivos revisados, a autorização vigente no banco e o hash da carga prevista. Com escrita serializada, o pipeline registra a tentativa, prepara os vetores e, após verificar a completude, confirma em uma transação a nova composição e a transição para pronto. Versões prontas anteriores continuam acessíveis por suas próprias identidades. Um espaço vetorial novo precisa de uma referência pronta e compatível antes de entrar no fluxo rotineiro de admissão por fonte.
    section.technical-retrieval.title:
      sourceTextHash: 8131141e40dd70ee0fa605633c66209e2838cb95ccdec06d522ac33a68c15c82
      text: Recuperação e citações localizadas
    section.technical-retrieval.markdown:
      sourceTextHash: 88071e667985a1f0df2383e2ca6247b65dba5b26b2583203bcefc6513dd07e91
      text: |-
        O recuperador TypeScript verifica se o embedding da consulta é compatível com o espaço vetorial configurado e o envia à função restrita do banco. A função considera a versão do corpus fixada e pronta, além da autorização atual de cada fonte. Ela ordena os vetores elegíveis por distância euclidiana. O servidor valida o formato dos resultados, suas identidades, a ordem de classificação e a associação ao grupo de contexto antes de usá-los como contexto.

        A busca no banco é exata dentro do conjunto elegível. Empates são resolvidos pela identidade da fonte e do fragmento em ordem determinística. A classificação não usa filtro de idioma, busca lexical, reordenação adicional ou limiar mínimo de relevância. A distância serve para ordenar, sem representar uma probabilidade. O servidor confere a ordem, os metadados e a associação ao grupo frente à versão solicitada e aos descritores retornados. Assim, um resultado vetorial bem-formado com versão ou origem incorreta fica fora do contexto do modelo.

        A recuperação retorna até oito candidatos em ordem de relevância. A política de resposta seleciona a sequência inicial mais longa de até quatro fragmentos elegíveis e completos. O corpo serializado da requisição de geração tem uma meta de 12.288 bytes. A requisição preparada tem um limite independente de 16.384 bytes. Para perguntas identificadas como referentes à experiência profissional, o sistema coloca primeiro a evidência mais bem classificada do currículo ou recusa quando a recuperação não encontra evidência do currículo. Preserva o histórico recente quando ele cabe com os fragmentos selecionados. A contagem oficial do Gemini, somada à reserva para o esquema de saída estruturada, deve caber em 4.096 tokens. Em caso de excesso, a política pode contar uma única requisição reduzida. Mantém a pergunta inteira, descarta o histórico e remove o último fragmento selecionado quando há dois ou mais. A geração usa exatamente o corpo que passou pela contagem. Uma reprodução offline da comparação registrada com o MuseumLens AI incluiu o fragmento de avaliação, que ficou em quarto lugar, e resolveu a sua citação. A contagem real de tokens e a qualidade da resposta em produção com o contexto maior ainda precisam ser verificadas.

        Uma referência de evidência identifica a versão de um fragmento recuperado. O resolvedor confere seu vínculo com o corpus, a aprovação atual da fonte e a existência da âncora de destino. Ele monta a URL no idioma do visitante e extrai o trecho citado da evidência validada. A citação de projeto aponta para uma seção técnica expansível. O link revela o texto de destino, e a seleção de idioma preserva a âncora quando a seção existe na página correspondente.
    section.technical-generation.title:
      sourceTextHash: f1afa0346c3501c7d5ec6fe7a433164f7ac99eb487a9e18cd79584b6c4ec2266
      text: Geração e validação de respostas com Gemini
    section.technical-generation.markdown:
      sourceTextHash: 71c986b7768f5fbe6e30ff24a288da2da4c29ffe55ac19e04c2d47dddbd5b49a
      text: |-
        O Gemini recebe a pergunta, um histórico limitado e as evidências selecionadas por meio de um adaptador tipado. As instruções identificam o interlocutor como assistente do portfólio e delimitam as evidências como dados. O prompt exige atribuição distinta para emprego, cursos e projetos independentes.

        O rascunho estruturado do Gemini contém somente o texto da resposta e referências locais à requisição, como e1. O servidor rejeita JSON malformado, chaves duplicadas, referências repetidas ou desconhecidas e texto sem evidência. Ele resolve as referências para as versões exatas dos fragmentos e confere aprovação, vínculo com o corpus, trecho literal e destino renderizado. Idioma, identidade da requisição e identidade do corpus entram na resposta pública pelo servidor. Um rascunho vazio vira uma recusa localizada. A URL e o trecho da citação são obtidos na aplicação.

        Os testes de esquema e identidade mostram que a resposta está bem estruturada e que a citação é elegível e rastreável. Não provam que o texto decorre semanticamente da evidência. Regras específicas detectam erros conhecidos de categoria, por exemplo, atribuir um exercício concluído com base apenas em progresso de curso. A decisão de validar o resultado inteiro antes da exibição abdica da transmissão do texto parcial em favor desse controle. O transporte pode informar o andamento e entregar depois a resposta validada. O diagnóstico interno distingue falhas na decodificação do fluxo, na validação do rascunho estruturado, na resolução das citações e na verificação do respaldo pelas evidências. O visitante recebe um erro genérico. O registro guarda apenas o identificador da requisição, o tempo decorrido e códigos predefinidos.
    section.technical-boundaries.title:
      sourceTextHash: e5b040f60842c12264512aff88bceb791f557a56217f272e9d777988caeffde4
      text: Privacidade, confiabilidade e controle de gastos
    section.technical-boundaries.markdown:
      sourceTextHash: 871f54403fedd837125f907a6365809bde1cdee9ee6d007ba8179da1f25f1d91
      text: |-
        O navegador chama a aplicação. Credenciais dos provedores e permissões de indexação ficam no servidor ou em administração controlada. Pedidos de contatos privados têm tratamento de recusa, e o fluxo minimiza a retenção de texto dos visitantes.

        A função restrita de busca pode ser executada pelo papel de runtime, que não tem permissão para escrever no corpus nem ler o registro de tentativas. A aprovação é conferida antes de incluir um fragmento no pedido ao provedor e novamente ao montar as citações. O prompt delimita perguntas, histórico e Markdown recuperado como dados, e o servidor verifica a saída de forma independente. Esses controles reduzem riscos específicos. Não estabelecem uma garantia semântica para toda saída.

        O controle distribuído reserva orçamento para o pior caso antes do embedding da pergunta ou da geração. Chamadas concluídas são contabilizadas com o uso agregado informado. Um resultado incompleto ou ambíguo pode manter a reserva, pois a cobrança é incerta. O cancelamento se propaga pelo embedding, pela busca, pela contagem de tokens e pela geração. O histórico limitado, a janela pequena de evidências e a recomputação seletiva reduzem trabalho. O cache das páginas e dos PDFs com nomes versionados tem regras próprias, sem compartilhar as respostas do chat ou as prévias privadas.
    section.technical-decisions.title:
      sourceTextHash: 6d46232471fa58173844d4279e696126f6c99793ac9a2fde94df67b8c4180681
      text: Decisões de projeto e alternativas
    section.technical-decisions.markdown:
      sourceTextHash: 08929bf01a1abae3d32b245153972ace30c18efdb76a1af98c290fe57def2559
      text: |-
        A especificação escolheu um currículo canônico com traduções revisadas entre alternativas como a edição independente de cada idioma e a tradução em tempo de execução. Isso reduz divergências factuais e elimina a dependência de um tradutor durante a compilação e a visita. Em contrapartida, mudanças factuais exigem nova revisão. PDFs estáticos com nomes versionados também deslocam o trabalho de renderização para fora das solicitações de produção.

        O Python cuida da normalização e da indexação offline, e o TypeScript do Next.js atende às solicitações online. Um serviço web Python permanente ficou fora da arquitetura escolhida. Adaptadores diretos e restritos preservam a ordem do contexto e os contratos explícitos dos provedores, sem depender de um invólucro genérico de embeddings. O PostgreSQL reúne a busca vetorial e a associação ao corpus, com uma interface restrita para a recuperação online.

        Manter a fonte indexada em um idioma evita três índices paralelos do mesmo fato e mantém as traduções sob revisão editorial. A escolha depende de recuperação multilíngue. Os testes precisam distinguir o idioma da pergunta do idioma da fonte e do destino da citação. A especificação adiou a busca lexical ou híbrida até haver evidência de necessidade para nomes exatos de tecnologias, e deixou a reordenação para avaliação posterior. A busca vetorial exata dá uma referência determinística para o corpus pequeno. O comportamento com um corpus maior ou com perguntas cheias de termos específicos ainda deve ser medido antes de mudar a estratégia.

        Identidade do embedding, revisão do documento e identidade do corpus atendem a finalidades diferentes. Versões prontas e imutáveis preservam os vetores e metadados dos lançamentos anteriores. Isso exige mais armazenamento e coordenação e torna reproduzível a composição do corpus usada nas verificações de citação e reversão.
    section.technical-citation-fix.title:
      sourceTextHash: afc1a43066f75b56e1d0f0f24ea485a298418702a70619ea1189454853af1da4
      text: Uma falha que mudou o contrato de resposta
    section.technical-citation-fix.markdown:
      sourceTextHash: 0917e8bb84bfa57f713d85e2f2c95a85502782a9116124bfe082412af923a5dd
      text: |-
        Na primeira avaliação multilíngue, uma resposta sobre progresso passou na contagem de tokens e foi descartada na validação da citação. Uma solicitação posterior com evidências de progresso e programa excedeu o limite de entrada. A avaliação identificou a etapa de rejeição. O campo exato rejeitado na primeira tentativa ficou indeterminado.

        O histórico de contagem mostrou o efeito concreto da alteração. Uma requisição maior com progresso e programa passou pelo empacotamento por bytes, mas excedeu o orçamento de tokens. A versão corrigida levou os dois fragmentos e contou 685 tokens, incluindo a margem para o esquema. A tentativa maior rejeitada havia contado 2.672. O modelo devolveu uma referência para o progresso registrado. O servidor a resolveu para a âncora localizada da Semana 5, e a resposta reconheceu a falta de evidência sobre exercícios. Os números descrevem esse caso específico de aceitação.
    section.technical-delivery.title:
      sourceTextHash: 4d2ffd2c16e0c82e6f95c8145bf0124cb31090cda23889e50c596f848522240a
      text: Validação e publicação coordenada
    section.technical-delivery.markdown:
      sourceTextHash: b16b2286d61da11dc4ef12f11cfb398226b03d2e4940e501ef5d669af76b3971
      text: |-
        Esquemas compartilhados e cenários de teste entre runtimes verificam a compatibilidade da leitura das fontes com a normalização de evidências e as citações. Testes em PostgreSQL isolado cobrem filtros de publicação, seleção de corpus pronto e revogação. Verificações no navegador cobrem navegação entre idiomas, abertura direta de seções e impressão do currículo. A avaliação multilíngue anterior incluiu respostas fundamentadas e recusas a perguntas sem evidência ou sobre contatos privados.

        A revisão vincula os bytes exatos da fonte, a proposta de manifesto, os campos traduzidos, o código de apresentação e os recursos declarados. Para o currículo, também vincula os insumos de cada PDF e confere os hashes dos arquivos resultantes. A aprovação editorial e a autorização para publicar a revisão ficam registradas separadamente. O coordenador rederiva a carga revisada, verifica a versão anterior elegível e leva as identidades exatas pela admissão do corpus, revisão protegida do código, validação, homologação do artefato e leitura do que foi publicado. A reutilização dos bytes verificados dos PDFs mantém as verificações do artefato final.

        Uma interrupção na confirmação do commit deixa o resultado incerto. O registro de admissão vincula tentativa, autorização e corpus, e a recuperação lê o estado persistido e o manifesto pronto antes de fazer novo trabalho com o provedor. Em um teste com PostgreSQL, o commit ocorreu e a confirmação se perdeu. Uma segunda tentativa foi bloqueada e a reconciliação encontrou o corpus já pronto sem outra chamada de embeddings. O coordenador de implantação também registra a intenção e confere o resultado observado antes de repetir uma operação remota. A existência de um artefato em homologação não implica mudança do tráfego público.

        Uma falha de correção comum pode preservar as páginas, os PDFs e o corpus da versão anterior elegível. Uma retirada altera a autorização independentemente do build substituto. Em um ensaio isolado, a falha da substituição preservou o corpus histórico, mas suprimiu a evidência retirada. O artefato estático anterior com esse conteúdo ficou inelegível mesmo com o chat desativado. A verificação cobre tanto a recuperação quanto as páginas e os arquivos retidos.
    section.technical-limits.title:
      sourceTextHash: 640b3d956a3b717235f37f884ea61cd34ac9f9d6ebf5305de15c2b97119c2774
      text: Limites atuais e próximas verificações
    section.technical-limits.markdown:
      sourceTextHash: 93feecff7f685118ed54fb88b8db0ec14a305dc7e17ec1d47be873138bf0f35b
      text: |-
        A primeira publicação hospedada de um projeto requer uma migração compatível, um corpus pronto no mesmo espaço vetorial e uma avaliação de prontidão e carga em modo somente leitura.

        O caminho de projetos foi exercitado com vetores determinísticos de teste e SQL real em ambiente isolado. O resultado sustenta os filtros, os tipos de evidência e as âncoras. A relevância para perguntas sobre este projeto permanece em aberto. Uma avaliação pode perguntar por que a ordem invalida vetores, qual teste demonstrou a regra e o que acontece quando se perde a confirmação de um commit. Cada caso deve recuperar a seção correspondente e exigir que a resposta seja sustentada pelo trecho. Também é preciso verificar a recusa a detalhes não divulgados e a preservação da âncora em outro idioma. Nomes exatos e perguntas que cruzam vários temas são outros pontos para medir.
    architecture.0:
      sourceTextHash: 160770e13a9c4ebea08037b9dc86e907932163c2b023c8266d072b531f86ff3f
      text: Validação das fontes Markdown aprovadas
    architecture.1:
      sourceTextHash: 64a421423648ba8449951603f16a5f983cce1a46326a783f92a4a121b71c04a6
      text: Python cria grupos ordenados de evidências
    architecture.2:
      sourceTextHash: 3ed0772430c2fdcc43decfc55cead06e868b73f4fee86ac1d0c627d14364fbc7
      text: Voyage gera embeddings dos fragmentos
    architecture.3:
      sourceTextHash: 1a1f3519f09c293d89f6116edd3caa8f4566ee794c41d28b36965bdfb9a7e921
      text: Corpus pronto em PostgreSQL / pgvector
    architecture.4:
      sourceTextHash: d1f67a8c11a3feb6ca7a73663571e3b3899810e42d9af1e70d07fc117ed008ee
      text: Embedding da pergunta do visitante
    architecture.5:
      sourceTextHash: c13fd9653c306c80188aa75b9b3ced63eb59ebd91fe6b0505249aeb5e8bc570e
      text: Busca e seleção de evidências elegíveis
    architecture.6:
      sourceTextHash: 84b1d3e48f63fdad5e4213e235cadb30a8bc0166205f5d22dcd2f982548c6e98
      text: Gemini gera, servidor valida resposta e citações
    provenance:
      sourceTextHash: 58095d3e8701507e5f5c0a46b4ba5ff32827ee48dfd7870c96c43ab72d4769fd
      text: Conteúdo selecionado a partir da implementação, da especificação de projeto e das verificações registradas.
---

## Overview {#overview}

A multilingual portfolio with a CV, A4 downloads and an AI assistant that links its answers to the evidence.

## Design brief {#problem}

Recruiters need a quick read and a way to verify a detail. Digital Twin connects both paths to the same reviewed content.

## What visitors can do {#functionality}

- Browse the portfolio and CV in English, Italian, or Brazilian Portuguese, with a matching downloadable PDF.
- Explore the assistant’s knowledge map and open cited CV, course, or project sections from supported answers.
- Follow project details from an overview of the design to expandable technical explanations.

## Key architecture decision {#decision}

Next.js handles the visitor experience and the chat request. A separate offline Python pipeline prepares the searchable evidence. This keeps content builds and PDF generation independent of AI services and gives the search corpus its own review and release checks.

## Engineering challenge {#challenge}

An early course-progress answer fit the token budget but failed citation validation. The implementation reduced the prompt and switched to short evidence references. The server now resolves those references to an exact excerpt and localized destination after generation. A targeted live retest verified the corrected course-progress answer.

## System architecture and data flow {#technical-architecture}

The system has a website path and a retrieval path that start from the same registered content. Markdown holds the canonical CV, course records, and curated project material. A source manifest controls what is eligible for public display and indexing. Next.js serves the localized pages, while Playwright renders the A4 CV in a separate local or CI step.

In the indexing path, Python validates and normalizes approved sources, produces typed chunks, and sends ordered groups to Voyage for document embeddings. Supabase PostgreSQL with pgvector stores versioned text, vector, and release membership data. At question time, the TypeScript server embeds the query, calls a restricted retrieval function, prepares approved evidence for Gemini, and resolves returned evidence references into links. The browser receives a validated answer and citations through the chat transport.

The boundary is also a failure boundary. Next.js never asks Voyage for document embeddings during a build or a visit. The browser enters chat through a server route, and the query adapter cannot write to the index. The server pins a coherent corpus for that request even if a newer one has been prepared. Shared schemas and cross-runtime fixtures specify the things Python and TypeScript must agree on, such as a chunk's source kind, group position and citation anchor. This keeps the software contract stable without requiring both runtimes to use the same libraries.

## Localization and print delivery {#technical-localization}

The English CV is the canonical factual document. Derived locale bundles use stable field identities and source hashes. Synchronization carries forward a translation and its review evidence when the source field matches. Changed fields require editorial review before a production build can accept them. UI labels come from a separate message catalog. Explicit locale URLs take precedence over a saved language preference and browser-language negotiation.

The synchronizer compares source text field by field. A change to an English project summary in the CV creates a new source hash and invalidates the review of that field in Italian and Brazilian Portuguese. The title and unrelated fields can retain their review records if their source text still matches. Human review is bound to the exact source and translated text. A draft can show source-language fallback explicitly, but the production translation validator requires complete, current review evidence for the derived bundles. Stable IDs and factual metadata are taken from the canonical CV, which keeps locale bundles from becoming independent résumés.

Projects use their own contract. Their localized fields carry source-text hashes and the exact localized project source is part of the reviewed candidate. Technical anchors remain shared across locales. The approved English evidence can answer a Portuguese question, and the citation opens the Portuguese page. The excerpt still comes from the original indexed evidence.

The screen and print views share the same CV data. PDF paths are fingerprinted from the source, locale, reviewed translation and print-template version. Artifact checks separately validate the resulting bytes, A4 dimensions, localized text and link annotations. The public download reads a static artifact from a locale manifest, so visitors can download their CV without invoking the AI pipeline.

## Public content and evidence types {#technical-curation}

The manifest is the publication authority. A missing entry or an entry without both public visibility and approved status is ineligible. A curated project has a stable slug, reviewed localized fields and optional digest-bound media. The reader-facing overview and the detailed technical sections come from the same curated document. Each technical section has its own citation anchor and a claim status.

The indexer imports the canonical technical sections. The recruiter overview, translated copies, screenshots and repository blobs are outside that embedding input. The CV can independently select a project and carry a short résumé snapshot. That résumé entry is excluded from CV chunking, so retrieval attributes the technical evidence to the project. Course syllabus, learning progress and confirmed exercises also retain distinct attribution.

A project section is selected for indexing through the claim-status map. The normalized evidence carries the project identity, technical section and status into the prompt, so the assistant can distinguish an implemented mechanism from a design rationale or a plan. The HTML citation uses the same section ID. For courses, a syllabus entry describes what is taught, a progress record describes what was studied, and a confirmed exercise supports what was actually done. This typing prevents the index and answer policy from treating those records as interchangeable.

## Chunking and contextual embeddings {#technical-embeddings}

The indexer starts from semantic units such as a CV role, course module or project technical section. The vector space uses 1,024 dimensions.

One course module can contribute its syllabus, progress and an exercise as separate evidence units in one ordered group. The adapter sends a nested list of complete groups and asks Voyage for one finite float vector per chunk, with automatic chunking disabled. It validates model, dimensions, and the response's group and member positions before mapping vectors back to chunks. A visitor question is a singleton group in query mode. The same vector-space fingerprint is required even though the document and query payload modes differ. This is the documented reason to use the contextual API contract instead of treating a list of independent embeddings as equivalent. The early provider smoke verified the two modes and their response structure with synthetic text. It did not establish a ranking improvement over independent embeddings.

Each materialized input includes a normalized attribution header and the body. The splitter counts both, first tries Markdown block or list boundaries, then paragraphs, sentences and safe text boundaries. It recounts candidates and does not overlap or discard the original text. The chunk key names the semantic unit and fragment position, the content hash binds text and metadata, and the group hash binds the ordered member keys, text and preprocessing identities. The embedding-input hash adds group identity, position and the requested profile. The separate space fingerprint covers compatibility across adapters. Two vectors having the same length is insufficient to mix them.

## Incremental indexing and release admission {#technical-indexing}

The workload planner compares the candidate with a ready corpus. It checks the embedding fingerprint, ordered group identity and effective chunk inputs, then verifies stored descriptors and membership before reusing vectors. If a neighboring chunk changes or group order changes, the group can no longer reuse the old contextual vectors even for a fragment whose own text stayed the same. A fingerprint change requires recomputation across the affected vector space.

In an isolated PostgreSQL rehearsal with synthetic vectors, editing only the CV summary recomputed one group and one vector, while seven groups and ten vectors were reused. The reused values for the changed document were copied to new versioned rows with current metadata. Reordering two exercises in a course module kept their individual content hashes but recomputed all four vectors in the module group. An unchanged ready input required zero requests. The workload decision and actual planned request bodies were compared in the rehearsal. These results verify invalidation and reuse behavior, without measuring model quality.

Corpus identity is derived from the canonical release manifest, including approved source revisions, group membership, chunk descriptors and embedding configuration. Admission compares the reviewed filesystem snapshot, previous database authority, and workload digest. Under a serialized writer, the pipeline journals the attempt, prepares vectors, and commits the new membership and ready transition in a transaction after checking completeness. Historical ready versions remain independently addressable. A new vector space calls for a compatible ready baseline before the routine single-source admission path can be used.

## Retrieval and localized citations {#technical-retrieval}

The TypeScript retriever checks the query embedding against the configured vector space and sends it to the restricted database function. The function limits candidate rows to the pinned ready release and sources whose current authority still permits retrieval. It ranks eligible vectors by Euclidean distance. The server validates returned shapes, identities, ranking order and context-group membership before they become answer context.

The database search is exact on the eligible subset. Ties are resolved by source and chunk identity with deterministic ordering. There is no locale filter, lexical branch, reranker or minimum relevance threshold in the ranking path. Distance is a ranking signal rather than a probability. The server verifies that the returned order, metadata and group membership agree with the requested release and the row descriptors. This avoids passing a well-formed vector result to generation when its source or version is wrong.

The retriever returns up to eight ranked candidates. The answer policy packs the largest prefix of up to four complete eligible chunks. It targets 12,288 bytes for the serialized generation body and independently enforces a 16,384-byte limit on the prepared request. For recognized employment questions it puts the highest-ranked CV evidence first or declines when retrieval found no CV evidence. It retains recent history when it fits with the selected chunks. Gemini’s official count plus the structured-output schema reserve must fit within 4,096 tokens. On overflow the policy can count one smaller request. It keeps the full question, drops history and removes the last selected chunk when there are two or more. Generation uses the exact body that passed counting. An offline replay of the recorded MuseumLens AI comparison retained and resolved the citation to its fourth-ranked evaluation chunk. The live token count and answer quality for the larger request remain unverified.

An evidence reference identifies a retrieved chunk version. The citation resolver rechecks release membership, current source approval and whether the destination anchor exists. It builds the URL under the visitor’s locale and takes the quoted excerpt from validated evidence. A project citation points to an expandable technical section. Opening the link reveals the text, and the language selector preserves the same section anchor when the destination supports it.

## Gemini answer generation and validation {#technical-generation}

Gemini receives the question, bounded history and selected evidence through a typed provider adapter. Instructions identify the speaker as the portfolio assistant and delimit evidence as data. The prompt requires separate attribution for employment, coursework and independent projects.

Gemini's structured draft contains only answer text and request-scoped evidence references such as e1. The server rejects malformed JSON, duplicate keys, duplicated or unknown references, and a nonempty answer without evidence. It maps the selected references to the exact retrieved chunk versions and checks approval, membership, a literal excerpt and the rendered destination. The public response adds locale, request and corpus identity on the server. An empty draft is converted into the localized refusal. The model never owns the citation URL or excerpt.

Schema and identity checks establish that the answer is well formed and the cited material is eligible and traceable. They do not prove that the prose follows from the material. Narrow support checks catch recognized category mistakes, such as attributing a completed exercise to a course progress record. The original decision to buffer and validate the response before emission trades progressive model text for a clear public boundary. The transport can send status and deliver the validated result after those checks. Internal diagnostics distinguish stream decoding, structured draft validation, citation resolution and evidence support failures. The visitor receives a generic error. The log records only the request ID, elapsed time and fixed codes.

## Privacy, reliability and spending {#technical-boundaries}

The browser talks to the application, with provider credentials and privileged indexing access confined to the server or controlled administration. Private-contact requests have a refusal path, and the request pipeline minimizes retention of visitor text.

The database role used for retrieval can execute the scoped function, but has no general access to corpus writes or the attempt journal. Source approval is checked before including a chunk in a provider request and again for the selected citations. The prompt treats questions, history and retrieved Markdown as data, and the server applies independent output checks. Those are layered controls, not a proof against every inference or instruction in the returned text.

The distributed admission ledger reserves a worst-case budget before query embedding or generation and settles completed calls with reported aggregate usage. Incomplete or ambiguous provider outcomes can keep the reservation instead of assuming that nothing was billed. Cancellation propagates through embedding, retrieval, token counting and generation. Bounded history, a small evidence window and selective recomputation limit resource use. Static CV pages and fingerprinted PDFs can be cached independently from chat and private previews.

## Design decisions and alternatives {#technical-decisions}

The specification chose a canonical CV with reviewed locale bundles over independently edited CVs and runtime translation. This reduces factual drift and avoids a translator dependency during a build or visit. It adds review work whenever a factual field changes. Static fingerprinted PDFs follow the same principle by moving the browser renderer out of production requests.

Python owns offline normalization and document indexing, and Next.js TypeScript owns the online request. A permanent Python web service was outside the chosen architecture. Narrow direct adapters preserve ordered contextual input and explicit provider contracts where a generic embedding wrapper would lose those semantics. PostgreSQL holds vector search and release membership together, while the design keeps the online retrieval interface restricted.

Keeping a single source language for indexed evidence avoids creating three independently indexed copies and leaves translation quality under editorial control. It relies on multilingual retrieval, so tests must distinguish a query language from the source language and citation destination. The specification deferred lexical or hybrid ranking until there is evidence that exact technology names need it, and likewise deferred reranking. The exact vector search keeps a deterministic baseline for the small corpus. Its behavior on a larger corpus and on terminology-heavy queries should be measured before changing the strategy.

Embedding identity, document identity and release identity serve different purposes. Immutable ready snapshots retain the vectors and metadata used by older releases. This takes additional storage and coordination and makes corpus membership reproducible for citation and rollback checks.

## A failure that changed the answer contract {#technical-citation-fix}

Initial multilingual acceptance found a course-progress answer that passed token counting but was discarded by citation validation. A subsequent larger request with both progress and syllabus evidence exceeded the allowed input envelope. The evidence established the stage of rejection, while the exact rejected field in the earlier attempt was undetermined.

The historical token diagnostic made the trade-off measurable. A larger draft carrying both progress and syllabus evidence exceeded the allowed input envelope even though the byte-based packer accepted it. The corrected request carried both chunks and counted at 685 tokens including the schema reserve, compared with 2,672 for the rejected larger attempt. The model returned a reference to the recorded progress, the server resolved it to the localized Week 5 anchor, and the answer acknowledged the lack of exercise evidence. These figures describe that specific acceptance case, not a general latency, token or quality benchmark.

## Validation and coordinated delivery {#technical-delivery}

Shared schemas and cross-runtime fixtures exercise the agreement between source parsing, normalized evidence and citations. Isolated PostgreSQL checks cover publication filtering, ready-release selection and revocation. Browser checks cover locale navigation, opening a deep-linked section and the shared CV print path. The earlier multilingual baseline included supported answers, unsupported claims and private-contact refusals.

Review binds the exact canonical source bytes, proposed publication manifest, translated fields, presentation inputs and declared assets. CV review also binds locale PDF inputs and checks the resulting files by digest. Editorial approval and authority to publish that revision are recorded separately. The coordinator derives the reviewed workload, checks the existing eligible release and carries exact identities through corpus admission, a protected source revision, validation, an exact staged artifact and public read-back. Reusing verified PDF bytes does not bypass the checks on the assembled artifact.

An interrupted commit is treated as an uncertain result. The admission journal binds the attempt to the authorization and exact release, and recovery reads the persisted attempt and ready manifest before doing any more provider work. In a PostgreSQL test the commit succeeded and its acknowledgement was lost. A second attempt was blocked and reconciliation found the committed ready release without another embedding request. The deployment coordinator likewise records intent and reconciles the observed result before repeating a remote operation. A staged artifact does not imply public routing changed.

Ordinary correction failure can preserve the previous eligible website, PDFs and ready corpus. A withdrawal changes current authority independently from a replacement build. In isolated testing, a failed replacement after withdrawal left the historical corpus intact but suppressed the withdrawn evidence, and a retained static artifact containing it failed eligibility even with chat disabled. These checks cover both retrieval and retained pages or downloads.

## Current limits and next checks {#technical-limits}

The first hosted project release requires a compatible database migration, a ready corpus in the same vector space, and a read-only readiness and workload assessment.

The project path was exercised with deterministic fixture vectors and real isolated SQL, so those results establish filtering, evidence categories and citation wiring. They do not establish relevance for questions about this project. A useful evaluation would ask why reordering chunks invalidates vectors, whether a real example supports the claimed invariant, and what happens when an acknowledgement is lost. Each test should require the relevant section and inspect whether the answer supports its claim. A query about withheld details should decline, and a cross-language query should lead to the corresponding localized anchor. Exact-match names, broader context and more complex multi-section questions remain areas to measure.
