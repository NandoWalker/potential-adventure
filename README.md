# ZONA CINZA — extração na Rússia de 1994

Jogo de extração 2D visto de cima, em pixel art. Uma região rural da Rússia pós-soviética foi isolada depois do aparecimento dos **Grays**. Você vive num bunker, entra na zona, vasculha, luta e tenta extrair antes que o tempo acabe.

**Para jogar:** abra `zona-cinza/index.html` no navegador do PC (teclado e mouse). Não precisa instalar nada; o progresso fica salvo no navegador.

## Ciclo

1. **Abrigo (andável)**: construa e melhore 10 módulos (gerador, bancada, posto médico, cozinha, beliches, rádio, ventilação, coletor de água, estande de tiro, depósito), produza itens, negocie com 3 comerciantes e cumpra missões.
2. **Incursão**: escolha o mapa (Lesnoye ou Vostok-12) e a hora de chegada (agora, de dia ou à noite). A viagem leva 1 h de jogo. Cada entrada sai por um lado do mapa e tem saídas próprias; algumas pedem chave ou pagamento.
3. **Na zona**: vasculhe contêineres (os itens aparecem aos poucos), mate Grays e junte saque marcado como "encontrado na zona".
4. **Extração**: fique 7 s numa saída. Se morrer ou o tempo acabar, perde tudo, menos o **bolso seguro** (a regra pode ser ajustada no novo jogo).

## Sistemas

- **Inventário em grade** com mochila, colete, bolsos, bolso seguro e depósito. Arrastar, girar (R), transferência rápida (Shift+clique) e menu de contexto.
- **Personagem**: nível com pontos de talento, e 11 habilidades que sobem com o uso (Resistência, Força, Vigor, Metabolismo, Furtividade, Pontaria, Manuseio, Primeiros Socorros, Garimpo, Sobrevivência, Artesão).
- **Relógio do jogo**: no abrigo, 1 s = 1 min; na zona, o tempo corre 4x; dormir passa 8 h. Produções e coletor de água seguem o relógio. Jogo fechado não avança.
- **Ferimentos** (vida única): sangramento leve (bandagem) e forte (torniquete ou kit cirúrgico), fratura de braço e de perna (tala), dor (analgésico), torção (bandagem), infecção (antibiótico). A tecla H trata o mais grave primeiro.
- **Frio**: gorro, casaco, luvas e botas, com isolamento, proteção contra água e desgaste. Capacete sobre o gorro aquece menos. Lama e água molham; roupa molhada quase não aquece. Temperatura do corpo: com frio, tremendo, hipotermia.
- **Fogo e comida**: fogareiro (com querosene) ou lenha, com fósforos, acendem fogo na zona: aquece, seca e cozinha. Comida crua rende pouco; cozida rende mais e aquece. Os alimentos não estragam.
- **Cansaço e sono**: sobe acordado e com esforço; cansado e exausto reduzem o fôlego. Dorme-se nos beliches.
- **Peso por faixas**: leve, pesado, sobrecarregado, crítico. Comer e beber bem dá +4 kg; Vigor sobe a carga.
- **HUD**: vida e fôlego sempre visíveis; o resto aparece como ícone só quando foge do normal. Detalhes em Tab → Condição.
- **Dificuldade**: Turista, Stalker ou Veterano, com ajuste fino de fome, frio, cansaço, ferimentos, quantidade de cinzentos e regra de morte.
- **Grays**: comum (corpo a corpo), psíquico (ataque à distância contra a mente; a máscara de gás reduz) e ancião (se teleporta).
- **Visão e luz**: só se vê o que está no campo de visão; à noite, só o que a lanterna alcança.
- **Armas (17)**: pistolas (PM, PSM, TT, Nagant, Stechkin APS), submetralhadoras e carabinas (PPSh-41, Bizon, AKS-74U, SKS, Saiga-12, IZh-81), fuzis e metralhadora (AKM, AK-74, RPK, VSS Vintorez) e de precisão (Mosin, SVD).
- **Pentes**: são itens que guardam a própria munição. R troca pelo pente mais cheio do colete ou dos bolsos; o vazio vai para a mochila. R duas vezes larga o vazio no chão e é mais rápido. Arraste munição sobre o pente para enchê-lo (no abrigo, na hora; na zona, bala a bala, e atirar interrompe). Nagant, IZh-81, SKS e Mosin carregam bala a bala.
- **Munição**: o HUD mostra só se o pente está cheio, na metade ou no fim; T confere o número exato. A munição achada na zona pode ser nova, velha ou úmida, e só se sabe examinando ou usando. Velha, úmida e artesanal (feita na bancada) falham e travam mais. Comerciantes vendem sempre nova.
- **Travamento e desgaste**: falha de disparo ou arma travada; B desengasga (1 a 2 s). A arma gasta trava mais e vale menos. Kit de reparo de campo conserta em qualquer lugar, mas baixa o estado máximo; a bancada e o Volkov restauram sem perda.
- **Armeiro** (bancada ou Tab → arma → Armeiro): 5 encaixes (mira, boca do cano, coronha, tático e pente) com colimador, lunetas PSO-1 e PU, silenciadores, quebra-chamas, compensador, coronhas, lanterna tática, mira laser, empunhadura e pentes estendidos ou tambores. Mostra dano, dispersão, recuo, ruído, clarão, alcance, peso, estado e chance de travar. Na zona, cada troca leva 3 s parado.

## Controles

| Tecla | Ação |
|---|---|
| WASD | Andar |
| Shift | Correr |
| C | Agachar (na zona) · ficha do personagem (no abrigo) |
| Mouse / clique / botão direito | Mirar / atirar / mirar com precisão |
| 1 · 2 · 3 · roda do mouse | Trocar arma |
| R · F · G · H | Trocar o pente (duas vezes: rápido) · golpe rápido · granada · tratar o ferimento mais grave |
| B · T | Desengasgar a arma · conferir a munição |
| E | Interagir, vasculhar, pagar, cozinhar no fogo |
| Tab | Inventário |
| L · M · O | Lanterna · mapa (precisa do item) · lista de saídas |
| J | Missões (no abrigo) |
| Esc | Fechar janelas / pausa |

## Arte

Pacotes livres (CC0) e arte desenhada em código. Lista completa em `zona-cinza/CREDITOS.md`.

---

# GEADA — Sobrevivência no Apocalipse Alienígena

Jogo 2D visto de cima, no estilo extração: você parte da base, vasculha zonas da cidade congelada e precisa voltar antes da nevasca.

## Como jogar

Abra o arquivo `index.html` no navegador (dois cliques). Não precisa instalar nada. Funciona no PC e no celular, e o progresso fica salvo no próprio navegador.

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
