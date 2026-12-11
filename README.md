# Jogos

Repositório de jogos de navegador, um por pasta. A página inicial (`index.html` na raiz) lista os jogos; publicado no GitHub Pages, cada jogo pode ser instalado no celular como app (ícone na tela inicial, tela cheia, funciona sem internet).

| Pasta | Jogo | Situação |
|---|---|---|
| `zona-cinza/` | ZONA CINZA | Na página inicial; instalável |
| `geada/` | GEADA | Antigo; fora da página inicial, pode ser apagado |

**Novo jogo:** crie uma pasta com o `index.html` do jogo, acrescente um cartão em `index.html` da raiz e, para instalar como app, copie de `zona-cinza/` o `manifest.webmanifest`, o `sw.js` (com a lista dos arquivos do jogo e outro nome de cache), o `js/pwa.js` e a pasta `icons/`.

---

# ZONA CINZA — extração na Rússia de 1994

Jogo de extração 2D visto de cima, em pixel art. Uma região rural da Rússia pós-soviética foi isolada depois do aparecimento dos **Grays**. Você vive num bunker, entra na zona, vasculha, luta e tenta extrair antes que o tempo acabe.

**Para jogar:** abra `zona-cinza/index.html` no navegador do PC (teclado e mouse) ou do celular deitado (controles na tela, ligados sozinhos em telas de toque). Não precisa instalar nada; o progresso fica salvo no navegador.

## Ciclo

1. **Abrigo (andável, em dois níveis)**: o bunker embaixo e o pátio com a garagem em cima, ligados por uma escada. Construa e melhore 14 módulos (gerador, bancada, posto médico, cozinha, beliches, rádio, ventilação, filtro de água, horta hidropônica, destilaria, estande de tiro, depósito, laboratório e câmara de descontaminação), produza itens, negocie com 3 comerciantes e cumpra missões.
2. **Incursão**: sai do UAZ, na garagem. Escolha o mapa (Lesnoye ou Vostok-12), a hora de chegada (agora, de dia, à noite ou uma janela da previsão), o seguro ou um kit de saqueador. O UAZ mostra a estação, o tempo e as condições especiais de cada janela. A viagem leva 1 h de jogo; o UAZ não gasta combustível. Cada entrada sai por um lado do mapa e tem saídas próprias; algumas pedem chave ou pagamento.
3. **Na zona**: vasculhe contêineres (os itens aparecem aos poucos), mate Grays e junte saque marcado como "encontrado na zona".
4. **Extração**: fique 7 s numa saída. Se morrer ou o tempo acabar, perde tudo, menos os **bolsos seguros** da mochila (a regra pode ser ajustada no novo jogo).

## Sistemas

- **Inventário em grade** com mochila, colete, bolsos, atalhos, bolsos seguros e depósito. Arrastar, girar (R), transferência rápida (Shift+clique), menu de contexto e botão para juntar pilhas.
- **Pilhas**: materiais pequenos, cigarros e escambo empilham até 10; comida e remédios simples até 5; água, lenha e tábuas até 3. Armas, pentes, roupas, coletes e mochilas não empilham.
- **Mochilas (10)**: a mochila define a grade, os bolsos seguros (voltam com você se morrer), os atalhos (teclas 4 a 9: remédio, comida ou granada) e a carga extra. Três estilos com três níveis: Saqueador (sacola esportiva, mochila de turista, mochila de expedição: mais espaço e bolsos seguros), Combate (mochila de assalto, RD-54, de paraquedista: mais carga, e o colete pesa metade) e Tática (bolsa de patrulha, mochila tática, de batedor: mais atalhos, usados 25% mais rápido). Na zona não se troca de mochila.
- **Saco de lona**: a mochila dos kits de saqueador, sem bolso seguro e com 2 atalhos. Quem extrai com ele troca de graça com o Volkov por uma mochila de nível 1.
- **Personagem**: nível com pontos de talento, e 17 habilidades que sobem com o uso (Resistência, Força, Vigor, Metabolismo, Furtividade, Pontaria, Manuseio, Primeiros Socorros, Garimpo, Sobrevivência, Rastreamento, Artesão, Sangue Frio, Remendo, Sucateiro, Eletrônica, Arrombamento).
- **Relógio do jogo**: no abrigo, 1 s = 1 min; na zona, o tempo corre 4x; dormir passa o tempo (2 h, 8 h, até amanhecer ou até a noite). Produções e coletor de água seguem o relógio. Jogo fechado não avança.
- **Ferimentos** (vida única): sangramento leve (bandagem) e forte (torniquete ou kit cirúrgico), fratura de braço e de perna (tala), dor (analgésico), torção (bandagem), infecção (antibiótico). A tecla H trata o mais grave primeiro.
- **Frio**: gorro, casaco, luvas e botas, com isolamento, proteção contra água e desgaste. Capacete sobre o gorro aquece menos. Lama e água molham; roupa molhada quase não aquece. Temperatura do corpo: com frio, tremendo, hipotermia.
- **Fogo e comida**: fogareiro (com querosene) ou lenha, com fósforos, acendem fogo na zona: aquece, seca e cozinha. Comida crua rende pouco; cozida rende mais e aquece. Os alimentos não estragam.
- **Só na zona**: fome, sede, cansaço, frio do corpo e ferimentos existem só durante a incursão. Toda incursão começa alimentado, hidratado e descansado; na volta, a Irina trata os ferimentos e a vida se recupera com o tempo (mais rápido com posto médico e beliches).
- **Conforto (bônus, sem castigo)**: comida quente (cozinha ou fogão) antes de sair faz fome e sede caírem pela metade na primeira meia hora da incursão (vale por 6 h); dormir 4 h ou mais no beliche com o bunker a 14 °C ou mais dá +10% de fôlego (vale por 12 h). No abrigo, comida fria não é consumida.
- **Peso por faixas**: leve, pesado, sobrecarregado, crítico. A mochila dá carga extra; comer e beber bem dá +4 kg; Vigor sobe a carga.
- **HUD**: vida e fôlego sempre visíveis; o resto aparece como ícone só quando foge do normal. Detalhes em Tab → Condição.
- **Dificuldade**: Turista, Stalker ou Veterano, com ajuste fino de fome, frio, cansaço, ferimentos, quantidade de inimigos (30% a 160%) e regra de morte. Dá para mudar no meio do jogo pela pausa no abrigo (vale a partir da próxima incursão).
- **Quantidade de inimigos**: Lesnoye (fácil) é bem mais vazio que Vostok-12. Tudo escala com a dificuldade: grupo inicial, ninhos, pontos quentes, comboio, ondas, teto de cinzentos vivos e matilhas de lobos e cães.
- **Grays**: comum (corpo a corpo), psíquico (ataque à distância contra a mente; a máscara de gás reduz) e ancião (se teleporta).
- **Visão e luz**: só se vê o que está no campo de visão; à noite, só o que a lanterna alcança.
- **Armas (17)**: pistolas (PM, PSM, TT, Nagant, Stechkin APS), submetralhadoras e carabinas (PPSh-41, Bizon, AKS-74U, SKS, Saiga-12, IZh-81), fuzis e metralhadora (AKM, AK-74, RPK, VSS Vintorez) e de precisão (Mosin, SVD).
- **Pentes**: são itens que guardam a própria munição. R troca pelo pente mais cheio do colete ou dos bolsos; o vazio vai para a mochila. R duas vezes larga o vazio no chão e é mais rápido. Arraste munição sobre o pente para enchê-lo (no abrigo, na hora; na zona, bala a bala, e atirar interrompe). Nagant, IZh-81, SKS e Mosin carregam bala a bala.
- **Munição**: o HUD mostra só se o pente está cheio, na metade ou no fim; T confere o número exato. A munição achada na zona pode ser nova, velha ou úmida, e só se sabe examinando ou usando. Velha, úmida e artesanal (feita na bancada) falham e travam mais. Comerciantes vendem sempre nova.
- **Travamento e desgaste**: falha de disparo ou arma travada; B desengasga (1 a 2 s). A arma gasta trava mais e vale menos. Kit de reparo de campo conserta em qualquer lugar, mas baixa o estado máximo; a bancada e o Volkov restauram sem perda.
- **Armeiro** (bancada ou Tab → arma → Armeiro): 5 encaixes (mira, boca do cano, coronha, tático e pente) com colimador, lunetas PSO-1 e PU, silenciadores, quebra-chamas, compensador, coronhas, lanterna tática, mira laser, empunhadura e pentes estendidos ou tambores. Mostra dano, dispersão, recuo, ruído, clarão, alcance, peso, estado e chance de travar. Na zona, cada troca leva 3 s parado.
- **Salas bloqueadas**: entulho (tábuas, pregos e pá de sapador) ou porta emperrada (parafusos e pé de cabra). O personagem trabalha horas do relógio. A sala do laboratório tem porta blindada soldada: com o gerador ligado, disco de corte e pé de cabra.
- **Diesel e calor**: o gerador gasta cerca de 1 galão a cada 10 h com tudo ligado. Sem diesel, a luz cai, a produção elétrica para e o bunker esfria aos poucos. O fogão a lenha aquece sem eletricidade e cozinha (cada lenha queima 5 h). O bunker frio não pune o personagem: só tira o bônus de descanso (o beliche precisa de 14 °C). Lampiões de querosene iluminam sem energia (acendem com fósforo). Lenha: comprada do Tolik, achada na zona ou rachada no toco do pátio com um machado (até 4 por dia).
- **Ações no objeto**: abastecer o gerador com o galão, pôr lenha, acender lampiões, cozinhar no fogão, deitar no colchonete. O personagem vai até o objeto e a ação tem animação.
- **UAZ-469**: sempre parte, sem combustível. Mostra os bônus de conforto antes de sair. O porta-malas guarda o que volta das incursões com kit.
- **Seguro (Volkov)**: escolha os itens e pague 12% do valor. Se morrer ou sumir, cada item tem 70% (Lesnoye) ou 55% (Vostok-12) de chance de voltar, 24 h de jogo depois.
- **Kit de saqueador**: 3 kits sorteados a cada 12 h, de graça. O seu equipamento fica no abrigo; o kit é fraco, vem com saco de lona (sem bolso seguro) e só sai de dia. O que você trouxer é seu.
- **Moradores**: refugiados chegam por chamados no rádio e por missões, até 8. Andam, conversam, comem, dormem, sentam em volta da fogueira e saem em expedições próprias; quando voltam, contam o que viram e deixam saque no baú do salão. Quanto mais moradores, mais saque. Não há gestão nem custo.
- **Produção passiva**: filtro de água, horta hidropônica (batata e chá, com energia) e destilaria de samogon (precisa de batata).
- **Estações**: ano de 28 dias, 7 por estação, começando no outono. Outono com chuva, neblina e folhas amarelas; inverno de −5 a −20 °C (mais frio à noite e com vento), com neve no chão e nos telhados, árvores peladas e rios congelados que viram caminho; primavera com degelo; verão curto. A troca de estação é gradual, e o pátio do abrigo acompanha.
- **Tempo de cada incursão**: céu limpo, chuva (molha a roupa ao ar livre, abafa os passos), neve (marca pegadas), neblina (você e os Grays enxergam bem menos), vento (esfria e cobre ruído) e nevasca (tudo isso junto). Partículas, névoa, som de chuva e de vento.
- **Previsão e condições (UAZ)**: 7 janelas de 4 h com tempo e condição. Condições especiais, sempre anunciadas: ninho ativo (mais Grays nos ninhos, saque melhor), comboio abatido (caminhões, BTR, caixas militares e corpos na estrada, com guarda), tempestade psíquica e nevasca. Com condição: +1 item por contêiner, +25% de XP (+40% na tempestade) e kit de saqueador bloqueado.
- **Tempestade psíquica**: com rádio portátil o aviso chega 75 s antes de cada onda; sem ele, só a sirene, 25 s antes (a faixa roxa no topo conta o tempo). A onda dura 16 s e machuca quem está ao ar livre (máscara de gás e o talento da mente reduzem); sob um teto, nada. Depois de cada onda caem cristais psíquicos e alguns Grays acordam.
- **Animais e caça**: lobos em bando e cães ferais atacam, o javali investe e pode fraturar a perna, o cervo foge. Fogo e ferimentos os espantam. Com faca, facão ou machadinha, E na carcaça esfola (5 s parado): carne (crua; cozida no fogo ou na cozinha), gordura e pele. A bancada faz ushanka de lobo, luvas de pele, unty e tulup (roupa de inverno); a gordura entra no ensopado (cozinha) e no kit de reparo de campo (bancada). Peles também se vendem.
- **Pegadas**: na neve ficam as suas, as dos Grays e as dos bichos; no inverno os Grays seguem rastro fresco. Rastreamento sobe esfolando e seguindo rastros, e deixa ver as pegadas de bichos fora da neve.
- **Bilhetes e esconderijos**: bilhetes achados na zona apontam um de 6 esconderijos por mapa (poço, cova, tijolos soltos) ou contam histórias de quem entrou antes. Com o bilhete na bagagem, o esconderijo aparece no lugar e marcado no mapa; abrir gasta o bilhete.
- **Chaves e portas trancadas**: as chaves têm usos contados (3 a 5) e abrem portas, armários e cofres: armazém do kolkhoz e armário do comandante (Lesnoye), cofre do diretor e depósito da fábrica (Vostok-12). Aparecem no saque e no Tolik.
- **Pontos quentes e corpos**: lugares fixos com saque melhor e guarda (caminhão do cordão e posto de escuta em Lesnoye; farmácia e arsenal em Vostok-12), às vezes já saqueados. Corpos de soldados e de stalkers trazem a arma, o colete e o que usavam.
- **Pilhas e aparelhos**: lanterna, dosímetro, detector e rádio portátil gastam pilha só ligados ou na bagagem. A pilha mostra a carga; arraste uma pilha sobre o aparelho para trocar. Aparelho molhado falha (a lanterna pisca). A pilha recarregável carrega no abrigo com o gerador ligado.
- **Contaminação** (só na zona): perto das colmeias, das distorções e na onda da tempestade, e também pelo que você carrega (fragmentos e material alienígena fora da caixa blindada). Só o dosímetro mede. Acima de 60: perde vida, o nariz sangra e aparecem vultos; acima de 85, pior. Cistamina (bloqueia por um tempo), injeção descontaminante e máscara. Zera na volta.
- **Itens contaminados**: material alienígena e fragmentos que voltam fora da caixa blindada voltam contaminados. O Volkov não compra; os outros pagam pouco. A câmara de descontaminação limpa sozinha, com o tempo do relógio.
- **Distorções psíquicas e fragmentos**: bolsões de ar tremido, ao ar livre e muitas vezes perto das colmeias. Dentro, a mente apanha e a contaminação sobe. Em volta ficam fragmentos invisíveis: o detector bipa mais rápido conforme a distância e os revela de perto (o nível 2 aponta a direção; o 3 mostra o brilho). Depois de cada onda de tempestade, as distorções mudam de lugar e surgem fragmentos novos.
- **Cinto de fragmentos**: fragmentos presos no cinto dão um bônus e uma pena (8 tipos). Desconhecidos ("?") até serem estudados no laboratório; presos no cinto agem mesmo assim.
- **Estresse** (só na zona): sobe no escuro sem luz, ferido, com Grays à vista, dentro de distorções e na tempestade. Alto: mãos tremem, sons falsos, a visão fecha e, no pânico, vultos. Cigarro, samogon, fogo e o dia baixam; Sangue Frio segura. Zera no abrigo.
- **Arrombar e desmontar**: gazua (silenciosa, parado, pode quebrar) e pé de cabra (rápido e barulhento; não abre cofre) abrem cadeados e portas sem chave. Desmontar transforma itens em peças (na zona leva 4 s parado); Sucateiro rende mais.
- **Laboratório** (sala lacrada do bunker): estuda fragmentos, analisa tecido cinzento e implantes para ganhar pontos de pesquisa e pesquisa receitas: cistamina, injeção descontaminante, injeção antipsíquica, caixa blindada, pilha recarregável, detector nível 2 e 3, cintos maiores. Para sem energia.
- **Vida no abrigo**: os comerciantes seguem horários de trabalho e sono, há uma gata, o rádio toca, e sem energia aparecem gotas, vapor da respiração e luz piscando.

## Controles

| Tecla | Ação |
|---|---|
| WASD | Andar |
| Shift | Correr |
| C | Agachar (na zona) · ficha do personagem (no abrigo) |
| Mouse / clique / botão direito | Mirar / atirar / mirar com precisão |
| 1 · 2 · 3 · roda do mouse | Trocar arma |
| 4 a 9 | Atalhos da mochila (remédio, comida, granada) |
| R · F · G · H | Trocar o pente (duas vezes: rápido) · golpe rápido · granada · tratar o ferimento mais grave |
| B · T | Desengasgar a arma · conferir a munição |
| E | Interagir, vasculhar, pagar, cozinhar no fogo, arrombar (gazua ou pé de cabra); no abrigo: estações, portas, escada, fogão, lampiões, baú, UAZ, moradores |
| Tab | Inventário |
| L · M · O | Lanterna · mapa (precisa do item) · lista de saídas |
| J | Missões (no abrigo) |
| Esc | Fechar janelas / pausa |

### Celular (deitado)

| Controle | Ação |
|---|---|
| Joystick esquerdo | Andar; até a borda, correr |
| Mira automática (padrão) | Trava no inimigo visível mais próximo dentro do alcance da arma, e também vira para um cinzento que já te persegue. Animal manso só vira alvo se não houver ameaça. Sem alvo, olha para onde anda |
| Botão ATIRAR | Segurar atira (vira GOLPEAR sem arma de fogo). Segurar também para de correr, porque correndo não se atira |
| Mira manual (opção na pausa) | Joystick direito mira; até a borda, atira. Assistência leve, liga e desliga na pausa. No estande do abrigo a mira é sempre manual |
| Botões à direita | Recarregar (vira Desengasgar com a arma travada), trocar arma, mirar com precisão, golpe, agachar |
| Botões de contexto | Interagir (mostra a ação), tratar ferimento, granada, mapa e lanterna aparecem só quando servem |
| Rodapé | Toque nos atalhos; toque na munição para conferir |
| Mochila | Toque: informações · toque duplo: transferir · segurar e arrastar: mover (botão Girar) · segurar parado: ações · deslize rápido: rolar |
| Tela cheia | No menu e na pausa. No Android trava a tela deitada; no iPhone o navegador não trava, e em pé aparece um aviso e a incursão pausa |
| Vibração | No tiro, no dano, na explosão próxima, no aviso da tempestade, na extração e na morte. Liga e desliga na pausa. Só no Android, e o navegador ou o aplicativo podem bloquear |

## Progresso e conjuntos

- **Cópia do progresso** (menu inicial e pausa no abrigo): o progresso fica só no navegador. Exportar gera um código de texto (comprimido, com soma de verificação) para copiar ou baixar como arquivo; importar aceita o código colado ou o arquivo. Antes de importar ou de começar um novo jogo, o progresso atual fica guardado e pode ser recuperado no mesmo lugar. A cada 6 incursões sem cópia aparece um lembrete.
- **Conjuntos de equipamento** (botão Conjuntos no inventário do abrigo e linha "Montar conjunto salvo" no UAZ): até 4. Guardam armas, roupas, colete, mochila, atalhos e o que vai dentro. Montar puxa do depósito (a mesma arma, se ainda existir; senão a mais inteira do mesmo modelo; pentes mais cheios primeiro), carrega armas e pentes com a munição do depósito e avisa o que faltou. Se a mochila ou o colete de carga forem trocados, o que estava neles vai para o depósito.
- **Direção do dano**: na incursão, uma marca vermelha em volta do personagem aponta de onde veio o golpe ou o tiro psíquico.

## Instalar como app

Publicado num endereço http(s) (GitHub Pages), o jogo traz manifesto, ícones e um service worker: no Android, o menu do jogo mostra **Instalar como app** (ou menu ⋮ do Chrome → Instalar app); no iPhone, Safari → Compartilhar → Adicionar à Tela de Início. Instalado, abre em tela cheia e deitado (no iPhone a tela não trava), sem a barra do navegador, e funciona sem internet: com internet busca sempre a versão nova. O progresso do app instalado é separado do navegador e do Claude; use a Cópia do progresso para levar de um para o outro. Dentro do Claude e aberto como arquivo local, nada disso é ativado.

## Testes

`zona-cinza/tests/` tem 19 testes de navegador (Playwright + Chromium) que jogam o jogo de verdade: abrigo, incursão, armas, sobrevivência, zona, celular, mira automática, quantidade de inimigos, cópia do progresso, conjuntos e app instalável (servidor local, sem internet). `node zona-cinza/tests/run-all.js` roda todos; `node zona-cinza/tests/run-all.js 13 17` roda só alguns. Precisa de `npm i -D playwright` e `npx playwright install chromium`.

## Arte

Pacotes livres (CC0) e arte desenhada em código. Lista completa em `zona-cinza/CREDITOS.md`.

---

# GEADA — Sobrevivência no Apocalipse Alienígena

Jogo 2D visto de cima, no estilo extração: você parte da base, vasculha zonas da cidade congelada e precisa voltar antes da nevasca.

## Como jogar

Abra o arquivo `geada/index.html` no navegador (dois cliques). Não precisa instalar nada. Funciona no PC e no celular, e o progresso fica salvo no próprio navegador.

## Ciclo do jogo

1. **Base**: prepare a mochila e o equipamento, fabrique itens na oficina e entregue as peças do projeto de fuga.
2. **Expedição**: escolha a zona (Subúrbio, Hospital, Centro e Nave Caída) conforme a previsão do tempo.
3. **Na rua**: vasculhe prédios, carros e corpos. Os tiros fazem barulho e atraem hordas; as armas brancas são silenciosas.
4. **Extração**: chegue a um ponto de extração antes da nevasca. Se morrer, você perde tudo o que carregava.
5. **Objetivo**: montar o **rádio** (libera a Nave Caída) e depois o **veículo blindado** para fugir da cidade.

Cada saída leva um dia, e a base consome 1 ração e 1 combustível por dia.

## Atmosfera

- **Período do dia** sorteado por zona (manhã, tarde, anoitecer, noite). À noite tudo fica escuro, mas o saque rende mais.
- **Lanterna**: ilumina um cone à frente e ajuda a ver no escuro, mas os alienígenas também enxergam você de mais longe.
- **Trilha sonora e sons de ambiente** gerados no próprio jogo: vento, passos, batimentos quando há perseguição, uivos e tiros ao longe.
- **Cidade detalhada**: telhados que somem quando você entra, móveis, postes, faixas nas ruas, pegadas na neve e ninhos alienígenas.
- **Rádio da base** com mensagens e dicas, e **bilhetes** espalhados pela cidade (ficam guardados na aba Projeto de fuga).

## Controles

| PC | Celular | Ação |
|---|---|---|
| WASD / setas | Joystick (lado esquerdo) | Mover (empurrar até o fim para correr) |
| Shift | — | Correr |
| C | 🤫 | Agachar (silencioso) |
| Mouse + clique | ⚔️ (mira automática) | Atacar |
| 1 / 2 / botão direito | 🔁 | Trocar arma |
| R | 🔄 | Recarregar |
| E | ✋ | Vasculhar / abrir |
| Tab | 🎒 | Mochila (usar e largar itens) |
| Q | 🩹 | Curar |
| F | — | Comer ou beber algo quente |
| G / T | — | Fogareiro / sinalizador |
| L | 🔦 | Lanterna |
| M | 🔊 | Som liga/desliga |
| N | 🎵 | Música liga/desliga |
| P / Esc | ⏸ | Pausa |
