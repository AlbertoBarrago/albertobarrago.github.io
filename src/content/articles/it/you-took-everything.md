---
title: Avete preso tutto. Ora chiudete i rubinetti.
date: 2026-12-28
tags: opinion, ai, privacy, anthropic
label: Testo assistito da AI, rivisto dall’autore
---

Se vi chiedessi di mandarmi l’elenco delle porte aperte sul vostro computer per verificare che siate davvero voi a leggere questo articolo, quanto ci mettereste a chiudere la pagina?

Io la chiuderei subito. Eppure, quando installo un assistente di programmazione, sono capace di passare mezz’ora a scegliere il modello e trenta secondi a decidere a quali dati dargli accesso. È anche per questo che la vicenda di Claude Desktop mi ha fatto incazzare.

## Cosa voleva sapere Claude Desktop

Il 27 dicembre Addy Osmani, che lavora a Claude Code, ha [confermato pubblicamente](https://x.com/addyosmani/status/2137276318526148657) che Anthropic aveva avviato un test su alcuni account di Claude Desktop per individuare chi gestiva account in massa e rivendeva l’accesso al servizio. Il test è stato disattivato. In un [secondo intervento](https://x.com/addyosmani/status/2137377593381032216), Osmani ha precisato di non aver partecipato alla modifica e di averne sollecitato la disattivazione appena ne era venuto a conoscenza.

Vale la pena leggere [l’analisi tecnica di LiteLoaderCC](https://github.com/LiteLoaderCC/claude-risk-control-report/blob/main/README.en.md). In una prova offline su Windows, il componente chiamato *Umber Finch* ha prodotto un rapporto con 136 campi. Tra le informazioni che poteva interrogare c’erano identificativi della macchina, nomi utente, stato dell’antivirus e porte di rete aperte.

Quel rapporto descrive ciò che il software poteva rilevare. Da solo non ci dice quali dati siano arrivati ai server di Anthropic dai computer degli utenti. Osmani ha dichiarato che il test non leggeva le chat. Al 28 dicembre, come [riporta The Next Web](https://thenextweb.com/news/claude-desktop-hidden-device-check-umber-finch-anthropic), restavano aperte domande sulla portata del test e sulla conservazione dei dati.

Ed è proprio qui che la spiegazione di Osmani mi sembra insufficiente. Capisco benissimo perché Anthropic voglia fermare chi rivende gli account. Vorrei capire perché, per verificare il mio abbonamento, debba poter sapere quali porte ho aperte sulla macchina su cui lavoro. Quale abuso permette di distinguere quel dato? Quanto a lungo serve? Chi può vederlo? Perché ho dovuto aspettare che qualcuno smontasse l’applicazione per farmi queste domande?

## Cosa c’entra la Cina?

A proposito della Cina, devo distinguere due vicende. I controlli sulla possibile localizzazione in Cina riguardavano un precedente episodio di Claude Code. Attribuire a Osmani la tesi che *Umber Finch* servisse a fermare i bot cinesi sarebbe scorretto.

La battaglia contro la copia dei modelli, però, esiste. In un [documento sulla distillazione](https://www.anthropic.com/news/detecting-and-preventing-distillation-attacks), Anthropic ha accusato tre laboratori cinesi di aver generato oltre 16 milioni di interazioni con Claude attraverso circa 24.000 account fraudolenti. Lo scopo, secondo l’azienda, era usare le risposte di Claude per addestrare modelli concorrenti.

Prendiamo per buona, per un momento, l’intera ricostruzione di Anthropic. Che cosa cambia, esattamente, nel mio diritto di sapere cosa fa il suo software sul mio computer?

## Il valore di una risposta

Penso a uno sviluppatore che passa un sabato a riprodurre un bug, trova la causa e pubblica la soluzione. Dieci righe di codice e due paragrafi per spiegare perché funzionano. La parte costosa di quella risposta è il sabato.

Per anni abbiamo pubblicato risposte del genere perché qualcun altro potesse risparmiarsi quel sabato. Io continuo a credere che sia una delle cose migliori che abbiamo fatto come comunità. Mi pesa vedere quanto facilmente quella disponibilità venga interpretata come un’autorizzazione a farne qualsiasi cosa.

Poi la risposta la produce un modello, qualcuno la raccoglie su larga scala per costruire un prodotto concorrente e improvvisamente siamo tutti in grado di capire quanto lavoro ci sia dietro, quanto sia costato e quanto sia importante decidere chi possa riutilizzarla.

**Mi piacerebbe che la stessa sensibilità fosse riservata al sabato di quello sviluppatore.**

Per i libri abbiamo un caso concreto. Nel giugno 2025, in [*Bartz v. Anthropic*](https://www.copyright.gov/fair-use/summaries/Bartz-v-Anthropic-PBC-787-F-Supp-3d-1007-ND-Cal-2025.pdf), il tribunale federale della California settentrionale ha ritenuto che l’uso delle copie per addestrare i modelli rientrasse nel *fair use*. Ha escluso da quella tutela la raccolta di copie pirata per costruire la biblioteca digitale interna di Anthropic. Trovo utile questa distinzione. Dire a cosa ti serve un libro lascia ancora aperta la domanda su come te lo sei procurato.

## Anche noi abbiamo alimentato questi modelli

Abbiamo consegnato alle aziende qualcosa che difficilmente avrebbero trovato sul web. Quando un assistente sbaglia e gli rispondo con un caso di test che dimostra l’errore, gli sto fornendo il problema, una soluzione sbagliata e un criterio per riconoscerne una corretta. E spesso pago un abbonamento per farlo.

Che cosa succede a quel materiale dipende dal prodotto e dalle impostazioni. Vale la pena leggere quello che dichiarano le aziende.

- [Anthropic](https://privacy.claude.com/en/articles/12109829-how-do-i-change-my-model-improvement-privacy-settings) permette agli utenti dei piani personali di scegliere se autorizzare l’uso delle chat e delle sessioni di programmazione per migliorare Claude.
- [OpenAI](https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance) può usare i contenuti dei servizi individuali per addestrare i modelli. Si può disattivare questo utilizzo per le nuove conversazioni. Per i prodotti aziendali e le API l’impostazione predefinita è diversa.
- [Meta](https://about.fb.com/news/2025/04/making-ai-work-harder-for-europeans/) ha annunciato per l’Unione europea l’uso delle interazioni con Meta AI e dei contenuti pubblici condivisi dagli adulti, prevedendo la possibilità di opporsi.

Queste policy non dimostrano che un mio specifico prompt sia finito in un addestramento. E la raccolta di dati sul dispositivo è una questione distinta. Il filo che le lega, per me, è chi ha il potere di stabilire le condizioni dello scambio.

## Chiudere i rubinetti

Mi sono stancato di vedere le grandi aziende tecnologiche americane presentarsi come la soluzione ai problemi che hanno contribuito a creare. Hanno costruito una parte del loro vantaggio sulla disponibilità del lavoro di milioni di persone in tutto il mondo. Oggi, quando quel vantaggio è minacciato, ci chiedono di affidarci a loro anche per decidere quali controlli siano accettabili.

È qui che mi preoccupa il peso delle lobby. Quando un’azienda sostiene che proteggere il proprio vantaggio commerciale serva a proteggere tutti noi, vorrei che a valutare quella tesi fosse qualcuno che non guadagna un dollaro dalla sua accettazione. Lo pretenderei anche se l’azienda avesse sede a Pechino.

Da sviluppatore mi aspetto una cosa molto concreta. Prima di attivare un controllo del genere, pubblicate quali informazioni volete raccogliere, spiegate a cosa serve ogni dato, dichiarate cosa esce dal computer e quando lo cancellate. Se il controllo è indispensabile per usare il servizio, ditemelo prima che lo installi. Così posso scegliere se il vostro prodotto vale il prezzo che mi state chiedendo, abbonamento compreso.

Abbiamo dato accesso ai nostri dati con una leggerezza disarmante. Mi ci metto dentro anch’io. Ora ne paghiamo le conseguenze.

La prossima volta che un assistente mi farà risparmiare un sabato, vorrei ricordarmi di chiedere anche di chi era quel sabato.

Happy coding a tutti.
