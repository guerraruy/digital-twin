---
schemaVersion: 1
id: project-italiano-in-pratica
slug: italiano-in-pratica
title: Italiano in Pratica
sourceLocale: en-US
stack:
  - Next.js
  - React
  - TypeScript
  - Supabase
  - PostgreSQL
provenance: Based on the application’s implementation and public guest experience. The app is in Italian.
demoUrl: https://italiano.ruyguerra.dev/
screenshots:
  - file: presente.jpg
    sha256: 551fd203fd662d52c8be2a2db01ada3bcdb59f877c1dc0ce5803af2c7e1d7770
    alt: Present tense of andare with vado, vai, va and andiamo filled in and two forms left to try.
  - file: lesson.jpg
    sha256: 0114c2fb7ca95e0a56a7f1a0eb69bf57cb1066b3846c86b4c47b2da2bbe2aa31
    alt: Italian lesson comparing Spero che tu venga with Spero di venire.
  - file: catalog.jpg
    sha256: 09eb916c3ab5570bf760faaf75564016627257156af02e6e8393e5b432ba9c54
    alt: Exercise catalog with topics including the subjunctive and verb conjugation, each with a button to set up a quiz.
architecture:
  - Open the exercise linked from a lesson
  - The server selects questions from a published revision
  - The browser displays the questions without the answer key
  - Submit answers with the signed attempt
  - The server grades against the original revision
  - Review corrections and see whether the result was saved
claims:
  technical-lessons: implemented
  technical-versions: implemented
  technical-grading: implemented
  technical-conjugations: implemented
  technical-progress: implemented
  technical-sync: implemented
  technical-recovery: implemented
translations:
  it-IT:
    section.overview.title:
      sourceTextHash: f82745f8413486e55c821975f8bbd6bc25eaa22e620d4ba1d2c8c6122121e7d4
      text: Panoramica
    section.overview.markdown:
      sourceTextHash: 6f5ff7ccd7f5b4c4d785ff156ca7e8543903f884942465662556357e8b04e205
      text: Un’app per studiare l’italiano con lezioni di grammatica, esercizi con correzione e pratica delle coniugazioni. Chi studia può segnare le lezioni da ripassare e tenere traccia delle risposte corrette per ogni forma verbale.
    section.problem.title:
      sourceTextHash: c13b8b14122dc561bf7c121e156c098daea8550992036e88f31826973ec5f597
      text: Quando cambia il soggetto?
    section.problem.markdown:
      sourceTextHash: 331283de7752757f078c7d4efe9c12a730534a91ed3e1c743b431715ea13b1eb
      text: In *Spero che tu venga* i due verbi hanno soggetti diversi. In *Spero di venire* hanno lo stesso soggetto. Il confronto aiuta a capire quando usare il congiuntivo e quando scegliere l’infinito.
    section.functionality.title:
      sourceTextHash: a93ab5edb368a6d3bb3975408f94032339278422bd6d7c73cee19f7cd96d5c3e
      text: Prova il presente di andare
    section.functionality.markdown:
      sourceTextHash: 2f7a01fea28dfceeb23119ad00832935d8f1c8b80df25e20b432a49a543ee66b
      text: Scegli *andare* e il presente indicativo. Parti da *io vado* e *tu vai*, poi prova con *noi*. Verifica le risposte tutte insieme e riprova con le forme che hai lasciato in bianco.
    section.decision.title:
      sourceTextHash: 442d5a5d386878759acaf430d18a8a6009355fc783801242189c53e4a537c3fc
      text: Due modi di verificare le risposte
    section.decision.markdown:
      sourceTextHash: cfbe58835a3303de7aa7141becaee410978043312f736539c601b3cd8047ddb9
      text: Nello studio delle coniugazioni puoi controllare le forme nel browser senza prendere un voto. Nei test il server mostra le soluzioni solo dopo la consegna, insieme alle correzioni e alle eventuali spiegazioni.
    section.challenge.title:
      sourceTextHash: 8ec24053666a2d9f47ee42d2affb9e1c3ab2bcabd4cca64c5f6b781c31a00da9
      text: E se una domanda cambia?
    section.challenge.markdown:
      sourceTextHash: cf60d28ef441369a936af7b89f6f5bd639d954f7d88e046d4f148a59e26555ef
      text: Una modifica durante il test potrebbe cambiare la risposta corretta. Ogni tentativo rimane legato alla versione vista da chi ha iniziato il test, anche se nel frattempo ne viene pubblicata un’altra.
    section.technical-lessons.title:
      sourceTextHash: f5d3368e9e44e8240a9e75f19cf2f737faced4da1a2ea52279a25d089b875cff
      text: Ripasso delle lezioni ed esercizi collegati
    section.technical-lessons.markdown:
      sourceTextHash: 5d0a1ffa9924d0ab966c68e373b82aa4cd1d069ddd54376108c549b9f308c7c0
      text: |-
        La lezione su *che* con il congiuntivo e *di* con l’infinito rimanda a un’edizione precisa di *Congiuntivo e infinito*. L’app cerca nel catalogo pubblico l’identificativo dell’esercizio e il numero dell’edizione. Il collegamento appare solo se l’edizione contiene domande. La stessa associazione permette di tornare alla lezione, che resta leggibile anche se il catalogo non risponde.

        Chi studia può segnare la lezione come studiata e scegliere una valutazione tra *Da ripassare*, *Da consolidare* e *Acquisita*. È un’autovalutazione. Per le coniugazioni, una cronologia separata registra automaticamente gli esiti delle ultime cinque verifiche con risposta non vuota per ogni forma.
    section.technical-versions.title:
      sourceTextHash: 3d58bbef7a1d010fa761c75a4c577ac5a27e266da2e84d49984681f5fef08f46
      text: Quale versione viene corretta?
    section.technical-versions.markdown:
      sourceTextHash: 729370e0fa00bcd0b2f836e1e27a6ea00f391f9b0a919523fa80d0ac45bf05ab
      text: All’avvio del test il server Next.js seleziona le domande da un’edizione pubblicata. Firma i dati del tentativo, tra cui la revisione, l’ordine delle domande e gli identificativi delle opzioni, li associa alla sessione del browser e fissa una scadenza. Al browser arrivano i quesiti e le opzioni senza le soluzioni. Alla consegna il server verifica firma, sessione e scadenza prima di recuperare da Supabase le soluzioni di quella revisione. Se le domande non sono più disponibili, la correzione si interrompe.
    section.technical-grading.title:
      sourceTextHash: e36cb9b0cfae0ead5c9fea2bef5969d11f4d58fb835fd1d32e8d1494c1140236
      text: Come il server verifica le risposte
    section.technical-grading.markdown:
      sourceTextHash: 83b2d903caf5cc1fff23eb4b8a08256d8b985f697d002e54cff8a0cc9c92ae99
      text: Il server richiede una voce per ogni domanda del test, anche se la risposta è vuota. Rifiuta le domande duplicate e le opzioni che non appartengono alla domanda. Nella scelta multipla confronta gli identificativi delle opzioni, così l’ordine di presentazione può cambiare. Per le risposte scritte normalizza Unicode, maiuscole e spazi sia nella risposta sia nelle varianti ammesse. Ad esempio, *Sono Andato* può corrispondere a *sono andato*, mentre *e* ed *è* restano distinte. Una risposta vuota conta come errore.
    section.technical-conjugations.title:
      sourceTextHash: a3ca60ed1b5502092b4c6afe670193c5bd9a70ee0295947339b1dc87ccd48244
      text: Come si costruisce la tabella di un verbo
    section.technical-conjugations.markdown:
      sourceTextHash: f92f75d50357f3304b233149177dffc81adcb52f260d8b8769cbcb29dc12f1ba
      text: Si scelgono verbi e tempi. L’app costruisce le tabelle a partire dalle forme pubblicate e riunisce le varianti ammesse per la stessa casella. Propone un tempo solo se sono disponibili tutte le forme richieste. Il presente indicativo di *andare* ha sei caselle, tra cui *io vado* e *noi andiamo*. L’imperativo ha tabelle distinte per le forme affermative e negative, mentre il gerundio non ha persona. Il browser riceve le forme ammesse per verificare l’intera selezione in una volta sola.
    section.technical-progress.title:
      sourceTextHash: a3f429f58abea82b51e0f3f4808efd7dfa6c3f7c562b2641c164caed44fa14e2
      text: Le ultime cinque verifiche per ogni forma
    section.technical-progress.markdown:
      sourceTextHash: b2fa061785f0765f291bf48e6f66226f8522b7eb47502f9c21354e3305a16185
      text: Per ogni forma verbale si conservano gli esiti delle ultime cinque verifiche con una risposta non vuota. La cronologia distingue verbo, tempo, forma affermativa o negativa e, quando prevista, persona. Alla sesta verifica di *io vado* si sostituisce il risultato più vecchio, senza modificare la cronologia di *tu vai*. Lasciare un campo vuoto o premere *Riprova* non aggiunge esiti. Si registra soltanto se la risposta era corretta, senza conservare il testo digitato né assegnare un voto.
    section.technical-sync.title:
      sourceTextHash: 4cc7131de073f17b0c00d5451235e9ec728bea3a531e2de5a0b8de767d7e4985
      text: Progressi degli ospiti e sincronizzazione
    section.technical-sync.markdown:
      sourceTextHash: b6bec9f5420771f711a1eb1af884b6751c1837d99d06068d9822af51a0a726ca
      text: Per chi studia come ospite, i risultati delle coniugazioni restano nel browser in uso. Se il salvataggio locale fallisce, un avviso segnala che i nuovi risultati resteranno solo nella pagina aperta. Per gli account verificati e approvati, la sincronizzazione prevede un secondo controllo sul server con le forme pubblicate. Ogni aggiornamento fa riferimento alla versione della cronologia consultata. Se un’altra sessione la modifica nel frattempo, l’app richiede i dati aggiornati e invita a controllarli prima di riprovare.
    section.technical-recovery.title:
      sourceTextHash: 49608d1b45cf07b0d9a5a6a2eea12a87ba8514236d8029cec2bbda5eb555fbe1
      text: Se il salvataggio del test non è confermato
    section.technical-recovery.markdown:
      sourceTextHash: 27763cc3a57171a13cfd3d85093b0a98d9bb68746a32e81ec4f2587d68a1435b
      text: La correzione del test e il salvataggio sono due passaggi distinti. Gli ospiti ricevono le correzioni senza che il tentativo venga salvato. Per registrare il risultato di uno studente, il server controlla che l’account sia ancora lo stesso e abbia i requisiti necessari. Se manca la conferma del salvataggio, lo studente può continuare a leggere le correzioni e riprovare con lo stesso tentativo e le stesse risposte. Alla scadenza le correzioni restano visibili, ma l’interfaccia blocca ulteriori richieste di salvataggio.
    architecture.0:
      sourceTextHash: 3cd2c535a4bd057ffbd1c189d1a5dbdd52c130b006c68bf51a6ed8a7c962c40b
      text: Apri l’esercizio collegato alla lezione
    architecture.1:
      sourceTextHash: 98bb377aa1c210ee00da71fba8bcb872363eb4181f09409d20f266ca6e2d663c
      text: Il server seleziona le domande da una revisione pubblicata
    architecture.2:
      sourceTextHash: 4aabc509367ffbc1b0163dd75f64a1e7238a1c41ee0dbe68fdeb2ca2f14015d0
      text: Il browser mostra le domande senza le soluzioni
    architecture.3:
      sourceTextHash: 8bdd9e1da88cb261205b587cf75a81ad3af332032ea9916b9a3b67d8e69f37a1
      text: Invia le risposte insieme ai dati firmati del tentativo
    architecture.4:
      sourceTextHash: 5264d3d39bc2d01cf63b9cbc811d37aef84b0f155cecc321674a21956c172daa
      text: Il server corregge le risposte usando la revisione iniziale
    architecture.5:
      sourceTextHash: 0155b87a5c3b3597aa30508cf3fed9ba70d71c7a8bde3e1e1bef58b7db6cc719
      text: Consulta le correzioni e controlla se il risultato è stato salvato
    screenshot.presente.jpg:
      sourceTextHash: c5bf8a4dccc5a57f51e66691892378b6c6d89fccac51f27b2c8051ef8d6605a9
      text: Presente indicativo di andare con vado, vai, va e andiamo già inseriti e due forme da completare.
    screenshot.lesson.jpg:
      sourceTextHash: 031a0f670708efe9f68277db73ebf4dbdbadccf8cb9f20f103c7a48cb2608456
      text: Lezione che mette a confronto Spero che tu venga e Spero di venire.
    screenshot.catalog.jpg:
      sourceTextHash: fa38a1b79c4a55272a6ea17779784964f851029b8c1e957c55380e5b6d44ad3c
      text: Catalogo degli esercizi sul congiuntivo, sulle coniugazioni e su altri argomenti, con i pulsanti per preparare i test.
    provenance:
      sourceTextHash: 6676cb2b43007f266547d0df2cd87867f0a5195139f7cf260bddeaff3c7d6750
      text: Descrizione basata sull’implementazione e sulle schermate pubbliche accessibili come ospite. L’app è in italiano.
  pt-BR:
    section.overview.title:
      sourceTextHash: f82745f8413486e55c821975f8bbd6bc25eaa22e620d4ba1d2c8c6122121e7d4
      text: Visão geral
    section.overview.markdown:
      sourceTextHash: 6f5ff7ccd7f5b4c4d785ff156ca7e8543903f884942465662556357e8b04e205
      text: Aplicativo para estudar italiano com lições de gramática, exercícios com correção e treino de conjugação. O aluno pode marcar as lições que precisa revisar e acompanhar os acertos por forma verbal.
    section.problem.title:
      sourceTextHash: c13b8b14122dc561bf7c121e156c098daea8550992036e88f31826973ec5f597
      text: Quando o sujeito muda?
    section.problem.markdown:
      sourceTextHash: 331283de7752757f078c7d4efe9c12a730534a91ed3e1c743b431715ea13b1eb
      text: Compare *Spero che tu venga* (espero que você venha) com *Spero di venire* (espero ir). A lição mostra como identificar o sujeito de cada verbo ajuda a escolher entre o subjuntivo e o infinitivo.
    section.functionality.title:
      sourceTextHash: a93ab5edb368a6d3bb3975408f94032339278422bd6d7c73cee19f7cd96d5c3e
      text: Pratique o presente de andare
    section.functionality.markdown:
      sourceTextHash: 2f7a01fea28dfceeb23119ad00832935d8f1c8b80df25e20b432a49a543ee66b
      text: Escolha *andare* no presente do indicativo. Comece com *io vado* e *tu vai* e tente completar a forma de *noi*. Confira as respostas de uma só vez e pratique de novo as formas que deixou em branco.
    section.decision.title:
      sourceTextHash: 442d5a5d386878759acaf430d18a8a6009355fc783801242189c53e4a537c3fc
      text: Duas formas de conferir as respostas
    section.decision.markdown:
      sourceTextHash: cfbe58835a3303de7aa7141becaee410978043312f736539c601b3cd8047ddb9
      text: Na prática de conjugação, você confere as formas no navegador sem receber nota. Nos testes, o servidor só revela o gabarito após o envio, com as correções e as explicações disponíveis.
    section.challenge.title:
      sourceTextHash: 8ec24053666a2d9f47ee42d2affb9e1c3ab2bcabd4cca64c5f6b781c31a00da9
      text: E se uma questão mudar?
    section.challenge.markdown:
      sourceTextHash: cf60d28ef441369a936af7b89f6f5bd639d954f7d88e046d4f148a59e26555ef
      text: Uma edição durante o teste pode mudar a resposta correta. Cada tentativa fica vinculada à versão que o aluno viu no início, mesmo que outra seja publicada nesse intervalo.
    section.technical-lessons.title:
      sourceTextHash: f5d3368e9e44e8240a9e75f19cf2f737faced4da1a2ea52279a25d089b875cff
      text: Revisão das lições e exercícios relacionados
    section.technical-lessons.markdown:
      sourceTextHash: 5d0a1ffa9924d0ab966c68e373b82aa4cd1d069ddd54376108c549b9f308c7c0
      text: |-
        A lição sobre *che* com o subjuntivo e *di* com o infinitivo leva a uma edição específica de *Congiuntivo e infinito*. O aplicativo consulta o catálogo público pelo identificador do exercício e pelo número da edição. O link só aparece se a edição tiver questões. Essa mesma associação permite voltar à lição, que continua disponível se a consulta falhar.

        O aluno pode marcar a lição como estudada e se autoavaliar escolhendo entre *Da ripassare*, *Da consolidare* ou *Acquisita*. Na prática de conjugação, um histórico separado registra automaticamente os resultados das últimas cinco verificações com resposta preenchida para cada forma verbal.
    section.technical-versions.title:
      sourceTextHash: 3d58bbef7a1d010fa761c75a4c577ac5a27e266da2e84d49984681f5fef08f46
      text: Qual versão vale na correção?
    section.technical-versions.markdown:
      sourceTextHash: 729370e0fa00bcd0b2f836e1e27a6ea00f391f9b0a919523fa80d0ac45bf05ab
      text: Ao iniciar o teste, o servidor Next.js seleciona questões de uma edição publicada. Ele assina os dados da tentativa, incluindo a versão, a ordem das questões e os identificadores das alternativas, vincula a tentativa à sessão do navegador e define um prazo de validade. O navegador recebe os enunciados e as opções sem o gabarito. No envio, o servidor verifica a assinatura, a sessão e a validade antes de buscar no Supabase o gabarito daquela versão. Se as questões estiverem indisponíveis, a correção é interrompida.
    section.technical-grading.title:
      sourceTextHash: e36cb9b0cfae0ead5c9fea2bef5969d11f4d58fb835fd1d32e8d1494c1140236
      text: Como o servidor avalia as respostas
    section.technical-grading.markdown:
      sourceTextHash: 83b2d903caf5cc1fff23eb4b8a08256d8b985f697d002e54cff8a0cc9c92ae99
      text: O servidor espera uma entrada por questão do teste, mesmo quando a resposta fica em branco. Rejeita questões duplicadas e alternativas que não pertencem à questão. Na múltipla escolha, compara os identificadores das opções, o que permite embaralhá-las. Nas respostas escritas, normaliza a representação Unicode, as maiúsculas e os espaços tanto na resposta quanto nas variantes aceitas. Assim, *Sono Andato* pode corresponder a *sono andato*, mas *e* e *è* continuam distintos. Uma resposta em branco conta como erro.
    section.technical-conjugations.title:
      sourceTextHash: a3ca60ed1b5502092b4c6afe670193c5bd9a70ee0295947339b1dc87ccd48244
      text: Como se monta a tabela de conjugação
    section.technical-conjugations.markdown:
      sourceTextHash: f92f75d50357f3304b233149177dffc81adcb52f260d8b8769cbcb29dc12f1ba
      text: Depois que o aluno escolhe os verbos e os tempos, o aplicativo monta as tabelas com as formas publicadas e reúne as variantes aceitas para cada campo. Um tempo verbal só fica disponível se todas as formas necessárias estiverem presentes. O presente do indicativo de *andare* tem seis campos, entre eles *io vado* e *noi andiamo*. O imperativo tem tabelas separadas para as formas afirmativas e negativas. Já o gerúndio não varia por pessoa. O navegador recebe as formas aceitas para conferir toda a seleção de uma vez.
    section.technical-progress.title:
      sourceTextHash: a3f429f58abea82b51e0f3f4808efd7dfa6c3f7c562b2641c164caed44fa14e2
      text: As últimas cinco verificações de cada forma
    section.technical-progress.markdown:
      sourceTextHash: b2fa061785f0765f291bf48e6f66226f8522b7eb47502f9c21354e3305a16185
      text: Para cada forma verbal, o histórico guarda os resultados das últimas cinco verificações com resposta preenchida. Ele separa verbo, tempo, forma afirmativa ou negativa e, quando se aplica, pessoa gramatical. A sexta verificação de *io vado* substitui o resultado mais antigo dessa forma sem alterar o histórico de *tu vai*. Deixar o campo em branco ou clicar em *Riprova* não acrescenta resultados. O histórico registra apenas acertos e erros, sem guardar o texto digitado nem gerar nota.
    section.technical-sync.title:
      sourceTextHash: 4cc7131de073f17b0c00d5451235e9ec728bea3a531e2de5a0b8de767d7e4985
      text: Progresso de visitantes e sincronização
    section.technical-sync.markdown:
      sourceTextHash: b6bec9f5420771f711a1eb1af884b6751c1837d99d06068d9822af51a0a726ca
      text: Para visitantes, os resultados das conjugações ficam no navegador atual. Se o armazenamento local falhar, um aviso informa que os novos resultados só vão durar enquanto a página estiver aberta. Para contas verificadas e aprovadas, a sincronização prevê uma nova conferência das respostas no servidor com base nas formas publicadas. Cada atualização indica a versão do histórico consultado. Se outra sessão já tiver alterado os dados, o aplicativo solicita a versão atual e pede ao aluno que confira o progresso antes de tentar novamente.
    section.technical-recovery.title:
      sourceTextHash: 49608d1b45cf07b0d9a5a6a2eea12a87ba8514236d8029cec2bbda5eb555fbe1
      text: Quando não há confirmação de que o teste foi salvo
    section.technical-recovery.markdown:
      sourceTextHash: 27763cc3a57171a13cfd3d85093b0a98d9bb68746a32e81ec4f2587d68a1435b
      text: O teste é corrigido antes de ser salvo. Visitantes recebem a correção sem que a tentativa seja gravada. Para salvar o resultado de um aluno, o servidor confirma que a mesma conta continua conectada e atende aos requisitos. Se não houver confirmação do salvamento, o aluno pode consultar as correções e tentar salvar de novo a mesma tentativa com as mesmas respostas. Quando o prazo expira, a interface mantém as correções visíveis e bloqueia novos pedidos de salvamento.
    architecture.0:
      sourceTextHash: 3cd2c535a4bd057ffbd1c189d1a5dbdd52c130b006c68bf51a6ed8a7c962c40b
      text: Abra o exercício indicado na lição
    architecture.1:
      sourceTextHash: 98bb377aa1c210ee00da71fba8bcb872363eb4181f09409d20f266ca6e2d663c
      text: O servidor seleciona questões de uma versão publicada
    architecture.2:
      sourceTextHash: 4aabc509367ffbc1b0163dd75f64a1e7238a1c41ee0dbe68fdeb2ca2f14015d0
      text: O navegador exibe as questões sem o gabarito
    architecture.3:
      sourceTextHash: 8bdd9e1da88cb261205b587cf75a81ad3af332032ea9916b9a3b67d8e69f37a1
      text: Envie as respostas com os dados assinados da tentativa
    architecture.4:
      sourceTextHash: 5264d3d39bc2d01cf63b9cbc811d37aef84b0f155cecc321674a21956c172daa
      text: O servidor corrige as respostas com a versão inicial
    architecture.5:
      sourceTextHash: 0155b87a5c3b3597aa30508cf3fed9ba70d71c7a8bde3e1e1bef58b7db6cc719
      text: Confira as correções e veja se o resultado foi salvo
    screenshot.presente.jpg:
      sourceTextHash: c5bf8a4dccc5a57f51e66691892378b6c6d89fccac51f27b2c8051ef8d6605a9
      text: Presente do indicativo de andare com vado, vai, va e andiamo preenchidos e duas formas para completar.
    screenshot.lesson.jpg:
      sourceTextHash: 031a0f670708efe9f68277db73ebf4dbdbadccf8cb9f20f103c7a48cb2608456
      text: Lição em italiano que compara Spero che tu venga e Spero di venire.
    screenshot.catalog.jpg:
      sourceTextHash: fa38a1b79c4a55272a6ea17779784964f851029b8c1e957c55380e5b6d44ad3c
      text: Catálogo de exercícios sobre o subjuntivo, conjugação verbal e outros temas, com opções para preparar cada teste.
    provenance:
      sourceTextHash: 6676cb2b43007f266547d0df2cd87867f0a5195139f7cf260bddeaff3c7d6750
      text: Descrição baseada na implementação e nas telas públicas disponíveis para visitantes. O aplicativo é em italiano.
---

## Overview {#overview}

An app for learning Italian through grammar lessons, exercises with feedback and conjugation practice. Learners can flag lessons for review and track how often they get each verb form right.

## When does the subject change? {#problem}

Compare *Spero che tu venga* (I hope you’ll come) with *Spero di venire* (I hope to come). The lesson shows how identifying the subject of each verb helps you choose between the subjunctive and the infinitive.

## Try the present tense of andare {#functionality}

Choose *andare* and the present indicative. Start with *io vado* and *tu vai*, then try *noi*. Check your answers together and go back to any forms you skipped.

## Two ways to check an answer {#decision}

Conjugation practice lets you check forms in the browser without taking a graded quiz. In a quiz, the server holds back the answers until you submit, then returns corrections and any available explanations.

## What if a question changes? {#challenge}

An edit made halfway through a quiz could change the right answer. Each attempt stays tied to the version the learner saw, even when a newer one is published.

## Lesson review and related exercises {#technical-lessons}

The lesson on *che* with the subjunctive and *di* with the infinitive links to a specific edition of *Congiuntivo e infinito*. The app checks the exercise identifier and edition number against the public catalog. It shows the link only if that edition has questions. The same mapping leads back to the lesson, which stays readable if the catalog is unavailable.

Learners can mark a lesson as studied and choose their own rating of *Da ripassare*, *Da consolidare* or *Acquisita*. Conjugation practice automatically keeps the last five nonblank checks for each form in a separate history.

## Which version gets graded? {#technical-versions}

When a quiz starts, the Next.js server selects questions from a published edition. It signs a record of the revision, question order and option identifiers, ties it to the browser session and sets an expiry time. The browser receives the prompts and choices without the answer key. On submission, the server verifies the signature, session and expiry before fetching grading data from Supabase for that exact revision. If those questions are unavailable, grading stops.

## How the server checks answers {#technical-grading}

The server expects one entry per quiz question, even for a blank answer. It rejects duplicate questions and choices that don’t belong to the question. Multiple-choice grading compares option identifiers, so shuffling choices preserves the answer. For written answers, it normalizes Unicode, case and spacing on both sides before comparing the text with the accepted variants. For example, *Sono Andato* can match *sono andato*, but *e* and *è* stay distinct. A blank answer counts as incorrect.

## Building a conjugation table {#technical-conjugations}

The learner chooses verbs and tenses. The app builds each table from published forms, combining accepted variants for the same position. It offers a tense only when the required forms are complete. The present indicative of *andare* has six positions, including *io vado* and *noi andiamo*. The imperative has separate affirmative and negative tables, while the gerund has no person. This practice mode sends accepted forms to the browser so learners can check the whole selection at once.

## The last five checks for each form {#technical-progress}

Conjugation practice keeps the last five checks with a nonblank answer for each form. The history separates verbs, tenses, affirmative and negative forms, and grammatical persons where applicable. Checking *io vado* six times replaces its oldest result without changing the history for *tu vai*. Leaving a field blank or selecting *Riprova* adds nothing. The history records whether each answer was correct, without storing the typed text or adding a quiz grade.

## Guest progress and account sync {#technical-sync}

Guests keep conjugation results in the current browser. If local storage fails, the app warns that new results will last only on the open page. For verified, approved accounts, the sync code rechecks answers on the server against published forms before saving the outcomes. Each update refers to the version of the history that the learner saw. If another session changes it first, the app requests fresh data and asks the learner to review progress before trying again.

## When a quiz result cannot be saved {#technical-recovery}

Grading and saving a quiz are separate steps. Guests receive corrections without a saved attempt. To save a student’s result, the server checks that the same eligible account is still signed in. If the save is uncertain, the learner can keep reading the corrections and retry with the same attempt and answers. Once the attempt expires, the interface keeps the corrections visible and blocks another save request.
