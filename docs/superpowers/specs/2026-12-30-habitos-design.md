# App Hábitos: documento de desenho

## Para quê
App pessoal, para iPhone, que ajuda a **manter a rotina**: abrir, tocar, está registado. Áreas: saúde e corpo, mente e leitura. O aspeto segue a imagem de referência dada pelo utilizador.

**Falha se:** registar um hábito diário exigir mais do que um toque, se perder dados sem aviso, ou se o ecrã Hoje não parecer o da imagem.

## Fora do âmbito
Lembretes, temporizador, desafios, catálogo de sugestões, conta ou sincronização, versão própria para iPad ou computador, importação dos hábitos da Metas 2027.

## Abordagens
| Opção | Balanço |
|---|---|
| **A. App web na pasta `habitos/` deste repositório (escolhida pelo utilizador)** | Arranque imediato e mesma tecnologia; duas apps no mesmo repositório |
| B. App web em repositório novo | Separação total; mais um repositório para gerir |
| C. App nativa | Lembretes sem servidor, que não são pedidos; exige Mac e conta paga da Apple |

## Decidido pelo utilizador
- App separada, para iPhone, com dados só no equipamento.
- Registo feito/não feito, contador até à meta e limite máximo.
- Frequência diária, dias fixos da semana ou X vezes por semana.
- Separadores Todo o dia, Manhã, Tarde e Noite.
- Falhar volta a sequência a zero. Pode registar-se qualquer dia passado.
- Estatísticas: sequências, taxa de cumprimento, comparação de períodos.
- Barra inferior: Hoje, Hábitos, +, Estatísticas, Definições.
- Disposição, cores e estilo da imagem, com ilustração e ícones originais.
- Num hábito com limite, um dia sem registos conta como cumprido.
- Cópia de segurança em Definições.

## Ecrãs

### Hoje
```
 ☰            Hoje             ⚙
 QUI SEX SÁB DOM SEG TER QUA [QUI] SEX
 15  16  17  18  19  20  21  [22]  23
      (nuvens, colinas, árvores, aves)
    Noite  [Todo o dia]  Manhã  Tarde
 ┌──────────────────────────────────┐
 │ 💧  Beber água               0/5 │
 │     ★ Novo                 copos │
 └──────────────────────────────────┘
 Hoje  Hábitos   (+)   Estat.  Defin.
```
- A faixa mostra 7 dias passados, hoje e amanhã, e desliza para trás até ao início do hábito mais antigo. Amanhã vê-se, mas não se regista.
- O título muda para a data quando o dia escolhido não é hoje.
- ☰ abre Hábitos; ⚙ abre Definições.
- **Todo o dia** mostra todos os hábitos do dia. Manhã, Tarde e Noite mostram só os desse período.
- **Toque à direita do cartão:** feito/não feito alterna; contador e limite somam 1.
- **Toque no resto do cartão:** abre a folha do hábito, com −, + e valor direto, sequência atual e Editar.
- Por baixo do nome: "★ Novo" ou, com sequência, "★ 12 dias seguidos".
- Meta cumprida: o valor passa a visto. Limite ultrapassado: valor a vermelho.
- Hábitos semanais aparecem todos os dias e mostram também "2/3 na semana".

### Hábitos
Lista com editar, mudar a ordem e arquivar. Os arquivados ficam numa secção própria, onde se podem repor ou eliminar com confirmação.

### Novo/Editar hábito (folha)
Nome, ícone, cor, tipo de registo, meta e unidade, frequência, período do dia, data de início (hoje por omissão, pode ser anterior).

### Estatísticas
- Por hábito: sequência atual, melhor sequência e taxa da semana e do mês.
- Global: taxa da semana e do mês, com a diferença em pontos percentuais face ao período anterior.

### Definições
Descarregar cópia de segurança, repor a partir de cópia (substitui tudo, com confirmação) e aviso de que apagar a app apaga os dados.

## Regras de cálculo
1. Datas em `AAAA-MM-DD` no fuso do iPhone. A semana começa à segunda-feira.
2. **Dia cumprido:** feito ≥ 1; contador ≥ meta; limite ≤ máximo.
3. O dia de hoje por cumprir não quebra a sequência. Num limite, hoje só soma depois de o dia fechar, mas ultrapassá-lo põe logo a sequência a zero.
4. Dias fixos: os dias não previstos são ignorados.
5. X vezes por semana: a sequência conta semanas. A semana em curso não quebra; a semana de início, se incompleta e não cumprida, é ignorada.
6. O limite máximo só se combina com frequência diária ou dias fixos.
7. Mudar meta, tipo ou frequência vale de hoje em diante; o passado mantém a regra da altura. Mudar o tipo de frequência recomeça a sequência atual, sem apagar a melhor; mudar só a meta não.
8. Taxas: contam dias fechados, até ontem. Compara-se com o mesmo número de dias do período anterior (no mês, até ao último dia existente). Sem dias fechados, mostra "—".
9. Taxa dos semanais: feitos no troço da semana a dividir pelo previsto proporcional a esses dias, com máximo de 100%. Uma semana repartida por dois meses é avaliada desde segunda-feira em ambos.
10. Taxa global: total cumprido a dividir pelo total previsto.
11. O tempo em arquivo não conta, nem como falha nem como dia cumprido.
12. A data de início pode recuar, no máximo, dois anos.

## Aspeto
Cores amostradas da imagem:

| Elemento | Cor |
|---|---|
| Fundo superior e barra | `#1a1a1a` |
| Zona da lista | `#282828` |
| Cartão, dia e separador ativos | `#333333` |
| Zona de ação do cartão | `#454545` |
| Nuvens / colina | `#222222` / `#2c2c2c` |
| Azul (principal) | `#428bf4` |
| Laranja / amarelo | `#e6826a` / `#f0bb55` |
| Rosa / verde | `#e0476f` / `#498a74` |
| Aves | `#f5d8ae` |

Letra Raleway, incluída na app, com algarismos alinhados. Só tema escuro. Áreas de toque com 44 px no mínimo.

## Restrições
- Funciona sem internet depois da primeira abertura; nenhum dado sai do equipamento.
- A Metas 2027 só leva duas exclusões de configuração, para não tentar compilar nem verificar a pasta nova.
- Publicar no Vercel é um passo à parte e só com autorização do utilizador.

## Ao critério de quem constrói
Desenho dos ícones e da paisagem, animações discretas, organização interna dos componentes.
