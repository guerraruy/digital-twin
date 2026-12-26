---
schemaVersion: 1
id: project-aerotest-lab
slug: aerotest-lab
title: AeroTest Lab
sourceLocale: en-US
stack:
  - C#
  - .NET 10
  - ASP.NET Core
  - SignalR
  - UDP
  - TypeScript
  - Next.js
  - Three.js
  - PostgreSQL
provenance: Based on the AeroTest Lab implementation and recorded test results. Screenshots show the public demo in English.
demoUrl: https://aerotest.ruyguerra.dev
screenshots:
  - file: flight.jpg
    sha256: 7528bdc908d471644302f623aca695d7e0500c62043f63ede97b0c6f13cd2565
    alt: Flight view over the Alps with attitude instruments, target controls and trajectory.
  - file: engineering.jpg
    sha256: e5c72af58685b6eeeb6080f64793dfc5e56bddd715f1469d4460ee994bf513e4
    alt: Engineering view with eight sensor markers, the altitude channel and the UDP signal path.
architecture:
  - Desktop or paired phone sends a target via SignalR over WebSockets
  - ASP.NET Core checks control authority and updates the C# flight model
  - Eight virtual sensors feed a bounded queue
  - ATEL v1 datagrams travel over local UDP with controlled fault injection
  - Independent receiver validates each channel and tracks gaps
  - SignalR delivers measurements to Next.js instruments and the Three.js scene
claims:
  technical-architecture: implemented
  technical-flight: implemented
  technical-concurrency: implemented
  technical-protocol: implemented
  technical-continuity: implemented
  technical-authority: implemented
  technical-mobile: implemented
  technical-faults: implemented
  technical-storage: implemented
  technical-testing: documented
translations:
  it-IT:
    section.overview.title:
      sourceTextHash: f82745f8413486e55c821975f8bbd6bc25eaa22e620d4ba1d2c8c6122121e7d4
      text: Panoramica
    section.overview.markdown:
      sourceTextHash: e9aa0823ba529e02fd9e5c6b7021d2a580ae706356cb08399b01aa4ea428d314
      text: Simulatore di volo in tempo reale in C# e .NET. Pilota dal browser o dallo smartphone, interrompi un sensore virtuale e segui il guasto dai pacchetti UDP agli strumenti di bordo.
    section.problem.title:
      sourceTextHash: 15a6d8d2cc22f61b855662fb62098ff6801dee55337f2784910c5db05e941528
      text: Ci si può fidare dell’altimetro?
    section.problem.markdown:
      sourceTextHash: 83b2d24b2676ac3f7eb341756d8eb8f54a54e74ac2143b7a67a43382a9f0a857
      text: Una quota costante può indicare volo livellato, un sensore bloccato o un collegamento interrotto. Questo esercizio di ingegneria aerospaziale permette di distinguere i tre casi con una simulazione semplificata, senza certificazione né impiego su velivoli reali.
    section.functionality.title:
      sourceTextHash: 4530282a2d6af751bcd4c23963d3bfa21b6bbd054801af86c571558fef87e875
      text: Prova una manovra
    section.functionality.markdown:
      sourceTextHash: e788256ed03edb9e88ebae02ffc15fc941241b9e91420edd14fe57923fe4e26d
      text: Imposta una salita, confronta prua e rotta al suolo con vento al traverso e osserva la quota nel pannello tecnico. Scegli uno dei sei guasti e consulta cronologia, campioni mancanti ed esito nel rapporto.
    section.decision.title:
      sourceTextHash: a0079e663238ea3a3a1916ce8bcd082d08f893ca94df01c53a24a53e94a85a49
      text: Comandi e misure distinti
    section.decision.markdown:
      sourceTextHash: 2820fc249ad68b8b1153308fbb5acb943a806acff5adf94d6d2a11ff94249747
      text: Una richiesta di inclinazione laterale di 12° cambia il valore obiettivo. L’aereo sullo schermo si inclina solo quando arrivano misure valide. I socket reali introducono variabilità nei tempi ma rendono visibili perdite che una copia diretta del modello nasconderebbe.
    section.challenge.title:
      sourceTextHash: 1f8e594b11701208da0487710f2f7b08c93631aeecbc01ffcb643f28909f594c
      text: Rilevare la perdita dell’ultimo pacchetto
    section.challenge.markdown:
      sourceTextHash: a844052bf997a0c5e696b791c353c1d3152b3e63747230572701533f64019b09
      text: AT-03 scarta un pacchetto di quota ogni cinque su 100. Il pacchetto 99 non dice nulla sul 100. Dopo un’attesa per gli arrivi tardivi, il test comunica l’ultimo numero di sequenza e il ricevitore può contare tutte le 20 perdite una sola volta.
    section.technical-architecture.title:
      sourceTextHash: faaa2600c288945d8a2abca89d55c0a6b880e26bbad199fc410100c21a5d24b8
      text: Dai comandi al pannello strumenti
    section.technical-architecture.markdown:
      sourceTextHash: b7915da152a3a1a5915432665389e5b8cda3902c197b1d70e3cb879c9290b2b9
      text: |-
        Next.js, React e TypeScript gestiscono le interfacce per computer e smartphone. Due hub SignalR distinti usano WebSocket per i due ruoli. Un unico servizio ASP.NET Core su .NET 10 gestisce stato, autorizzazioni, simulazione, acquisizione e valutazione delle prove di ciascun volo. Il telefono si associa a un volo esistente senza avviare un secondo modello.

        La sessione comunica chi ha il controllo e gli obiettivi accettati separatamente dai dati misurati. Il ricevitore fornisce quota, velocità rispetto all’aria, prua, rollio, beccheggio, velocità verticale, velocità al suolo e rotta al suolo. Three.js usa l’assetto acquisito. Se tutti i sensori tacciono, l’ultimo assetto resta visibile anche con il collegamento di controllo attivo. Se cade la connessione al server, si disabilitano anche i comandi.
    section.technical-flight.title:
      sourceTextHash: 7e71d093501b1906aa452938d6e5723d073d160d79941eebf8c235a7a8791a53
      text: Dinamica di volo e inseguimento degli obiettivi
    section.technical-flight.markdown:
      sourceTextHash: 1cb516e87a5a07eb9f4c010cbd0a723d74c7e9a28357512e7b227c48a61adb46
      text: |-
        Il modello C# parte in volo livellato a 12.000 ft, 250 kt e 358°. Una prua richiesta di 012° dà un errore di +14°. Il regolatore limita la velocità di virata richiesta a 2,5°/s e ricava l’inclinazione dalla velocità e dalla virata richiesta. Il modello aggiorna la prua usando la gravità moltiplicata per la tangente dell’inclinazione e divisa per la velocità in metri al secondo. Il ritorno al comando manuale mantiene inclinazione, beccheggio e velocità correnti. La virata può quindi proseguire finché il pilota non livella l’aereo.

        Lo scarto di quota determina una velocità verticale entro il limite scelto. Il modello la converte in beccheggio e aggiunge perturbazioni riproducibili tramite un seme. Rollio e beccheggio variano al massimo di 6°/s. Dalle componenti est e nord della velocità orizzontale rispetto all’aria, sommate al vento, si ottengono velocità e rotta al suolo. Il vento al traverso può cambiare la rotta a prua costante.
    section.technical-concurrency.title:
      sourceTextHash: b4c6666635250690ee9f7224b0fc1dcb08c0163e43f29f89ca6eb5927be60711
      text: Temporizzazione e sovraccarico
    section.technical-concurrency.markdown:
      sourceTextHash: 9fcdc289d97f06671b598a2c517334a45a41a962b88a2717fc82e5721548e53c
      text: |-
        La simulazione avanza a passi di 10 ms. Se si risveglia dopo 80 ms, esegue cinque degli otto passi dovuti e conta tre passi scartati. Il recupero ha un costo limitato, ma tempo simulato e tempo trascorso possono divergere. Ogni 50 ms è possibile aggiornare il pannello. Un client lento può saltare fotogrammi senza perdere pacchetti dei sensori.

        Un produttore tenta di inserire ogni gruppo di otto valori in un canale .NET da 16 elementi. A coda piena scarta il gruppo in arrivo prima della numerazione dei pacchetti. Due attività asincrone inviano e ricevono dati UDP fuori dalle sezioni critiche. Un lock di sessione serializza comandi e cambi di controllo. Un altro protegge i canali e lo stato della prova. Alla chiusura il servizio annulla le attività e ne attende la fine prima di liberare i socket.
    section.technical-protocol.title:
      sourceTextHash: 7b8b237c45260a11f4c6e59d0ac675b30b918cfe269e9eb22476a4bbec07981c
      text: Telemetria binaria ATEL v1
    section.technical-protocol.markdown:
      sourceTextHash: b7b5aa74c925f1eb9e1ec0f1812adf4a5f5ee7321fa688800d8973964fd51b7f
      text: |-
        Una coppia di socket connessi in loopback mantiene UDP interno al servizio. Ogni datagramma di 56 byte trasporta un canale. L’intestazione ATEL indica versione, canale e lunghezza. Seguono UUID di sessione, sequenza di canale a 32 bit, tempo monotono di origine in microsecondi, passo logico e valore in doppia precisione, in ordine di rete. Il CRC-32 sui primi 52 byte rileva alterazioni senza autenticare il mittente.

        Dopo i controlli su formato e sessione, il ricevitore scarta tempi futuri, campioni più vecchi di 350 ms, passi non validi, valori non finiti e misure fuori intervallo. AT-04 invia una quota di 45.001 ft codificata correttamente. Il checksum è valido ma la quota supera il limite di 45.000 ft, quindi l’istante dell’ultima ricezione valida resta invariato.
    section.technical-continuity.title:
      sourceTextHash: 24c8214ccd22dc2b1a11ffcaffe898147f839de94f496b1d1512df792b84a74b
      text: Riordino, età delle misure e jitter
    section.technical-continuity.markdown:
      sourceTextHash: 14e22808641d2239fd4aaf18ebd62a2a264302dd09e14a75f4f7b49c5a83dfa9
      text: |-
        Ricevere 41 e poi 43 apre una lacuna provvisoria. Un 42 coerente può colmarla senza riportare indietro la visualizzazione o azzerare l’età della misura. La lacuna diventa perdita dopo 250 ms o quando esce dalle 16 posizioni precedenti. Il confronto modulare gestisce il ritorno a zero della sequenza. La soppressione intenzionale alla fonte consuma un numero di sequenza e ha un contatore separato dalle perdite di trasporto.

        Solo un avanzamento valido azzera l’età. Dopo 100 ms la misura è in ritardo, a 500 ms diventa indisponibile. Il jitter è la media degli scarti assoluti tra gli intervalli di ricezione con avanzamento e i 10 ms nominali. Uno stesso aggiornamento può riunire misure di passi diversi. Contare gli aggiornamenti a schermo falserebbe la frequenza di acquisizione.

        Dopo aver atteso eventuali pacchetti in ritardo, il test AT-03 comunica al ricevitore l’ultimo numero di sequenza atteso, così da permettergli di rilevare la perdita dell’ultimo pacchetto anche se non ne arrivano altri.
    section.technical-authority.title:
      sourceTextHash: 722831639ffeb50930e9c9ee73e0ce2f6c11130c705c62e1380f752fb9d904c6
      text: Chi può inviare comandi?
    section.technical-authority.markdown:
      sourceTextHash: d970fd983bd0d0128b9bb66a20971d1acd1d2b9d98f85de1d380a7964a370304
      text: |-
        Il computer crea un invito monouso valido due minuti. Lo smartphone rimuove il frammento dall’URL e riscatta l’invito. L’associazione vincola una connessione, ma occorre trasferire esplicitamente il controllo dal computer. Il server verifica chiamante, sessione, ruolo e versione dell’autorizzazione sotto lo stesso lock che regola la scadenza. Conoscere l’etichetta del volo non conferisce diritti.

        Una cache limitata restituisce la risposta originale per una richiesta identica entro la stessa autorizzazione e i limiti di frequenza. Riutilizzare un ID con parametri diversi genera un conflitto. Una sequenza obsoleta sconosciuta viene respinta. Così un nuovo tentativo di avvio non provoca un secondo guasto. Il cambio di controllo azzera sequenza e cache e invalida i comandi precedenti.
    section.technical-mobile.title:
      sourceTextHash: f0171abe6e12add43cdec031fdda00992894aa3d7bd4e6136307c565333c28d8
      text: Movimento dello smartphone e perdita del controllo
    section.technical-mobile.markdown:
      sourceTextHash: e7c1049201d6b0ecc45b2eb60f2d3ea0305e2e7d5edeb26c482520c4ebb8cdfb
      text: |-
        Il telefono trasforma gli angoli di orientamento in inclinazione rispetto allo schermo, calibra una posizione neutra stabile e applica un filtro esponenziale con costante di tempo di 85 ms. Una zona morta attenua i piccoli movimenti. Gli obiettivi restano entro ±32° di rollio e ±10° di beccheggio. In assenza dei sensori di movimento si possono usare i comandi tattili.

        Un telefono fermo può generare pochi eventi. Un segnale indipendente rinnova il controllo ogni 500 ms. Dopo due secondi senza rinnovo, il server fa scadere il controllo prima di elaborare comandi tardivi. Il computer connesso riprende il controllo mantenendo l’ultimo obiettivo. Servono una nuova associazione e un nuovo trasferimento.
    section.technical-faults.title:
      sourceTextHash: 26fe61ad410288e935d57f2f0758971bffe362d720609690a5f32d4ccfaf134e
      text: Sei prove di guasto e relativi esiti
    section.technical-faults.markdown:
      sourceTextHash: f8159ee81b3848fcdf9afe1383749a5c5cd3db48f23e2a009183dba7308c9db3
      text: |-
        Si applica un solo disturbo alla volta. AT-01 interrompe la quota per cinque secondi e verifica che l’allarme di perdita del segnale scatti 500–600 ms dopo l’ultima ricezione valida. AT-02 ritarda la quota di 200 ms per cinque secondi e verifica un incremento mediano di 150–250 ms. AT-03 omette un pacchetto ogni cinque su 100. AT-04 verifica il rifiuto di un singolo valore fuori intervallo.

        AT-05 mantiene la quota costante per tre secondi. Se la variazione netta della quota di riferimento è inferiore a 30 ft, la prova è inconcludente perché la lettura potrebbe indicare volo livellato. Il modello offre un riferimento senza colmare le lacune. AT-06 interrompe tutte e otto le sorgenti per tre secondi per verificare perdita e ripristino indipendentemente dalla connessione WebSocket.
    section.technical-storage.title:
      sourceTextHash: 85a686b71cac44d6e4a272188f1d4557997fb95c8ea0db06b5f23a2068d30b21
      text: Salvare un rapporto senza bloccare l’acquisizione
    section.technical-storage.markdown:
      sourceTextHash: a72373b0c3c5f7e3d4a79ecbc2d04a7ddfedeb1c4ace4fb2d8baac9c8b37279a
      text: |-
        La scrittura dei rapporti passa per una coda limitata fuori dal ciclo di volo. L’adattatore PostgreSQL usa EF Core e Npgsql per inserire la prova e i record collegati in una transazione. Se un nuovo tentativo incontra lo stesso ID, un nuovo contesto confronta le impronte. Contenuti uguali sono riconosciuti come identici. In caso di conflitto resta l’esito originale. Coda piena o archivio indisponibile possono lasciare una prova conclusa senza salvataggio. Un arresto improvviso può perdere le scritture in attesa.

        Un cookie firmato del browser consente di verificare l’accesso. Le query richiedono un verificatore corrispondente e un rapporto ancora valido. Le 24 ore decorrono dalla fine della prova e la lettura non le prolunga. Lo smartphone associato non ottiene accesso. Chi condivide il profilo del browser sul computer condivide anche l’accesso. La riproduzione segue eventi e lacune registrati senza inviare comandi né ricalcolare l’esito. Il ritorno al volo in diretta richiede un nuovo stato aggiornato.
    section.technical-testing.title:
      sourceTextHash: a7949013fcc528eddf0be70fe0fd0ea64b423a6c926e7ac3329497473d77af2b
      text: Quando una prova funzionale superata non basta
    section.technical-testing.markdown:
      sourceTextHash: cb0669ace0f058474e9e928f55f6820852d79754327195f55358ab64efbb7a17
      text: |-
        I test di acquisizione accettano un campione di esattamente 350 ms e ne respingono uno più vecchio di un microsecondo. Le prove distinguono il risultato funzionale del guasto dalla continuità degli altri canali. In un caso controllato di AT-05, le misure degli altri sette canali hanno raggiunto insieme un’età di 100 ms. La verifica del blocco è riuscita ma l’integrità è venuta meno e l’esito complessivo è stato FAIL. Il successivo ripristino non cancella la violazione.

        Una prova di integrazione separata in ambiente ospitato ha registrato due esecuzioni di AT-01. Esito e lacuna di quota sono rimasti visibili dopo il riavvio del browser. Un profilo indipendente non ha potuto recuperare nessuno dei due rapporti. La prova emulava i comandi da smartphone. Dimostra quel caso di recupero e isolamento senza attestare capacità sotto carico prolungato o garanzie di tempo reale deterministico.
    architecture.0:
      sourceTextHash: f376657445a4edf5adceadb6e97e93c86c69f2cc83b9b895d6499a169ef404c0
      text: Il computer o lo smartphone associato invia un comando tramite SignalR su WebSocket
    architecture.1:
      sourceTextHash: aec52e7de2fb17a801851e56b706fbcffa9b95a11a1c7e3773ce4805531054de
      text: ASP.NET Core verifica chi ha il controllo e aggiorna il modello di volo in C#
    architecture.2:
      sourceTextHash: 97c4404468f093c6dc23a69a75ece7215555e323744abd80104e9184a19a48e4
      text: Otto sensori virtuali alimentano una coda a capacità limitata
    architecture.3:
      sourceTextHash: a9b2ce80b3177a55a0756725c58e075d059ff0852ffc86eda02d16b2049d644e
      text: I datagrammi ATEL v1 viaggiano su UDP locale con iniezione controllata di guasti
    architecture.4:
      sourceTextHash: 286aeed55fedf6cbea672125aae7095efd5f698d0f7ea2358ce3c0a174427aff
      text: Un ricevitore indipendente convalida i canali e rileva le lacune
    architecture.5:
      sourceTextHash: 9c73c516c22687807a62f38df4fb20852d2f3836de1f68bdfdecb2e340e6d509
      text: SignalR trasmette le misure agli strumenti in Next.js e alla scena Three.js
    screenshot.flight.jpg:
      sourceTextHash: e76b1c88cbdaeb17c0d767ad4f04d4696b64d09c8a4cc91269669fdb21166cec
      text: Vista di volo sulle Alpi con strumenti di assetto, comandi e traiettoria.
    screenshot.engineering.jpg:
      sourceTextHash: d859dc68eb2374891f22487e2777881e923237e7c964480d43b6a580794349dd
      text: Vista tecnica con otto sensori, canale di quota e percorso del segnale UDP.
    provenance:
      sourceTextHash: 76d6fc71225d7dfe94e887f4f94cb174b655bc3954f49c4cf3cecf438d6732c7
      text: Basato sull’implementazione di AeroTest Lab e sui risultati documentati delle prove. Le schermate mostrano la demo pubblica in inglese.
  pt-BR:
    section.overview.title:
      sourceTextHash: f82745f8413486e55c821975f8bbd6bc25eaa22e620d4ba1d2c8c6122121e7d4
      text: Visão geral
    section.overview.markdown:
      sourceTextHash: e9aa0823ba529e02fd9e5c6b7021d2a580ae706356cb08399b01aa4ea428d314
      text: Simulador de voo em tempo real em C# e .NET. Pilote pelo navegador ou celular, interrompa um sensor virtual e acompanhe a falha dos pacotes UDP aos instrumentos de bordo.
    section.problem.title:
      sourceTextHash: 15a6d8d2cc22f61b855662fb62098ff6801dee55337f2784910c5db05e941528
      text: O altímetro é confiável?
    section.problem.markdown:
      sourceTextHash: 83b2d24b2676ac3f7eb341756d8eb8f54a54e74ac2143b7a67a43382a9f0a857
      text: Uma altitude constante pode indicar voo nivelado, sensor travado ou perda de comunicação. Este exercício de engenharia aeroespacial permite distinguir os três casos em uma simulação simplificada, sem certificação nem uso operacional em aeronaves.
    section.functionality.title:
      sourceTextHash: 4530282a2d6af751bcd4c23963d3bfa21b6bbd054801af86c571558fef87e875
      text: Experimente um teste em voo
    section.functionality.markdown:
      sourceTextHash: e788256ed03edb9e88ebae02ffc15fc941241b9e91420edd14fe57923fe4e26d
      text: Programe uma subida, compare proa e trajetória no solo com vento lateral e inspecione a altitude no painel de engenharia. Escolha uma das seis falhas e confira a sequência de eventos, as amostras ausentes e o resultado no relatório.
    section.decision.title:
      sourceTextHash: a0079e663238ea3a3a1916ce8bcd082d08f893ca94df01c53a24a53e94a85a49
      text: Comandos e medições independentes
    section.decision.markdown:
      sourceTextHash: 2820fc249ad68b8b1153308fbb5acb943a806acff5adf94d6d2a11ff94249747
      text: Um comando de inclinação lateral de 12° altera o valor desejado. A aeronave na tela só se inclina à medida que chegam leituras válidas. O uso de sockets reais introduz variação nos tempos, mas revela perdas que uma cópia direta do modelo esconderia.
    section.challenge.title:
      sourceTextHash: 1f8e594b11701208da0487710f2f7b08c93631aeecbc01ffcb643f28909f594c
      text: Detectar a perda do último pacote
    section.challenge.markdown:
      sourceTextHash: a844052bf997a0c5e696b791c353c1d3152b3e63747230572701533f64019b09
      text: O AT-03 descarta um em cada cinco pacotes de altitude num total de 100. O pacote 99 nada diz sobre o 100. Após aguardar possíveis atrasos, o teste informa o último número de sequência para que o receptor conte as 20 perdas uma única vez.
    section.technical-architecture.title:
      sourceTextHash: faaa2600c288945d8a2abca89d55c0a6b880e26bbad199fc410100c21a5d24b8
      text: Dos comandos ao painel de voo
    section.technical-architecture.markdown:
      sourceTextHash: b7915da152a3a1a5915432665389e5b8cda3902c197b1d70e3cb879c9290b2b9
      text: |-
        Next.js, React e TypeScript compõem as interfaces para computador e celular. Dois hubs SignalR usam WebSockets para separar os papéis. Um único serviço ASP.NET Core em .NET 10 gerencia estado, permissões, simulação, aquisição e avaliação dos testes de cada voo. O celular entra em um voo existente sem executar outro modelo.

        A sessão comunica quem tem o controle e os valores aceitos separadamente das medições. O receptor fornece altitude, velocidade no ar, proa, rolagem, arfagem, velocidade vertical, velocidade no solo e direção da trajetória no solo. O Three.js usa a atitude medida. Se todos os sensores pararem, a última atitude permanece visível mesmo com a conexão de controle ativa. A perda da conexão com o servidor também desabilita os comandos.
    section.technical-flight.title:
      sourceTextHash: 7e71d093501b1906aa452938d6e5723d073d160d79941eebf8c235a7a8791a53
      text: Dinâmica de voo e acompanhamento de metas
    section.technical-flight.markdown:
      sourceTextHash: 1cb516e87a5a07eb9f4c010cbd0a723d74c7e9a28357512e7b227c48a61adb46
      text: |-
        O modelo em C# começa em voo nivelado a 12.000 pés, 250 kt e 358°. Uma proa desejada de 012° resulta em erro de +14°. O controlador limita a taxa de curva solicitada a 2,5°/s e calcula a inclinação com base na velocidade e nessa taxa. O modelo atualiza a proa usando a gravidade multiplicada pela tangente da inclinação e dividida pela velocidade em metros por segundo. Ao voltar ao modo manual, o modelo mantém inclinação, arfagem e velocidade atuais. A curva pode continuar até o piloto nivelar a aeronave.

        O erro de altitude determina uma velocidade vertical sujeita ao limite escolhido. O modelo a converte em arfagem e acrescenta perturbações reproduzíveis por uma semente. Rolagem e arfagem variam no máximo 6°/s. A soma do vento às componentes leste e norte da velocidade horizontal no ar fornece a velocidade e a direção da trajetória no solo. O vento lateral pode alterar a trajetória com proa constante.
    section.technical-concurrency.title:
      sourceTextHash: b4c6666635250690ee9f7224b0fc1dcb08c0163e43f29f89ca6eb5927be60711
      text: Temporização e sobrecarga
    section.technical-concurrency.markdown:
      sourceTextHash: 9fcdc289d97f06671b598a2c517334a45a41a962b88a2717fc82e5721548e53c
      text: |-
        A simulação avança em passos de 10 ms. Ao retomar após 80 ms, executa cinco dos oito passos pendentes e contabiliza três descartes. Isso limita o trabalho de recuperação, mas o tempo simulado pode divergir do tempo decorrido. O painel pode ser atualizado a cada 50 ms. Um cliente lento pode pular quadros sem perder pacotes dos sensores.

        Um produtor tenta inserir cada conjunto de oito valores em um canal .NET de 16 posições. Se a fila estiver cheia, descarta o conjunto recebido antes da numeração dos pacotes. Duas tarefas assíncronas enviam e recebem dados UDP fora das seções críticas. Um bloqueio de sessão serializa comandos e mudanças de controle. Outro protege os canais e o estado do teste. Ao encerrar, o serviço cancela as tarefas e aguarda o término antes de liberar os sockets.
    section.technical-protocol.title:
      sourceTextHash: 7b8b237c45260a11f4c6e59d0ac675b30b918cfe269e9eb22476a4bbec07981c
      text: Telemetria binária ATEL v1
    section.technical-protocol.markdown:
      sourceTextHash: b7b5aa74c925f1eb9e1ec0f1812adf4a5f5ee7321fa688800d8973964fd51b7f
      text: |-
        Um par de sockets conectados em loopback mantém o UDP dentro do serviço. Cada datagrama de 56 bytes transporta um canal. O cabeçalho ATEL indica versão, canal e tamanho. Em seguida vêm o UUID da sessão, a sequência de 32 bits do canal, o tempo monotônico de origem em microssegundos, o passo lógico e um valor de precisão dupla, em ordem de rede. O CRC-32 sobre os primeiros 52 bytes detecta corrupção sem autenticar o remetente.

        Após verificar formato e sessão, o receptor rejeita horários futuros, amostras com mais de 350 ms, passos inválidos, valores não finitos e leituras fora da faixa. O AT-04 envia uma altitude de 45.001 pés corretamente codificada. A soma de verificação é válida, mas a altitude excede o teto de 45.000 pés e o instante da última recepção válida permanece inalterado.
    section.technical-continuity.title:
      sourceTextHash: 24c8214ccd22dc2b1a11ffcaffe898147f839de94f496b1d1512df792b84a74b
      text: Reordenação, idade das leituras e jitter
    section.technical-continuity.markdown:
      sourceTextHash: 14e22808641d2239fd4aaf18ebd62a2a264302dd09e14a75f4f7b49c5a83dfa9
      text: |-
        Receber 41 e depois 43 abre uma lacuna provisória. Um 42 coerente pode preenchê-la sem fazer o painel retroceder nem zerar a idade da leitura. A lacuna vira perda após 250 ms ou quando sai das 16 posições anteriores. A comparação modular trata a volta da sequência a zero. A supressão intencional na origem consome um número de sequência e tem contador próprio, separado das perdas de transporte.

        Só um avanço válido zera a idade. Após 100 ms a leitura está atrasada e aos 500 ms fica indisponível. O jitter é a média dos desvios absolutos dos intervalos entre recepções que avançam a sequência em relação aos 10 ms nominais. Um quadro pode reunir leituras de passos diferentes. Contar atualizações da tela distorceria a taxa de aquisição.

        Após aguardar possíveis atrasos, o teste AT-03 informa ao receptor o último número de sequência esperado para que ele possa detectar a perda do último pacote mesmo que nenhum outro chegue depois.
    section.technical-authority.title:
      sourceTextHash: 722831639ffeb50930e9c9ee73e0ce2f6c11130c705c62e1380f752fb9d904c6
      text: Quem pode enviar comandos?
    section.technical-authority.markdown:
      sourceTextHash: d970fd983bd0d0128b9bb66a20971d1acd1d2b9d98f85de1d380a7964a370304
      text: |-
        O computador cria um convite de uso único válido por dois minutos. O celular remove o fragmento da URL e resgata o convite. O pareamento vincula uma conexão, mas o computador precisa transferir o controle explicitamente. O servidor verifica solicitante, sessão, papel e versão da autorização sob o mesmo bloqueio que controla a expiração. Conhecer o rótulo do voo não concede acesso.

        Um cache limitado devolve a resposta original para uma repetição idêntica dentro da mesma autorização e do limite de frequência. Reutilizar o ID com parâmetros diferentes gera conflito. Uma sequência antiga desconhecida é rejeitada. Assim, repetir o pedido de início não injeta outra falha. A troca de controle reinicia a sequência, limpa o cache e invalida comandos anteriores.
    section.technical-mobile.title:
      sourceTextHash: f0171abe6e12add43cdec031fdda00992894aa3d7bd4e6136307c565333c28d8
      text: Movimento do celular e perda de controle
    section.technical-mobile.markdown:
      sourceTextHash: e7c1049201d6b0ecc45b2eb60f2d3ea0305e2e7d5edeb26c482520c4ebb8cdfb
      text: |-
        O celular converte os ângulos de orientação em inclinação relativa à tela, calibra uma posição neutra estável e aplica suavização exponencial com constante de tempo de 85 ms. Uma zona morta reduz pequenos movimentos. Os comandos ficam dentro de ±32° de rolagem e ±10° de arfagem. O controle por toque é uma alternativa quando os sensores de movimento estão indisponíveis.

        Um celular parado pode gerar poucos eventos. Um sinal independente renova o controle a cada 500 ms. Após dois segundos sem renovação, o servidor encerra a concessão antes de processar entradas atrasadas. O computador conectado retoma o controle preservando o último valor solicitado. É preciso parear o celular e transferir o controle novamente.
    section.technical-faults.title:
      sourceTextHash: 26fe61ad410288e935d57f2f0758971bffe362d720609690a5f32d4ccfaf134e
      text: Seis testes de falha e seus resultados
    section.technical-faults.markdown:
      sourceTextHash: f8159ee81b3848fcdf9afe1383749a5c5cd3db48f23e2a009183dba7308c9db3
      text: |-
        O sistema aplica uma perturbação por vez. O AT-01 interrompe a altitude por cinco segundos e verifica se o alerta de perda de sinal ocorre de 500 a 600 ms após a última recepção válida. O AT-02 atrasa a altitude em 200 ms por cinco segundos e verifica um aumento mediano de 150 a 250 ms. O AT-03 omite um em cada cinco pacotes de um conjunto de 100. O AT-04 testa a rejeição de um único valor fora da faixa.

        O AT-05 mantém a altitude constante por três segundos. Se a variação líquida da altitude de referência for inferior a 30 pés, o teste é inconclusivo porque o voo nivelado poderia explicar a leitura. O modelo serve de referência sem preencher lacunas. O AT-06 interrompe as oito fontes por três segundos para testar a perda e a recuperação independentemente da conexão WebSocket.
    section.technical-storage.title:
      sourceTextHash: 85a686b71cac44d6e4a272188f1d4557997fb95c8ea0db06b5f23a2068d30b21
      text: Como salvar um relatório sem bloquear a aquisição
    section.technical-storage.markdown:
      sourceTextHash: a72373b0c3c5f7e3d4a79ecbc2d04a7ddfedeb1c4ace4fb2d8baac9c8b37279a
      text: |-
        A gravação de relatórios passa por uma fila limitada fora do ciclo de voo. O adaptador PostgreSQL usa EF Core e Npgsql para inserir a execução e os registros associados em uma transação. Se uma nova tentativa encontrar o mesmo ID, um novo contexto compara as impressões digitais. Conteúdos iguais são reconhecidos como idênticos. Um conflito preserva o resultado original. Fila cheia ou armazenamento indisponível podem deixar um teste concluído sem gravação. Uma parada abrupta pode perder gravações pendentes.

        Um cookie assinado do navegador permite verificar o acesso. As consultas exigem um verificador correspondente e um relatório válido. As 24 horas contam a partir da conclusão e a leitura não prorroga o prazo. O celular pareado não recebe acesso. Quem compartilha o perfil do navegador no computador também compartilha o acesso. A reprodução segue eventos e lacunas registrados sem enviar comandos nem recalcular o resultado. A volta ao vivo solicita um novo retrato do estado atual.
    section.technical-testing.title:
      sourceTextHash: a7949013fcc528eddf0be70fe0fd0ea64b423a6c926e7ac3329497473d77af2b
      text: Quando o sucesso funcional não basta
    section.technical-testing.markdown:
      sourceTextHash: cb0669ace0f058474e9e928f55f6820852d79754327195f55358ab64efbb7a17
      text: |-
        Os testes de aquisição aceitam uma amostra com exatamente 350 ms e rejeitam outra um microssegundo mais velha. Os testes separam o resultado funcional da falha injetada da continuidade dos demais canais. Em um caso controlado do AT-05, as leituras dos outros sete canais atingiram juntas a idade de 100 ms. A verificação do congelamento passou, mas a integridade falhou e o resultado geral foi FAIL. A recuperação posterior não apaga a violação.

        Um teste de integração separado em ambiente hospedado registrou duas execuções do AT-01. O resultado e a lacuna de altitude sobreviveram à reinicialização do navegador. Um perfil independente não conseguiu recuperar nenhum dos dois relatórios. O teste emulou os comandos por celular. O resultado demonstra esse caso específico de recuperação e isolamento, sem comprovar capacidade sob carga contínua ou garantias de tempo real estrito.
    architecture.0:
      sourceTextHash: f376657445a4edf5adceadb6e97e93c86c69f2cc83b9b895d6499a169ef404c0
      text: Computador ou celular pareado envia um comando via SignalR sobre WebSocket
    architecture.1:
      sourceTextHash: aec52e7de2fb17a801851e56b706fbcffa9b95a11a1c7e3773ce4805531054de
      text: ASP.NET Core verifica quem tem o controle e atualiza o modelo de voo em C#
    architecture.2:
      sourceTextHash: 97c4404468f093c6dc23a69a75ece7215555e323744abd80104e9184a19a48e4
      text: Oito sensores virtuais alimentam uma fila de capacidade limitada
    architecture.3:
      sourceTextHash: a9b2ce80b3177a55a0756725c58e075d059ff0852ffc86eda02d16b2049d644e
      text: Datagramas ATEL v1 trafegam por UDP local com injeção controlada de falhas
    architecture.4:
      sourceTextHash: 286aeed55fedf6cbea672125aae7095efd5f698d0f7ea2358ce3c0a174427aff
      text: Receptor independente valida os canais e identifica lacunas
    architecture.5:
      sourceTextHash: 9c73c516c22687807a62f38df4fb20852d2f3836de1f68bdfdecb2e340e6d509
      text: SignalR entrega as medições aos instrumentos em Next.js e à cena em Three.js
    screenshot.flight.jpg:
      sourceTextHash: e76b1c88cbdaeb17c0d767ad4f04d4696b64d09c8a4cc91269669fdb21166cec
      text: Vista de voo sobre os Alpes com instrumentos de atitude, controles e trajetória.
    screenshot.engineering.jpg:
      sourceTextHash: d859dc68eb2374891f22487e2777881e923237e7c964480d43b6a580794349dd
      text: Painel de engenharia com oito sensores, canal de altitude e percurso do sinal UDP.
    provenance:
      sourceTextHash: 76d6fc71225d7dfe94e887f4f94cb174b655bc3954f49c4cf3cecf438d6732c7
      text: Com base na implementação do AeroTest Lab e nos resultados documentados dos testes. As capturas mostram a demonstração pública em inglês.
---

## Overview {#overview}

A real-time flight simulator in C# and .NET. Fly from a browser or phone, interrupt a virtual sensor and trace the fault from UDP packets to cockpit instruments.

## Can the altimeter be trusted? {#problem}

A steady altitude can mean level flight, a frozen sensor or a broken link. This aerospace engineering exercise makes those cases observable in a simplified simulation. It has no certification or operational aircraft role.

## Try a flight test {#functionality}

Set a climb, compare heading with ground track in a crosswind, then inspect altitude in Engineering. Choose one of six faults and review the event timeline, missing samples and verdict in the report.

## Separate commands from measurements {#decision}

A request for 12° of bank changes a target. The aircraft on screen rolls only as validated readings arrive. Sending virtual sensor data through real sockets adds scheduling variability but exposes losses that a direct copy from the model would hide.

## Detect a missing final packet {#challenge}

AT-03 drops every fifth altitude packet out of 100. Packet 99 reveals nothing about packet 100. The test supplies the final sequence number after allowing for late arrivals, so the receiver can count all 20 losses exactly once.

## From pilot input to the dashboard {#technical-architecture}

Next.js, React and TypeScript provide the desktop and phone interfaces. Separate SignalR hubs use WebSockets for the two roles. One ASP.NET Core service on .NET 10 owns each flight’s state, command permissions, simulation, acquisition and test decisions. A controller joins an existing flight. It never runs a second model.

The session publishes ownership and accepted targets separately from measured frames. The receiver supplies altitude, airspeed, heading, roll, pitch, vertical speed, ground speed and ground track. Three.js uses acquired attitude. During a total sensor outage the last pose holds even if the control connection is healthy. Losing the backend also disables commands.

## Flight dynamics and target tracking {#technical-flight}

The C# model starts level at 12,000 ft, 250 kt and 358°. Tracking 012° produces a signed error of +14°. The controller limits the requested turn to 2.5°/s and derives bank from speed and turn rate. The model updates heading using gravity times the tangent of bank divided by speed in metres per second. Returning to manual captures current bank, pitch and speed, so a turn can continue until the pilot levels out.

Altitude error drives a climb rate capped by the selected limit. The model converts that rate to pitch and adds seeded disturbances. Roll and pitch change by at most 6°/s. Projecting horizontal airspeed onto east and north axes and adding wind gives ground speed and track. Crosswind can therefore change track while heading stays fixed.

## Real-time scheduling and overload {#technical-concurrency}

The simulation advances in 10 ms steps. On waking 80 ms behind, it runs five of eight due steps and counts three discarded steps. This bounds catch-up work at the cost of letting simulated time diverge from elapsed time. The dashboard gets a display opportunity every 50 ms. A slow client can skip intermediate frames without losing sensor packets.

One producer tries to enqueue each set of eight values in a 16-frame .NET channel. A full queue drops the incoming frame before packet numbers are assigned. Separate asynchronous workers send and receive UDP outside the locks. The session lock serializes authority changes and commands. The acquisition lock protects channel and test state. Shutdown cancels and joins the workers before releasing the sockets.

## ATEL v1 binary telemetry {#technical-protocol}

A pair of connected loopback sockets keeps UDP inside the service. Each 56-byte datagram carries one channel. The ATEL header identifies version, channel and length. It precedes the session UUID, a 32-bit channel sequence, monotonic source time in microseconds, logical step and a double-precision value in network byte order. CRC-32 covers the first 52 bytes and detects corruption without authenticating the sender.

After checking the envelope and session, the receiver rejects future timestamps, samples older than 350 ms, invalid steps, nonfinite values and readings outside channel limits. AT-04 sends a correctly encoded 45,001 ft altitude. It passes the checksum but exceeds the 45,000 ft ceiling, so the last valid reception time stays unchanged.

## Reordering, freshness and jitter {#technical-continuity}

Receiving 41 then 43 opens a provisional gap. A consistent 42 can close it without rolling the display back or refreshing its age. A gap becomes a loss after 250 ms or when it falls outside the preceding 16 positions. Modular sequence comparisons handle wraparound. Intentional source suppression consumes a sequence number and has its own counter, distinct from transport loss.

Only a valid advance resets age. After 100 ms the reading is delayed, and at 500 ms it becomes unavailable. Jitter averages the absolute difference between consecutive advancing reception intervals and the nominal 10 ms. A display frame combines the latest readings, which may come from different steps. Counting screen updates would misrepresent acquisition rates.

After allowing for late arrivals, the AT-03 test gives the receiver the final expected sequence number so it can detect a missing last packet even if no later packet arrives.

## Who can issue a command? {#technical-authority}

The desktop creates a single-use invitation valid for two minutes. The phone clears the URL fragment and redeems the invitation. Pairing binds a connection, but the desktop must explicitly transfer control. The server checks the caller, session, role and current authority epoch under the same lock used to expire access. Knowing the flight label gives no permission.

A bounded cache returns the original reply for an exact retry within the current grant and rate limit. Reusing an ID with different parameters causes a conflict. An unknown stale sequence is rejected. This prevents a repeated start request from injecting a second fault. A change of authority resets the sequence and cache and invalidates earlier commands.

## Phone motion and loss of control {#technical-mobile}

The phone transforms orientation angles into screen-relative tilt, calibrates a stable neutral pose and applies time-dependent exponential smoothing with an 85 ms time constant. A dead zone limits small movements. Targets stay within ±32° of roll and ±10° of pitch. Touch control offers an alternative when motion is unavailable.

A stationary phone can send few sensor events. A separate heartbeat renews control every 500 ms. After two seconds without renewal the server expires the lease before processing late input. The connected desktop resumes control with the previous target intact. The phone needs a new pairing and handoff.

## Six fault experiments and their verdicts {#technical-faults}

One disturbance runs at a time. AT-01 interrupts altitude for five seconds and checks for a signal-loss alert 500–600 ms after the last valid reception. AT-02 delays altitude by 200 ms for five seconds and checks a median increase of 150–250 ms. AT-03 omits every fifth packet in a set of 100. AT-04 tests rejection of a single out-of-range value.

AT-05 holds altitude constant for three seconds. If the reference altitude changes by less than 30 ft net, the result is inconclusive because steady flight could explain the reading. The model serves as a test reference without filling gaps. AT-06 stops all eight sources for three seconds to exercise loss and recovery independently of WebSocket connectivity.

## Saving a report without stalling acquisition {#technical-storage}

Report writes leave the flight loop through a bounded queue. The PostgreSQL adapter uses EF Core and Npgsql to insert a run and its related records in one transaction. If a retry collides with an existing run ID, a fresh context compares fingerprints. Matching content counts as identical. A conflict preserves the original verdict. A full queue or unavailable store can leave a completed test unsaved. An abrupt shutdown can lose pending writes.

A signed browser cookie supports access checks. Queries require the matching verifier and an unexpired report. The 24-hour window starts at completion and reads do not extend it. A paired phone gains no report access. Sharing the desktop browser profile shares access. Replay follows recorded events and gaps without sending commands or recalculating the decision. Returning to live requests a new snapshot.

## How a functional pass can still fail {#technical-testing}

The acquisition tests accept a sample exactly 350 ms old and reject one a microsecond older. The scenario tests separate the injected fault’s functional result from continuity on unaffected channels. In a controlled AT-05 case, seven other channels reached 100 ms of age together. The freeze check passed, but integrity failed and the overall verdict was FAIL. Later recovery cannot erase that violation.

A separate hosted integration exercise recorded two AT-01 runs. The verdict and altitude gap survived a browser restart. An independent browser profile could retrieve neither report. That exercise emulated phone input. It establishes a specific recovery and isolation result, without demonstrating sustained capacity or hard real-time guarantees.
