/* The words of the legal pages and of the three pages a person lands on by accident.
   Every sentence is a pair, [English, Portuguese]. { soon: pair } and { open: pair } hold what is true in one state only: before the app
   opens, or once it has. {name} is a blank the owner fills, [[risk|Risk]] a link to a page, <<url|label>> a link out.
   A section is { id, h, body }, and { at: 'soon' } or { at: 'open' } where the whole of it holds in one state only; js/legal.js draws { list }, { table }, { fields }, { falls } and { links }.
   Portuguese says these pages without a "tu", since the subject is law and data; only Contact says "tu", because it asks somebody to write. */
POC.legalWords = {
  /** Said word for word on more than one page (docs/LEGAL.md §5). */
  fixed: {
    status: ['Proof of Calm is not registered with or supervised by any financial supervisor, and no investor-compensation or deposit-protection scheme covers crypto-assets.', 'O Proof of Calm não está registado junto de nenhum supervisor financeiro nem sujeito a qualquer supervisão financeira, e nenhum sistema de indemnização dos investidores ou de proteção de depósitos cobre os criptoativos.'],
    scams: ['Proof of Calm never offers you an investment and never asks for your seed phrase, a private key, an exchange’s API key or login, or for coins or money to buy them.', 'O Proof of Calm nunca oferece um investimento e nunca pede a frase de recuperação, uma chave privada, a chave de API ou os dados de acesso de uma corretora, nem moedas, nem dinheiro para as comprar.'],
    age: ['Proof of Calm is for people aged 18 or over and is not directed at children.', 'O Proof of Calm destina-se a pessoas com 18 anos ou mais e não se dirige a crianças.'],
  },
  names: { terms: ['Terms', 'Termos'], privacy: ['Privacy', 'Privacidade'], risk: ['Risk', 'Risco'], cookies: ['Cookies', 'Cookies'], contact: ['Contact', 'Contacto'] },
  version: ['Version of {date}', 'Versão de {date}'],
  siblings: ['Legal pages', 'Páginas legais'],
  blanks: {
    date: ['date', 'data'], name: ['name', 'nome'], legalForm: ['legal form', 'forma jurídica'], address: ['address', 'morada'], email: ['email', 'email'], nif: ['tax number', 'número fiscal'],
    privacyEmail: ['privacy email', 'email de privacidade'], dsaEmail: ['email for the Digital Services Act', 'email para o Regulamento dos Serviços Digitais'],
    mailHost: ['mail host, its country, and how long it keeps its mail logs', 'fornecedor de email, o país e o tempo durante o qual conserva os registos'],
    stores: ['here follows today’s list of what the earlier version keeps, each thing with its reason and for how long', 'aqui segue a lista de hoje do que a versão anterior guarda, cada coisa com a razão e o prazo'],
    /* VAT number, register entry and manager are optional: a page shows no line for a field that is empty */
    vat: null, register: null, manager: null,
  },

  terms: {
    lead: ['What Proof of Calm does and does not do, who provides it, what it costs, and the law that applies.', 'O que o Proof of Calm faz e o que não faz, quem o fornece, quanto custa e que lei se aplica.'],
    index: true,
    sections: [
      { id: 'who', h: ['Who provides it', 'Quem o fornece'], body: [
        ['{name}, {legalForm}, {address}, provides Proof of Calm. [[contact|Contact]] has every way to write.', '{name}, {legalForm}, {address}, fornece o Proof of Calm. A página [[contact|Contacto]] tem todas as formas de escrever.'],
      ] },
      { id: 'what', h: ['What it is and is not', 'O que é e o que não é'], body: [
        ['Proof of Calm is software for keeping a record of the crypto a person buys to hold.', 'O Proof of Calm é um software para manter o registo da cripto que se compra para guardar.'],
        { soon: ['The app is not open yet. Until it opens, the site has a calculator, a list of what to keep, a guide to tax in Portugal, and these pages.', 'A aplicação ainda não abriu. Até abrir, o site tem uma calculadora, uma lista do que guardar, um guia do IRS e estas páginas.'] },
        { open: ['In the app you write down each purchase, sale, and transfer, or read them from an exchange’s file. It shows what you invested, what that is worth at the last daily close, how long you have held each purchase, and the day it turns a year older. In Portugal it also shows the day each purchase turns 365 days old, with the rule and its source.', 'Na aplicação escreve-se cada compra, venda e transferência, ou lê-se o ficheiro de uma corretora. A aplicação mostra quanto foi investido, quanto vale ao último preço de fecho, há quanto tempo se tem cada compra e o dia em que ela faz mais um ano. Em Portugal mostra também o dia em que cada compra faz 365 dias, com a regra e a fonte.'] },
        { open: ['Units that are not typed or read from a file are worked out from the close of the day of the purchase, and marked as an estimate.', 'As unidades que não forem escritas nem lidas de um ficheiro são calculadas com o preço de fecho do dia da compra e ficam marcadas como estimativa.'] },
        { open: ['It can also hold a plan that you set: one coin, one amount, and one day of the month, as a reminder. It buys nothing.', 'Pode guardar também um plano: uma moeda, um montante e um dia do mês, definidos por quem o usa, como lembrete. Não compra nada.'] },
        ['It is not an exchange, a broker, a wallet, or an adviser. It places no orders, holds no money or coins, and gives no financial, investment, or tax advice.', 'Não é uma corretora, um intermediário financeiro, uma carteira nem um consultor. Não dá ordens de compra ou venda, não detém dinheiro nem moedas e não dá aconselhamento financeiro, de investimento nem fiscal.'],
      ] },
      { id: 'age', h: ['Age', 'Idade'], body: [{ fixed: 'age' }] },
      { id: 'countries', h: ['Where it is not available', 'Onde não está disponível'], body: [
        ['Proof of Calm is not available in the United Kingdom. Visitors there see a page that says so, and these legal pages.', 'O Proof of Calm não está disponível no Reino Unido. Quem o abre a partir de lá vê uma página que o diz, e estas páginas legais.'],
      ] },
      { id: 'record', h: ['Your record', 'O registo'], body: [
        { soon: ['There is no account, and nothing you type on this site is sent. When the app opens, a record made in it stays on the device it was made on.', 'Não há conta, e nada do que se escreve neste site é enviado. Quando a aplicação abrir, um registo feito nela fica no dispositivo onde foi feito.'] },
        { open: ['There is no account. Your record stays in your browser, on this device. Proof of Calm holds no copy of it and cannot restore it.', 'Não há conta. O registo fica no navegador, neste dispositivo. O Proof of Calm não tem nenhuma cópia dele e não o pode recuperar.'] },
        { open: ['A browser can clear what a site keeps, and a device can be lost. The backup in Settings is a file of the whole record, and it is the only thing that can bring it back.', 'Um navegador pode apagar o que um site guarda, e um dispositivo pode perder-se. A cópia de segurança, nas Definições, é um ficheiro com o registo todo, e só ela o pode trazer de volta.'] },
        ['[[privacy|Privacy]] says what reaches the server, and why.', 'A página [[privacy|Privacidade]] diz o que chega ao servidor, e porquê.'],
      ] },
      { id: 'use', h: ['Acceptable use', 'Utilização aceitável'], body: [
        ['Do not use Proof of Calm to break the law, to attack or overload the service, or to get around the block in the United Kingdom.', 'Não é permitido usar o Proof of Calm para infringir a lei, para atacar ou sobrecarregar o serviço, nem para contornar o bloqueio no Reino Unido.'],
        ['To report content here that you believe is illegal, write to {dsaEmail} and say where it is and why. You get a confirmation that it arrived, then the decision and its reasons.', 'Para assinalar conteúdo que pareça ilegal, basta escrever para {dsaEmail} e dizer onde está e porquê. A resposta é primeiro uma confirmação de que a mensagem chegou e, depois, a decisão, com os motivos.'],
      ] },
      { id: 'prices', h: ['Prices', 'Preços'], body: [
        ['Proof of Calm uses one price a day for each coin: the daily close in euros. It is worked out from Kraken’s and Bitstamp’s public data, or it is Kraken’s own close where only Kraken has one. No one can trade at these closes.', 'O Proof of Calm usa um preço por dia para cada moeda: o preço de fecho, em euros. É calculado com os dados públicos da Kraken e da Bitstamp, ou é o fecho da própria Kraken quando só ela o tem. Ninguém pode comprar nem vender a estes preços.'],
        { soon: ['Where Kraken lists a coin in US dollars only, its close becomes euros at the European Central Bank’s reference rate.', 'Quando a Kraken só tem uma moeda em dólares, o preço de fecho passa a euros à taxa de referência do Banco Central Europeu.'] },
        { open: ['Where Kraken lists a coin in US dollars only, its close becomes euros at the European Central Bank’s reference rate. The same rates are used for a record kept in another currency.', 'Quando a Kraken só tem uma moeda em dólares, o preço de fecho passa a euros à taxa de referência do Banco Central Europeu. As mesmas taxas servem para um registo noutra divisa.'] },
        ['Any of these figures can be late, incomplete, or wrong.', 'Qualquer um destes valores pode estar atrasado, incompleto ou errado.'],
      ] },
      { id: 'risk', h: ['Risk', 'Risco'], body: [
        ['Crypto-assets are highly volatile, and you could lose all the money you put in.', 'Os criptoativos são muito voláteis, e pode perder-se todo o dinheiro investido.'],
        { fixed: 'status' },
        { fixed: 'scams' },
        ['[[risk|Risk]] says more, with dated falls.', 'A página [[risk|Risco]] diz mais, com quedas datadas.'],
      ] },
      { id: 'changes', h: ['Cost, availability, and changes', 'Custo, disponibilidade e alterações'], body: [
        ['Proof of Calm costs nothing to use, and nothing in it is for sale. What is free stays free.', 'Usar o Proof of Calm não custa nada, e nada nele está à venda. O que é grátis continua grátis.'],
        ['The service can be unavailable at times, and it can change. A change to these terms is published on this page, with a new date, before it applies.', 'O serviço pode estar indisponível por vezes, e pode mudar. Uma alteração a estes termos é publicada nesta página, com nova data, antes de se aplicar.'],
      ] },
      { id: 'liability', h: ['Liability', 'Responsabilidade'], body: [
        ['Proof of Calm is liable under the law that applies to these terms. Nothing in these terms limits your rights as a consumer.', 'O Proof of Calm responde de acordo com a lei aplicável a estes termos. Nada nestes termos limita os direitos de um consumidor.'],
      ] },
      { id: 'law', h: ['Law and disputes', 'Lei aplicável e litígios'], body: [
        ['Portuguese law applies. If you are a consumer living in another EU country, you keep the protection of that country’s consumer law.', 'Aplica-se a lei portuguesa. Um consumidor que viva noutro país da UE mantém a proteção da lei de defesa do consumidor desse país.'],
        ['Before Proof of Calm charges for anything, [[contact|Contact]] will name the alternative dispute resolution entities a consumer can use.', 'Antes de o Proof of Calm cobrar o que quer que seja, a página [[contact|Contacto]] vai indicar as entidades de resolução alternativa de litígios a que um consumidor pode recorrer.'],
      ] },
      /* leaves with the switch (ADR-0071): then only one version is left */
      { at: 'soon', id: 'versions', h: ['The versions before the opening', 'As versões anteriores à abertura'], body: [
        ['Two versions of the app can be reached before it opens by whoever knows their address: the earlier one at /today, and the new one, on trial, at /app.', 'Antes da abertura, quem souber o endereço chega a duas versões da aplicação: a anterior, em /today, e a nova, em teste, em /app.'],
        ['In the earlier version of the app, the latest prices and the price history come from CoinGecko’s API, which is the property of CoinGecko.', 'Na versão anterior da aplicação, os preços mais recentes e o histórico de preços vêm da API da CoinGecko, que é propriedade da CoinGecko.'],
        ['CoinGecko accepts no liability for any use of its API or its data, and bears no responsibility for any financial decision you make or its outcome.', 'A CoinGecko não aceita responsabilidade alguma por qualquer utilização da sua API ou dos seus dados, e não é responsável por qualquer decisão financeira que se tome nem pelo respetivo resultado.'],
        ['Both keep a record on the device, and the earlier one a plan as well. Proof of Calm holds no copy of either. These prices too can be late, incomplete, or wrong.', 'As duas guardam um registo no dispositivo, e a anterior também um plano. O Proof of Calm não tem nenhuma cópia. Também estes preços podem estar atrasados, incompletos ou errados.'],
      ] },
    ],
  },

  privacy: {
    lead: { soon: ['There is no account. This page lists everything that leaves your device, who receives it, and for how long.', 'Não há conta. Esta página diz tudo o que sai do dispositivo, quem o recebe e durante quanto tempo.'],
      open: ['Your record is never sent. This page lists everything that does leave your device, and who receives it.', 'O registo nunca é enviado. Esta página diz tudo o que sai do dispositivo, e quem o recebe.'] },
    index: true,
    sections: [
      { id: 'leaves', h: ['What leaves your device', 'O que sai do dispositivo'], body: [
        { table: { head: [['What', 'O quê'], ['Who receives it', 'Quem o recebe'], ['Kept for', 'Durante quanto tempo']], rows: [
          [['Each request for a page or a file, with your internet address and your browser’s name', 'Cada pedido de uma página ou de um ficheiro, com o endereço IP e o nome do navegador'], ['Vercel, the host', 'A Vercel, que aloja o site'], ['Up to 1 day in its runtime logs', 'Até 1 dia nos registos de execução']],
          [['That a main page of the site was opened, or that Yes or No was chosen at its one question', 'Que uma página principal do site foi aberta, ou que se escolheu «Sim» ou «Não» na única pergunta que o site faz'], ['Proof of Calm, as one number a day', 'O Proof of Calm, como um número por dia'], ['24 months', '24 meses']],
          { soon: [['A request for prices from one of the two versions before the opening: at most a coin and a currency', 'Um pedido de preços de uma das duas versões anteriores à abertura: no máximo, uma moeda e uma divisa'], ['Proof of Calm, which keeps no record of it', 'O Proof of Calm, que não o regista'], ['Not kept, beyond the host’s logs above', 'Não é conservado, além dos registos de quem aloja o site']] },
          { open: [['That the app asked for the latest prices and was sent yesterday’s close', 'Que a aplicação pediu os últimos preços e lhe foi enviado o fecho de ontem'], ['Proof of Calm, as one number a day', 'O Proof of Calm, como um número por dia'], ['24 months', '24 meses']] },
          [['A report, when your browser blocks something on a page', 'Um relatório, quando o navegador bloqueia algo numa página'], ['Proof of Calm, as one number a day', 'O Proof of Calm, como um número por dia'], ['24 months', '24 meses']],
          [['An email, if you write one', 'Um email, se alguém o escrever'], ['Proof of Calm and its mail host', 'O Proof of Calm e o fornecedor de email'], ['24 to 37 months', '24 a 37 meses']],
        ] } },
        ['Proof of Calm’s own code, which runs the counts, the app, and these pages, keeps no internet address. The host, Vercel, receives your internet address with each request, to answer it and to secure the site.', 'O código do próprio Proof of Calm, que faz funcionar as contagens, a aplicação e estas páginas, não conserva nenhum endereço IP. A Vercel, que aloja o site, recebe o endereço IP em cada pedido, para lhe responder e para proteger o site.'],
        ['Proof of Calm never sells or shares anything about you for advertising.', 'O Proof of Calm nunca vende nem partilha dados de ninguém para fins de publicidade.'],
      ] },
      { id: 'controller', h: ['Who is responsible', 'Quem é o responsável'], body: [
        ['{name}, {legalForm}, {address}, is the controller of the personal data this notice describes. Write to {privacyEmail} about your data.', '{name}, {legalForm}, {address}, é o responsável pelo tratamento dos dados pessoais descritos neste aviso. O endereço para falar destes dados é {privacyEmail}.'],
      ] },
      { id: 'device', h: ['What stays on your device', 'O que fica no dispositivo'], body: [
        { soon: ['What you type into the calculator is worked out inside the page and is not sent.', 'O que se escreve na calculadora é calculado dentro da própria página e não é enviado.'] },
        { open: ['Your purchases, sales, transfers, plan, and settings stay in your browser on this device. A file you import is read on this device and never sent. What you type into the calculator is worked out inside the page and is not sent either.', 'As compras, as vendas, as transferências, o plano e as definições ficam no navegador, neste dispositivo. Um ficheiro importado é lido aqui e nunca é enviado. O que se escreve na calculadora é calculado dentro da própria página e também não é enviado.'] },
        { fixed: 'scams' },
        ['What the browser itself keeps, and why, is on the page [[cookies|Cookies]].', 'O que o próprio navegador guarda, e porquê, está na página [[cookies|Cookies]].'],
      ] },
      { at: 'open', id: 'requests', h: ['What the app asks for', 'O que a aplicação pede'], body: [
        ['When it is opened, the app asks Proof of Calm’s site for the newest close of every coin, at most once an hour, until it has yesterday’s close. Then it does not ask again that day. Such a request is counted only when the answer already holds yesterday’s close. The first time the app needs one coin’s own history, it asks for that coin’s file.', 'Quando é aberta, a aplicação pede ao site do Proof of Calm o último preço de fecho de todas as moedas, no máximo uma vez por hora, até ter o fecho de ontem. Depois não volta a pedir nesse dia. Um pedido destes só é contado quando a resposta já traz o fecho de ontem. A primeira vez que a aplicação precisa da história de uma moeda, pede o ficheiro dessa moeda.'],
        ['These requests name at most a coin and a currency. They carry no identifier that Proof of Calm sets, and none of your entries: no amount, units, date, or row of a file.', 'Estes pedidos indicam, no máximo, uma moeda e uma divisa. Não levam nenhum identificador definido pelo Proof of Calm nem nenhum dos movimentos: nenhum montante, nenhuma unidade, nenhuma data, nenhuma linha de um ficheiro.'],
        ['The prices come from Kraken, Bitstamp, and the European Central Bank. Only Proof of Calm asks them, so they receive nothing about you.', 'Os preços vêm da Kraken, da Bitstamp e do Banco Central Europeu. Só o Proof of Calm lhos pede, por isso não recebem nada sobre quem usa a aplicação.'],
      ] },
      { id: 'counts', h: ['What is counted', 'O que é contado'], body: [
        ['Proof of Calm counts how often these pages are opened, in each language:', 'O Proof of Calm conta quantas vezes estas páginas são abertas, em cada língua:'],
        { list: [['the front page', 'a página inicial'], ['Pricing', 'Preço'], ['the 365-day calculator', 'a calculadora dos 365 dias'], ['What to keep', 'O que guardar'], ['the guide to tax in Portugal', 'o guia do IRS']] },
        ['On the Portuguese pages, one question asks whether you also hold shares or ETFs. Yes and No are links, and Proof of Calm counts how often each is opened.', 'Nas páginas em português, há uma pergunta sobre ter também ações ou ETFs. O «Sim» e o «Não» são ligações, e o Proof of Calm conta quantas vezes cada uma é aberta.'],
        { open: ['It also counts roughly how many devices the app is opened on each day. A request for the newest prices adds one when the answer already holds yesterday’s close.', 'Conta também em quantos dispositivos, aproximadamente, a aplicação é aberta por dia. Um pedido dos últimos preços soma um quando a resposta já traz o fecho de ontem.'] },
        ['Every count is one number a day, kept for 24 months. It is made without cookies. Of the request it reads the method and the path, and nothing else: no internet address, no header, no cookie, and nothing about you. It notes the day in UTC.', 'Cada contagem é um número por dia, conservado durante 24 meses. É feita sem cookies. Do pedido lê o método e o caminho, e mais nada: nenhum endereço IP, nenhum cabeçalho, nenhum cookie e nada sobre quem o fez. Regista o dia em UTC.'],
        ['Counting a page adds nothing to your browser or to the request, and a page is the same whether it is counted or not. The numbers show which pages are of use, and help decide what to build next.', 'Contar uma página não acrescenta nada ao navegador nem ao pedido, e uma página é igual, seja contada ou não. Os números mostram que páginas são úteis e ajudam a decidir o que fazer a seguir.'],
        ['When your browser blocks something on a page under the site’s security rules, it sends a report. Proof of Calm keeps only a daily count of the rule and the blocked source, with no page, internet address, or browser name.', 'Quando o navegador bloqueia algo numa página ao abrigo das regras de segurança do site, envia um relatório. O Proof of Calm conserva apenas uma contagem diária da regra e da origem bloqueada, sem página, endereço IP nem nome do navegador.'],
      ] },
      { id: 'hosting', h: ['The host: Vercel', 'O alojamento: Vercel'], body: [
        ['Vercel Inc., in the United States, hosts the site and the server, whose API runs in Frankfurt. It receives each request your browser sends, with its internet address and browser name, to answer it and to secure the site. Its runtime logs, which record some of these requests, are kept for up to 1 day.', 'A Vercel Inc., nos Estados Unidos, aloja o site e o servidor, cuja API é executada em Frankfurt. Recebe cada pedido que o navegador envia, com o endereço IP e o nome do navegador, para lhe responder e para proteger o site. Os registos de execução, que abrangem alguns destes pedidos, são conservados durante 1 dia, no máximo.'],
        ['Its network serves the pages and the price files from a location near you. The counts also run on that network, not only in Frankfurt.', 'A rede da Vercel serve as páginas e os ficheiros de preços a partir de um local próximo. As contagens também correm nessa rede, não só em Frankfurt.'],
        ['Vercel reads the country of each request, so visitors in the United Kingdom see the page that says Proof of Calm is not available there.', 'A Vercel lê o país de cada pedido, para que quem está no Reino Unido veja a página que diz que o Proof of Calm não está disponível lá.'],
        ['Data reaches Vercel in the United States under the EU-U.S. Data Privacy Framework and the EU’s standard contractual clauses. The legal basis is Proof of Calm’s legitimate interest in serving the site and protecting it from abuse (GDPR art. 6(1)(f)).', 'Os dados chegam à Vercel, nos Estados Unidos, ao abrigo do Quadro de Privacidade de Dados UE-EUA e das cláusulas contratuais-tipo da UE. O fundamento jurídico é o interesse legítimo do Proof of Calm em disponibilizar o site e em protegê-lo contra abusos (art.\u00a06.º, n.º\u00a01, alínea\u00a0f), do RGPD).'],
        ['Anything else Vercel keeps is in <<https://vercel.com/legal/privacy-policy|Vercel’s privacy notice>>.', 'Tudo o resto que a Vercel conserva está no <<https://vercel.com/legal/privacy-policy|aviso de privacidade da Vercel, em inglês>>.'],
      ] },
      { id: 'mail', h: ['If you write', 'Os emails'], body: [
        ['The mail host keeps your email address and your messages, so that a later question can be answered (GDPR art. 6(1)(b) and (f)). It is {mailHost}.', 'O fornecedor de email conserva o endereço e as mensagens, para que se possa responder a uma pergunta posterior (art.\u00a06.º, n.º\u00a01, alíneas\u00a0b) e\u00a0f), do RGPD). É {mailHost}.'],
        ['Proof of Calm deletes them in January of the third year after the year of the last message: after a last message in 2027, in January 2030. That is 24 to 37 months later.', 'O Proof of Calm apaga-os em janeiro do terceiro ano após o ano da última mensagem: se a última for de 2027, em janeiro de 2030. São 24 a 37 meses depois.'],
      ] },
      { id: 'rights', h: ['Your rights', 'Direitos sobre os dados'], body: [
        ['You can ask for access to your data, its correction or erasure, a restriction of its use, or a copy to take elsewhere. You can also object to its use. Write to {privacyEmail}; you get an answer within one month.', 'Qualquer pessoa pode pedir o acesso aos seus dados, a retificação ou o apagamento, a limitação do tratamento ou uma cópia para levar para outro lado. Também pode opor-se ao tratamento. O pedido faz-se para {privacyEmail}, e a resposta chega no prazo de um mês.'],
        { open: ['Your record is on your device only, so you export it or delete it yourself, in Settings.', 'O registo está apenas no dispositivo. Exportá-lo ou apagá-lo faz-se nas Definições, sem pedir a ninguém.'] },
        ['Proof of Calm makes no automated decision about you and builds no profile of you.', 'O Proof of Calm não toma decisões automatizadas sobre ninguém e não cria perfis.'],
        ['You can complain to the Portuguese data protection authority, the CNPD, or to the authority where you live.', 'É possível apresentar reclamação à autoridade de controlo portuguesa, a CNPD, ou à autoridade do local de residência.'],
      ] },
      { id: 'security', h: ['Security', 'Segurança'], body: [
        ['Pages and requests travel over HTTPS, and the site loads no third-party script. Proof of Calm’s own storage holds only prices and the daily counts above.', 'As páginas e os pedidos circulam por HTTPS, e o site não carrega nenhum script de terceiros. O armazenamento próprio do Proof of Calm contém apenas preços e as contagens diárias descritas acima.'],
      ] },
      /* leaves with the switch (ADR-0071) */
      { at: 'soon', id: 'versions', h: ['The versions before the opening', 'As versões anteriores à abertura'], body: [
        ['Two versions of the app can be reached before it opens by whoever knows their address: the earlier one at /today, and the new one, on trial, at /app. What is typed into them stays in the browser and is not sent.', 'Antes da abertura, quem souber o endereço chega a duas versões da aplicação: a anterior, em /today, e a nova, em teste, em /app. O que lá se escreve fica no navegador e não é enviado.'],
        ['Both ask Proof of Calm for prices. A request names at most a coin and a currency. It carries no identifier that Proof of Calm sets, and none of the entries: no amount, units, date, or row of a file.', 'As duas pedem preços ao Proof of Calm. Cada pedido indica, no máximo, uma moeda e uma divisa. Não leva nenhum identificador definido pelo Proof of Calm nem nenhum dos movimentos: nenhum montante, nenhuma unidade, nenhuma data, nenhuma linha de um ficheiro.'],
        ['The latest prices and the price history of the earlier version come from CoinGecko. Only Proof of Calm’s server asks CoinGecko for them, so CoinGecko receives nothing about you.', 'Os preços mais recentes e o histórico de preços da versão anterior vêm da CoinGecko. Só o servidor do Proof of Calm lhos pede, por isso a CoinGecko não recebe nada sobre quem usa a aplicação.'],
        ['What they keep in the browser is on the page [[cookies|Cookies]].', 'O que guardam no navegador está na página [[cookies|Cookies]].'],
      ] },
    ],
  },

  risk: {
    lead: ['Most crypto-assets are highly volatile; you could lose all the money you put in.', 'A maioria dos criptoativos é muito volátil; pode <span class="nw">perder-se</span> todo o dinheiro investido.'],
    index: true,
    sections: [
      { id: 'falls', h: ['How far coins have fallen', 'Quanto já caíram as moedas'], body: [
        ['Each row is one fall, from a high to the lowest price that followed. The falls since the last highs are not in the table yet. The deepest falls so far are not a limit: a coin can fall further, to zero.', 'Cada linha é uma queda, de um máximo até ao preço mais baixo que veio depois. As quedas desde os últimos máximos ainda não estão na tabela. As quedas mais fundas até agora não são um limite: uma moeda pode cair ainda mais, até zero.'],
        { falls: true },
      ] },
      { id: 'software', h: ['What Proof\u00a0of\u00a0Calm does not do', 'O que o Proof\u00a0of\u00a0Calm não faz'], body: [
        ['Proof of Calm is software for a record of the crypto you bought and how long you have held it. What you buy is your own choice.', 'O Proof of Calm é um software para o registo da cripto que se comprou e de há quanto tempo se tem. O que se compra é escolha de cada pessoa.'],
        { open: ['The app can also hold a plan: one coin, one amount, one day of the month. A plan does not limit how far a price can fall, does not make a better outcome more likely, and does not protect what you spend. If prices fall and stay low, it can end with less than it cost.', 'A aplicação também pode guardar um plano: uma moeda, um montante, um dia do mês. Um plano não limita até onde um preço pode cair, não torna mais provável um resultado melhor e não protege o que se gasta. Se os preços caírem e ficarem baixos, pode acabar a valer menos do que custou.'] },
      ] },
      { id: 'custody', h: ['Where the coins are', 'Onde estão as moedas'], body: [
        ['Proof of Calm never holds your money or your coins. You buy and keep coins with a provider you choose, or in a wallet of your own.', 'O Proof of Calm nunca detém dinheiro nem moedas de ninguém. As moedas compram-se e guardam-se junto de um prestador à escolha de cada pessoa, ou numa carteira própria.'],
        ['A provider can fail, be hacked, or stop withdrawals, with its customers’ coins inside. If you keep coins yourself and lose the seed phrase, nobody can restore them.', 'Um prestador pode falir, ser alvo de um ataque informático ou suspender os levantamentos, com as moedas dos clientes lá dentro. Se as moedas estiverem numa carteira própria e a frase de recuperação se perder, ninguém as pode recuperar.'],
      ] },
      { id: 'status', h: ['No supervisor and no compensation scheme', 'Sem supervisor nem sistema de indemnização'], body: [{ fixed: 'status' }] },
      { id: 'tax', h: ['Tax', 'Impostos'], body: [
        ['Selling, swapping, or spending coins can mean tax to pay, and each country’s rules differ and change.', 'Vender ou trocar moedas, ou pagar com elas, pode dar imposto a pagar, e as regras são diferentes em cada país e mudam.'],
        { soon: ['This site shows Portugal’s rule, with its source and the day it was checked.', 'Este site mostra a regra de Portugal, com a fonte e o dia em que foi verificada.'] },
        { open: ['Proof of Calm shows the rule of each country it covers, with its source and the date it was last reviewed.', 'O Proof of Calm mostra a regra de cada país que abrange, com a fonte e a data da última revisão.'] },
        ['A tax adviser or your tax authority can tell you what applies to you.', 'Um consultor fiscal ou a autoridade tributária pode dizer o que se aplica a cada caso.'],
      ] },
      { id: 'scams', h: ['Scams', 'Burlas'], body: [
        { fixed: 'scams' },
        ['A message that does is not from Proof of Calm, whoever it seems to come from.', 'Uma mensagem que o faça não é do Proof of Calm, seja qual for a origem aparente.'],
        ['Signs of a scam:', 'Sinais de burla:'],
        { list: [['a promise that money will grow fast with little risk', 'uma promessa de que o dinheiro vai crescer depressa com pouco risco'], ['a stranger who turns the talk to investing', 'um desconhecido que leva a conversa para o investimento'], ['any request for your seed phrase, a private key, or an exchange’s API key or login', 'qualquer pedido da frase de recuperação, de uma chave privada, da chave de API ou dos dados de acesso de uma corretora']] },
      ] },
      { id: 'register', h: ['Check a provider', 'Verificar um prestador'], body: [
        ['ESMA keeps a public register of the providers authorised under MiCA: <<https://www.esma.europa.eu/esmas-activities/digital-finance-and-innovation/markets-crypto-assets-regulation-mica|ESMA’s register of crypto-asset service providers>>. Check any provider there before sending money. Proof of Calm is not a provider and is not listed.', 'A ESMA tem um registo público dos prestadores autorizados ao abrigo do MiCA: <<https://www.esma.europa.eu/esmas-activities/digital-finance-and-innovation/markets-crypto-assets-regulation-mica|Registo da ESMA dos prestadores de serviços de criptoativos>>. Convém verificar aí qualquer prestador antes de enviar dinheiro. O Proof of Calm não é um prestador e não consta do registo.'],
        { checked: '2026-11-15' },
      ] },
      { id: 'adviser', h: ['Finding an adviser', 'Encontrar um consultor'], body: [
        ['For advice on your own situation, look for a financial adviser registered with your country’s supervisor. Check them on its register before you pay or sign anything. Ask how they are paid: an adviser paid by the products they sell has a reason to sell them.', 'Para aconselhamento sobre um caso concreto, há consultores financeiros registados junto do supervisor de cada país. Convém confirmar o nome nesse registo antes de pagar ou assinar o que quer que seja, e perguntar como o consultor é pago: quem é pago pelos produtos que vende tem uma razão para os vender.'],
      ] },
      { id: 'warnings', h: ['Official warnings', 'Avisos oficiais'], body: [
        ['Supervisors publish their own information on the risks of crypto-assets:', 'Os supervisores publicam a sua própria informação sobre os riscos dos criptoativos:'],
        { links: [
          ['https://investidor.cmvm.pt/PInvestidor/Content?Input=67395E0A73EB6228177F6CF6F359650D89FBDF569843E496EFE3D18D38B626E7', ['CMVM on what to know about crypto-assets, in Portuguese', 'CMVM: o que saber sobre os criptoativos']],
          [{ en: 'https://www.eba.europa.eu/sites/default/files/2025-10/0b10e48a-1a95-404c-b771-8bdb6503aac1/Updated%20Joint%20ESAs%20Factsheet%20on%20crypto-assets_EN.pdf', pt: 'https://www.eba.europa.eu/sites/default/files/2025-10/0b10e48a-1a95-404c-b771-8bdb6503aac1/Updated%20Joint%20ESAs%20Factsheet%20on%20crypto-assets_PT.pdf' }, ['European supervisors’ factsheet on crypto-assets and MiCA (PDF)', 'Supervisores europeus: ficha informativa sobre os criptoativos e o MiCA (PDF)']],
          ['https://www.bafin.de/EN/die-bafin/publikationen-daten/risiken-im-fokus/Fokusrisiken_2026/RIF_Verbraucher_2/RIF_verbraucher_sozialemedien_node_en.html', ['BaFin on crypto-asset investments and social media', 'BaFin: investimentos em criptoativos e redes sociais, em inglês']],
        ] },
        { checked: '2026-11-15', many: true },
      ] },
    ],
    checked: [['Link checked {on}.', 'Ligação verificada a {on}.'], ['Links checked {on}.', 'Ligações verificadas a {on}.']],
    falls: {
      caption: ['Falls from each high to the lowest price after it', 'Quedas de cada máximo até ao preço mais baixo depois dele'],
      head: [['Coin', 'Moeda'], ['Fall', 'Queda'], ['High', 'Máximo'], ['Low', 'Mínimo']],
      source: ['Highest and lowest prices within the day, in US dollars, from Bitcoinity (Mt.\u00a0Gox), Bitstamp, Coinbase, and CoinMarketCap. The falls are Proof of Calm’s own computation.', 'Preços mais altos e mais baixos dentro do dia, em dólares, da Bitcoinity (Mt.\u00a0Gox), da Bitstamp, da Coinbase e da CoinMarketCap. As quedas são um cálculo próprio do Proof of Calm.'],
      /* packages/content/cycles/drawdowns.json as it stands on 2026-11-09: coin, high, low, fall in percent */
      rows: [
        ['Bitcoin', '2011-06-08', '2011-11-22', 94], ['Bitcoin', '2013-11-30', '2015-01-14', 87], ['Bitcoin', '2017-12-17', '2018-12-15', 84], ['Bitcoin', '2021-11-10', '2022-11-21', 78],
        ['Ethereum', '2018-01-13', '2018-12-14', 94], ['Ethereum', '2021-11-10', '2022-06-18', 82],
        ['Chainlink', '2018-01-08', '2018-06-29', 89], ['Chainlink', '2021-05-10', '2023-06-10', 91],
        ['Solana', '2021-11-06', '2022-12-29', 97],
      ],
    },
  },

  cookies: {
    lead: ['No advertising or analytics cookies, no third-party scripts, and no fingerprinting.', 'Sem cookies de publicidade ou análise, sem scripts de terceiros e sem recolher a impressão digital do dispositivo (fingerprinting).'],
    sections: [
      { id: 'keeps', h: ['What your browser keeps', 'O que o navegador guarda'], body: [
        { soon: ['The pages of this site store nothing of their own in your browser. As with any website, copies of its pages and pictures can stay in the browser’s cache for a while, so that they open faster the next time. The browser clears them by itself.', 'As páginas deste site não guardam dados próprios no navegador. Como em qualquer site, cópias das páginas e das imagens podem ficar algum tempo na cache do navegador, para abrirem mais depressa da próxima vez. O próprio navegador apaga-as.'] },
        { open: ['The app works without an account, so what it needs is kept in your browser, on this device. None of it is sent.', 'A aplicação funciona sem conta, por isso o que lhe faz falta fica no navegador, neste dispositivo. Nada disto é enviado.'] },
        { open: { table: { head: [['What', 'O quê'], ['Why', 'Para quê'], ['Kept until', 'Até quando']], rows: [
          [['Your record: purchases, sales, transfers, your plan, your country, and your currency', 'O registo: compras, vendas, transferências, o plano, o país e a divisa'], ['So that it is there when you come back', 'Para lá estar da próxima vez'], ['You delete it', 'Ser apagado nas Definições']],
          [['Your settings, such as the language and light or dark', 'As definições, como a língua e o modo claro ou escuro'], ['So that they stay as you chose them', 'Para ficarem como foram escolhidas'], ['You delete the record', 'O registo ser apagado']],
          [['The days of the last backup and the last change', 'Os dias da última cópia de segurança e da última alteração'], ['So that the app can say what came after the backup', 'Para a aplicação dizer o que veio depois da cópia'], ['You delete the record', 'O registo ser apagado']],
          [['Which entries you deleted, and stored data that could not be read', 'Que movimentos foram apagados, e dados guardados que não se conseguiram ler'], ['So that an import does not bring an entry back, and a fault erases nothing', 'Para que uma importação não os traga de volta e uma falha não apague nada'], ['You delete the record', 'O registo ser apagado']],
          [['Prices and exchange rates', 'Preços e taxas de câmbio'], ['So that the app shows a value without a connection, and does not ask again for what it has', 'Para a aplicação mostrar um valor sem ligação, e para não voltar a pedir o que já tem'], ['Newer ones arrive', 'Chegarem outros mais recentes']],
          [['When the app last got prices', 'Quando a aplicação recebeu preços pela última vez'], ['So that it asks at most once an hour', 'Para não pedir mais do que uma vez por hora'], ['You delete the record', 'O registo ser apagado']],
          [['The app’s own files, the page shown without a connection, and the pages of this site you opened, for up to 7 days', 'Os ficheiros da própria aplicação, a página que aparece sem ligação e as páginas deste site que foram abertas, até 7\u00a0dias'], ['So that it opens without a connection', 'Para abrir sem ligação'], ['The next version arrives', 'Chegar a versão seguinte']],
          [['What you typed into a form and did not save', 'O que foi escrito num formulário e não foi guardado'], ['So that it is there if the page reloads', 'Para não se perder se a página recarregar'], ['The tab closes', 'Fechar o separador']],
        ] } } },
        { open: ['Clearing this site’s data in your browser deletes all of it, the record too.', 'Apagar os dados deste site no navegador apaga tudo isto, o registo incluído.'] },
      ] },
      { id: 'counted', h: ['How we count how often a page is opened', 'Como se conta quantas vezes uma página é aberta'], body: [
        ['Proof of Calm counts at its server how often its main pages are opened. Counting adds no script, cookie, or identifier to your browser. Each count is one number a day, with nothing about you.', 'O Proof of Calm conta, no servidor, quantas vezes as páginas principais são abertas. A contagem não acrescenta nenhum script, cookie ou identificador ao navegador. Cada contagem é um número por dia, sem nada sobre quem abriu a página.'],
        ['[[privacy|Privacy]] names every page and every number that is counted.', 'A página [[privacy|Privacidade]] diz tudo o que é contado.'],
      ] },
      { id: 'banner', h: ['Why there is no banner', 'Porque não há um aviso de cookies'], body: [
        { soon: ['There is no cookie banner, because the browser keeps nothing for tracking, advertising, or analytics.', 'Não há um aviso de cookies porque o navegador não guarda nada para rastreio, publicidade ou análise.'] },
        { open: ['There is no cookie banner, because the browser keeps nothing for tracking, advertising, or analytics. What it keeps is what the app needs to work.', 'Não há um aviso de cookies porque o navegador não guarda nada para rastreio, publicidade ou análise. O que guarda é o que a aplicação precisa para funcionar.'] },
      ] },
      /* leaves with the switch (ADR-0071). Its list may not be shorter than today's (docs/LEGAL.md §5): legal.cookies.stores* in apps/web/messages */
      { at: 'soon', id: 'versions', h: ['The versions before the opening', 'As versões anteriores à abertura'], body: [
        ['Two versions of the app can be reached before it opens by whoever knows their address: the earlier one at /today, and the new one, on trial, at /app. Each keeps what is typed into it, its settings, prices and its own files in the browser, so that it works without a connection. What is typed into the trial is deleted when the trial ends; only a backup saved before then can be carried into the app. How long the earlier version keeps each thing is in the list below.', 'Antes da abertura, quem souber o endereço chega a duas versões da aplicação: a anterior, em /today, e a nova, em teste, em /app. Cada uma guarda no navegador o que lá se escreve, as definições, os preços e os seus ficheiros, para funcionar sem ligação. O que se escreve na versão em teste é apagado quando o teste acabar; só uma cópia de segurança guardada antes disso pode passar para a aplicação. O tempo durante o qual a versão anterior guarda cada coisa está na lista abaixo.'],
        ['{stores}', '{stores}'],
      ] },
    ],
  },

  contact: {
    lead: ['Write to {email}. A person reads what you write and answers it, in Portuguese or in English.', 'Escreve para {email}. Uma pessoa lê e responde, em português ou em inglês.'],
    sections: [
      { id: 'write', h: ['What to write about', 'Sobre o que escrever'], body: [
        ['A question, a mistake you found, something that does not work. We cannot answer questions about your own taxes: an accountant or your tax authority can.', 'Uma dúvida, um erro que encontraste, alguma coisa que não funciona. Sobre os teus impostos não podemos responder: isso é com um contabilista ou com a Autoridade Tributária.'],
      ] },
      { id: 'messages', h: ['Is a message really from Proof\u00a0of\u00a0Calm?', 'Uma mensagem é mesmo do Proof\u00a0of\u00a0Calm?'], body: [
        ['We answer by email only, from proofofcalm.com. No token, no airdrop, no direct messages. We never ask for your seed phrase, keys, logins, coins, or money to buy them. If a message does, it is not from us: do not answer it.', 'Só respondemos por email, de proofofcalm.com. Não há token, não há airdrop, não há mensagens diretas. Nunca pedimos a frase de recuperação, chaves, acessos, moedas, nem dinheiro para as comprar. Se a mensagem pede, não é nossa: não respondas.'],
      ] },
      { id: 'provider', h: ['Who makes it', 'Quem o faz'], body: [
        { fields: [['name', ['Name', 'Nome']], ['legalForm', ['Legal form', 'Forma jurídica']], ['address', ['Address', 'Morada']], ['email', ['Email', 'Email']], ['nif', ['Tax number', 'Número fiscal']], ['vat', ['VAT number', 'Número de IVA']], ['register', ['Commercial register', 'Registo comercial']], ['manager', ['Manager', 'Gerente']], ['authorisation', ['Authorisation', 'Autorização'], ['None is needed to keep a record', 'Não é precisa para guardar um registo']]] },
      ] },
      { id: 'privacy', h: ['Your data', 'Os teus dados'], body: [
        ['Questions about your data go to {privacyEmail}. [[privacy|Privacy]] says what Proof of Calm processes, and why.', 'Se tens uma pergunta sobre os teus dados, escreve para {privacyEmail}. A página [[privacy|Privacidade]] diz o que o Proof of Calm trata, e porquê.'],
      ] },
      { id: 'security', h: ['Security', 'Segurança'], body: [
        ['Report a security issue to the address in <<https://proofofcalm.com/.well-known/security.txt|security.txt>>. We confirm within 72 hours that it arrived.', 'Se encontraste um problema de segurança, escreve para o endereço que está em <<https://proofofcalm.com/.well-known/security.txt|security.txt>>. Em 72 horas confirmamos que a mensagem chegou.'],
        ['If you looked in good faith, touched only the data that proves the issue, did not disrupt the service and kept the issue private until the fix, we take no legal action. If you like, we say that you found it.', 'Se procuraste de boa-fé, só acedeste aos dados que provam o problema, não perturbaste o serviço e não falaste do problema em público antes da correção, não avançamos com nenhuma ação judicial. Se quiseres, dizemos que foste tu que o encontraste.'],
      ] },
      { id: 'dsa', h: ['Digital Services Act', 'Regulamento dos Serviços Digitais'], body: [
        ['Authorities, the European Commission, and users can reach Proof of Calm about the Digital Services Act at {dsaEmail}, in Portuguese or English.', 'As autoridades, a Comissão Europeia e os utilizadores podem contactar o Proof of Calm sobre o Regulamento dos Serviços Digitais através de {dsaEmail}, em português ou em inglês.'],
      ] },
    ],
  },

  /* the three pages a person lands on by accident: a title, a sentence, and the ways on, each [page, name, what is there] */
  uk: {
    title: ['Not available in the United Kingdom', 'Indisponível no Reino Unido'],
    lead: ['The United Kingdom has its own rules on how crypto may be promoted, and Proof of Calm is not set up to meet them, so it is not offered there.', 'O Reino Unido tem regras próprias sobre a promoção de criptoativos, e o Proof of Calm não está preparado para as cumprir, por isso não está disponível lá.'],
    ways: [
      ['terms', null, ['What Proof of Calm is, and who provides it', 'O que é o Proof of Calm, e quem o fornece']],
      ['privacy', null, ['What leaves your device, and who receives it', 'O que sai do dispositivo, e quem o recebe']],
      ['risk', null, ['What can go wrong with crypto', 'O que pode correr mal com a cripto']],
      ['cookies', null, ['What your browser keeps', 'O que o navegador guarda']],
      ['contact', null, ['How to write, and to whom', 'Como escrever, e a quem']],
    ],
  },
  /* a page of the app: only the app keeps files on a device, so only a device that has the app can show it. So it has one state. */
  offline: {
    title: ['No connection', 'Sem ligação'],
    lead: ['This device is offline. The record works all the same.', 'Este dispositivo está sem internet. O\u00a0registo funciona na mesma.'],
    app: ['Open the app', 'Abrir a aplicação'],
  },
  notfound: {
    title: ['Nothing here', 'Aqui não há nada'],
    lead: ['The address may have a typo, or the page has moved.', 'O endereço pode ter uma gralha, ou a página mudou de sítio.'],
    ways: [
      ['calculator', ['The 365-day calculator', 'A calculadora dos 365 dias'], ['The day a purchase turns 365 days old', 'O dia em que uma compra faz 365 dias']],
      ['keep', ['What to keep', 'O que guardar'], ['The files and dates to ask each exchange for', 'Os ficheiros e as datas a pedir a cada corretora']],
      ['guide', ['The guide to tax in Portugal', 'O guia do IRS'], ['What the law says, with its sources', 'O que diz a lei, com as fontes']],
      ['landing', ['The front page', 'A página inicial'], ['What Proof of Calm is', 'O que é o Proof of Calm']],
    ],
  },
};
