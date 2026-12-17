---
layout: post
title: "Dividendos todo mês com 3 BDRs: o que aconteceu nos últimos três anos"
date: 2026-12-17 09:00:00
description: "Reprodução empírica de dezembro de 2023 a dezembro de 2026 da estratégia semanal com MCDC34, COLG34 e MDLZ34, comparada a CDI, IVVB11, DIVO11 e ITUB4 em retorno, impostos, volatilidade, drawdown e Sharpe."
tags: [bdrs, dividendos, backtest, gestao-de-risco, mercado-financeiro, renda-variavel, python, analise-de-dados]
categories: [estudos, mercados]
author: "Pablo Diego Pereira"
thumbnail: assets/img/posts/bdr-dividendos-mensais-tres-anos/thumbnail.png
toc:
  beginning: true
mermaid:
  enabled: true
  zoomable: true
tufte_charts: true
---

Circula bastante em vídeos curtos de finanças uma receita pronta para receber dividendos nos doze meses do ano usando apenas três empresas listadas na B3 via BDRs: McDonald's (`MCDC34`), Colgate-Palmolive (`COLG34`) e Mondelez (`MDLZ34`). A promessa básica está certa no calendário, já que cada uma paga em quatro meses diferentes e as três juntas cobrem o ano inteiro sem buracos. Porém, quando colocamos os preços reais, a mordida do imposto americano, a volatilidade diária e o custo de oportunidade na ponta do lápis entre dezembro de 2023 e dezembro de 2026, a carteira entregou menos retorno com mais oscilação do que alternativas bem mais simples.

Num aporte regular de R$ 1.500 por mês durante três anos (R$ 54.000 tirados do bolso), a combinação dos três BDRs terminou em R$ 60.609,75 com reinvestimento automático dos proventos, ou R$ 59.845,05 já descontando 15% de Imposto de Renda sobre o ganho de capital numa venda final. Nas mesmas datas de compra, 100% do CDI líquido entregou R$ 64.418,54, o `IVVB11` (S&P 500 em reais) chegou a R$ 65.103,27 líquidos e até o `DIVO11` (ETF brasileiro de dividendos) ficou um pouco à frente, com R$ 60.484,96 após imposto. Para ter um contraponto brasileiro de pagador mensal com uma única ação, o Itaú Unibanco (`ITUB4`) terminou em R$ 65.923,43 brutos (R$ 64.994,82 após 15% de IR numa venda única), apesar de ter oscilado bastante ao longo do caminho.

---

### Como funciona a mecânica das três semanas?

A regra do vídeo divide o mês em três aportes iguais: na primeira semana entra McDonald's (`MCDC34`), que distribui em março, junho, setembro e dezembro; na segunda semana entra Colgate (`COLG34`), com pagamentos em fevereiro, maio, agosto e novembro; e na terceira semana entra Mondelez (`MDLZ34`), fechando janeiro, abril, julho e outubro.

```mermaid
flowchart LR
    S1["Semana 1 · 1º pregão ≥ dia 1<br/>McDonald's (MCDC34)"] --> P1["Paga em Mar · Jun · Set · Dez"]
    S2["Semana 2 · 1º pregão ≥ dia 8<br/>Colgate (COLG34)"] --> P2["Paga em Fev · Mai · Ago · Nov"]
    S3["Semana 3 · 1º pregão ≥ dia 15<br/>Mondelez (MDLZ34)"] --> P3["Paga em Jan · Abr · Jul · Out"]
    P1 --> C["Cobertura: 12/12 meses do ano"]
    P2 --> C
    P3 --> C
```

O desenho original usa R$ 100 por empresa (R$ 300 no total), valor escolhido muito mais pelo apelo redondo de rede social do que pela realidade operacional da bolsa brasileira. Diferente das ações brasileiras no mercado fracionário, BDRs são negociados com lote mínimo de uma unidade. E é aí que surge o primeiro tropeço prático da conta original: até julho de 2026, antes de passar por um desdobramento de 3 para 1, um único BDR da `MDLZ34` custava entre R$ 139,00 e R$ 211,88 na B3.

{% include tufte_chart.liquid
   id="chart-precos-b3"
   title="Preços nominais reais dos três BDRs na B3 (dez/2023 – dez/2026)"
   subtitle="Valores de tela sem ajuste retrospectivo do desdobramento 3:1 da MDLZ34 em julho de 2026"
   src="/assets/data/posts/bdr-dividendos-mensais-tres-anos/precos-nominais-b3.json"
   caption="Com R$ 100 por semana, a compra de MDLZ34 travou durante quase todo o período pré-split. Com R$ 500 por semana, todas as compras rodam sem gargalo."
   source="B3 / Yahoo Finance"
%}

Para testar o mérito financeiro da estratégia sem que o estudo ficasse preso em troco acumulado na corretora, adaptei o exercício principal para um aporte constante de R$ 500 por semana (R$ 1.500 por mês), mantido por 36 meses entre dezembro de 2023 e novembro de 2026, com marcação a mercado no fechamento de 16 de dezembro de 2026. Esse valor passa com folga acima do preço máximo nominal dos três BDRs e também compra pelo menos uma cota inteira do `DIVO11`, do `IVVB11` e dezenas de ações do `ITUB4` em todas as semanas do período.

---

### O que aconteceu com R$ 1.500 por mês nos últimos três anos

Na simulação principal, o investidor coloca R$ 500 no primeiro pregão a partir do dia 1 (`MCDC34`), R$ 500 a partir do dia 8 (`COLG34`) e R$ 500 a partir do dia 15 (`MDLZ34`) todos os meses, somando 108 ordens e R$ 54.000 aplicados. Os benchmarks, incluindo o `ITUB4`, receberam exatamente esses mesmos 108 fluxos de R$ 500 nas mesmas datas, para não haver distorção de calendário.

{% include tufte_chart.liquid
   id="chart-evolucao"
   title="Evolução do patrimônio com aportes mensais de R$ 1.500 (dez/2023 – dez/2026)"
   subtitle="Carteira teórica fracionada dos 3 BDRs com reinvestimento vs. CDI líquido, IVVB11, DIVO11 e ITUB4 (aportado: R$ 54.000)"
   src="/assets/data/posts/bdr-dividendos-mensais-tres-anos/evolucao-patrimonio.json"
   caption="Valores brutos de mercado na data final, exceto o CDI que já aparece líquido de IR regressivo por lote."
   source="B3 / Yahoo Finance / Banco Central (SGS 12)"
%}

Quando colocamos tudo na mesma régua fiscal, a diferença entre ter fluxo mensal e ter retorno líquido aparece logo. No Brasil, BDRs e ETFs de renda variável pagam 15% de Imposto de Renda sobre o ganho de capital na venda, sem aquela isenção mensal de R$ 20 mil que vale para ações brasileiras. No caso do `ITUB4`, a tabela aplica 15% na liquidação final por ser uma venda única acima de R$ 20 mil, mas na prática o investidor poderia fracionar as vendas abaixo de R$ 20 mil por mês e zerar esse IR de saída, vantagem que nenhum BDR oferece. Nos ativos com reinvestimento, os proventos líquidos reaplicados somam ao custo médio de aquisição para evitar dupla tributação na saída.

| Estratégia (R$ 1.500/mês · R$ 54.000 aportados) | Patrimônio bruto | Retorno bruto | TIR a.a. (bruta) | Patrimônio pós-IR | Retorno pós-IR | TIR a.a. (pós-IR) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| 3 BDRs (com reinvestimento) | R$ 60.609,75 | +12,24% | 7,53% | R$ 59.845,05 | +10,82% | 6,69% |
| 3 BDRs (sem reinvestimento) | R$ 60.451,93 | +11,95% | 7,36% | R$ 59.707,31 | +10,57% | 6,54% |
| DIVO11 (IDIV Brasil) | R$ 61.629,36 | +14,13% | 8,64% | R$ 60.484,96 | +12,01% | 7,40% |
| CDI (100% da taxa BCB) | R$ 66.450,27 | +23,06% | 13,74% | R$ 64.418,54 | +19,29% | 11,63% |
| ITUB4 (com reinvestimento) | R$ 65.923,43 | +22,08% | 13,20% | R$ 64.994,82 | +20,36% | 12,23% |
| IVVB11 (S&P 500 em R$) | R$ 67.062,67 | +24,19% | 14,37% | R$ 65.103,27 | +20,56% | 12,34% |

Olhando para os números acima, o CDI líquido bateu a carteira dos três BDRs em quase R$ 4.600 ao fim de três anos. Quem queria exposição aos Estados Unidos via bolsa brasileira conseguiu R$ 5.258 a mais no `IVVB11` líquido sem acompanhar calendário de proventos, e quem queria apenas ver dividendo pingando todo mês na B3 teria recebido muito mais com uma única ação líquida como o `ITUB4` (que entregou R$ 5.732,70 em proventos líquidos nos três anos, contra R$ 1.511,76 do trio de BDRs).

E se a pessoa tivesse feito apenas um aporte único em dezembro de 2023, sem colocar mais dinheiro depois? A tabela abaixo mostra o recorte para R$ 1.500 investidos de uma vez só (R$ 500 em cada semana inicial).

| Estratégia (aporte único de R$ 1.500 em dez/2023) | Patrimônio bruto | Retorno bruto | Patrimônio pós-IR | Retorno pós-IR | TIR a.a. (pós-IR) |
| :--- | ---: | ---: | ---: | ---: | ---: |
| 3 BDRs (com reinvestimento) | R$ 1.927,06 | +28,47% | R$ 1.876,59 | +25,11% | 7,69% |
| 3 BDRs (sem reinvestimento) | R$ 1.917,78 | +27,85% | R$ 1.868,39 | +24,56% | 7,53% |
| DIVO11 (IDIV Brasil) | R$ 2.029,11 | +35,27% | R$ 1.949,74 | +29,98% | 9,06% |
| CDI (IR de 15% após 720 dias) | R$ 2.170,75 | +44,72% | R$ 2.070,14 | +38,01% | 11,24% |
| ITUB4 (com reinvestimento) | R$ 2.429,98 | +62,00% | R$ 2.346,50 | +56,43% | 16,09% |
| IVVB11 (S&P 500 em R$) | R$ 2.689,62 | +79,31% | R$ 2.511,18 | +67,41% | 18,57% |

---

### Mas e o risco? Valoração por volatilidade, drawdown e Sharpe

Comparar apenas quanto terminou na conta esconde metade da história, principalmente quando colocamos na mesma mesa três multinacionais defensivas, um único banco brasileiro e um índice amplo de 500 empresas. Como aportes mensais constantes mascaram o sobe e desce real dos ativos se medidos direto sobre o saldo da conta, o padrão técnico é calcular todas as métricas de risco sobre a série diária *time-weighted* (isto é, o comportamento puro de R$ 1 investido no dia 1 de dezembro de 2023 até 16 de dezembro de 2026, ao longo de 759 pregões na B3, anualizado em 252 dias úteis).

{% include tufte_chart.liquid
   id="chart-risco-retorno"
   title="Risco versus retorno anualizado (dez/2023 – dez/2026, base 252 pregões)"
   subtitle="Volatilidade anualizada contra retorno composto time-weighted; linha tracejada indica o CDI bruto no período (13,07% a.a.)"
   src="/assets/data/posts/bdr-dividendos-mensais-tres-anos/risco-retorno.json"
   caption="Passe o cursor sobre cada ponto para ver Sharpe, Sortino e Máximo Drawdown."
   source="B3 / Yahoo Finance / Banco Central (SGS 12)"
%}

O gráfico de dispersão já entrega uma surpresa incômoda para a tese original. Na teoria intuitiva, comprar McDonald's, Colgate e Mondelez em dólar deveria gerar uma carteira mais calma do que comprar o S&P 500 inteiro ou um ETF brasileiro. Na prática, o trio de BDRs teve **20,60% ao ano de volatilidade** para um retorno anualizado de apenas **9,08% ao ano**, enquanto o `IVVB11` entregou **22,12% ao ano** com **16,07% de volatilidade**. Três ações isoladas carregam risco específico demais para competir em eficiência com um índice diversificado de quinhentas empresas, ainda mais quando você soma a oscilação do dólar em cima.

| Ativo / Carteira (base diária *time-weighted*) | Retorno a.a. (TWR) | Volatilidade a.a. | Máx. Drawdown | Vale do drawdown | Sharpe (vs. CDI) | Sortino (vs. CDI) | Calmar |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| CDI bruto (SGS 12) | 13,07% | 0,10% | 0,00% | — | — | — | — |
| CDI líquido (15% IR) | 11,00% | 0,08% | 0,00% | — | — | — | — |
| 3 BDRs (equipeso mensal) | 9,08% | 20,60% | -27,03% | 05/10/2026 | -0,07 | -0,10 | 0,34 |
| DIVO11 (IDIV Brasil) | 10,90% | 17,43% | -21,30% | 15/12/2026 | -0,02 | -0,03 | 0,51 |
| ITUB4 (proventos líq. 15%) | 18,32% | 24,14% | -25,42% | 15/12/2026 | +0,31 | +0,44 | 0,72 |
| IVVB11 (S&P 500 em R$) | 22,12% | 16,07% | -20,47% | 04/04/2025 | +0,56 | +0,84 | 1,08 |

O índice de Sharpe negativo dos 3 BDRs (-0,07, e Sortino de -0,10 olhando apenas para os dias ruins) resume o custo de oportunidade: o investidor aceitou mais de 20% de volatilidade anual e uma queda máxima de 27% para ganhar menos do que o CDI de 13,07% ao ano no período. No lado brasileiro, o `ITUB4` cumpriu o papel esperado de uma única ação bancária doméstica, exibindo a maior volatilidade da tabela (24,14% ao ano) e uma queda abrupta de mais de 25% no fim de 2026 depois de bater R$ 50,47. Ainda assim, remunerou bem melhor quem aguentou o tranco (Sharpe de +0,31 e Calmar de 0,72).

{% include tufte_chart.liquid
   id="chart-drawdown"
   title="Curva de drawdown histórico (dez/2023 – dez/2026)"
   subtitle="Queda percentual acumulada desde o último pico de patrimônio (0% equivale ao CDI, sem perda nominal)"
   src="/assets/data/posts/bdr-dividendos-mensais-tres-anos/drawdown-historico.json"
   caption="Os 3 BDRs amargaram o drawdown mais fundo da amostra (-27,03% em outubro de 2026), superando inclusive o pico de queda do ITUB4 (-25,42%)."
   source="B3 / Yahoo Finance"
%}

Há um único ponto positivo que os números de risco revelam a favor do trio de BDRs, e ele aparece nas correlações diárias. Frente ao `IVVB11`, a correlação da carteira foi moderada (+0,28, com beta de 0,36). Já frente aos ativos brasileiros, a correlação foi negativa: **-0,27 tanto contra o `DIVO11` quanto contra o `ITUB4`**. Ou seja, os três BDRs não funcionaram bem como motor principal de retorno nem como substituto da renda fixa, porém se comportam como peça defensiva de diversificação quando combinados a uma carteira muito carregada em bolsa brasileira.

---

### Pingou mesmo todo mês? E quanto caiu na conta?

Sim, pingou nos 36 meses seguidos, de janeiro de 2024 a dezembro de 2026, sem nenhuma falha de calendário. Esse é o apelo psicológico da estratégia: transformar pagamentos trimestrais espaçados em um gotejamento mensal constante cria disciplina para quem precisa ver o caixa mexendo para continuar aportando. Só que calendário de pagamento não multiplica retorno. É como pegar uma mesma barra de chocolate dividida em três pedaços e quebrar em doze filetes menores: você come um pedaço todo mês, mas a quantidade total de chocolate não mudou por causa da faca.

{% include tufte_chart.liquid
   id="chart-dividendos"
   title="Dividendos líquidos recebidos mês a mês com aportes de R$ 1.500/mês (2024 – 2026)"
   subtitle="Carteira com reinvestimento, já descontados 30% de IR nos EUA e taxa do banco depositário"
   src="/assets/data/posts/bdr-dividendos-mensais-tres-anos/dividendos-mensais.json"
   caption="Total acumulado nos 36 meses: R$ 1.511,76 (R$ 176,87 em 2024; R$ 501,30 em 2025; R$ 833,58 em 2026). Para comparação, o ITUB4 pagou R$ 5.732,70 líquidos no mesmo fluxo."
   source="B3 / Yahoo Finance (auditado contra dividendos EUA)"
%}

Nos três anos somados, a carteira de R$ 54.000 em BDRs gerou R$ 1.511,76 em dividendos líquidos (ou R$ 1.487,81 na simulação sem reinvestimento). Em 2024, com o patrimônio ainda pequeno no início da montagem, pingaram R$ 176,87 no ano inteiro (média de R$ 14,74 por mês). Em 2025, subiu para R$ 501,30 (média de R$ 41,78 por mês). Em 2026, já no terceiro ano de aportes pesados, o fluxo fechou em R$ 833,58, dando uma média de R$ 69,47 por mês. Enquanto isso, quem usou a desculpa de "querer pingar todo mês" comprando apenas `ITUB4` recebeu proventos em todos os 37 meses da janela (entre JCP mensal e dividendos complementares), somando R$ 5.732,70 líquidos mesmo aplicando um desconto conservador de 15% de IR sobre todo o histórico da empresa no Yahoo Finance.

| Mês de caixa (2026) | BDR pagador | Dividendo líquido (R$ 1.500/mês) | Aporte único literal (R$ 300 em dez/2023) |
| :--- | :--- | ---: | ---: |
| Janeiro/2026 | Mondelez (`MDLZ34`) | R$ 67,50 | R$ 0,54 |
| Fevereiro/2026 | Colgate (`COLG34`) | R$ 49,52 | R$ 0,47 |
| Março/2026 | McDonald's (`MCDC34`) | R$ 58,42 | R$ 0,49 |
| Abril/2026 | Mondelez (`MDLZ34`) | R$ 71,52 | R$ 0,50 |
| Maio/2026 | Colgate (`COLG34`) | R$ 54,80 | R$ 0,47 |
| Junho/2026 | McDonald's (`MCDC34`) | R$ 63,30 | R$ 0,47 |
| Julho/2026 | Mondelez (`MDLZ34`) | R$ 81,97 | R$ 0,51 |
| Agosto/2026 | Colgate (`COLG34`) | R$ 62,84 | R$ 0,48 |
| Setembro/2026 | McDonald's (`MCDC34`) | R$ 72,01 | R$ 0,48 |
| Outubro/2026 | Mondelez (`MDLZ34`) | R$ 94,18 | R$ 0,53 |
| Novembro/2026 | Colgate (`COLG34`) | R$ 74,54 | R$ 0,52 |
| Dezembro/2026 | McDonald's (`MCDC34`) | R$ 82,99 | R$ 0,50 |

A última coluna da tabela mostra o choque de escala para quem vê o vídeo pela primeira vez e acha que R$ 300 colocados uma vez geram alguma renda visível. Na versão fracionada teórica de R$ 300 investidos em dezembro de 2023, o total de dividendos líquidos ao longo de três anos inteiros foi de R$ 18,12, cerca de R$ 0,50 por mês.

Vale duas notas metodológicas rápidas sobre a coleta desses dividendos para quem quiser auditar o backtest. Primeiro, ao cruzar os 36 eventos dos BDRs no Yahoo Finance contra o dividendo oficial pago pelas ações nos EUA (convertido pelo câmbio do dia e pelas paridades 20:1 de `MCDC34`, 7:1 de `COLG34` e 6:1 pós-split de `MDLZ34`), `MCDC34` e `MDLZ34` aparecem já líquidos (fator médio observado de 0,6976 do bruto), enquanto todos os 12 proventos da `COLG34` vêm reportados brutos (~100% do equivalente em dólar). Para não inflar artificialmente a Colgate em quase 50%, o script aplica sobre ela o desconto real padrão de BDRs americanos: 30% de IR retido nos EUA mais 5% de taxa do banco depositário (fator líquido de 0,665). Segundo, no `ITUB4`, como o Yahoo Finance mistura JCP e dividendos extraordinários isentos sem etiqueta fiscal, apliquei um corte conservador de 15% de IR sobre todos os 49 eventos para não favorecer o banco artificialmente frente aos BDRs.

---

### Quem puxou o resultado: as empresas, o dólar ou o imposto?

Quando analisamos BDRs, o retorno em reais soma duas engrenagens separadas: o desempenho da empresa lá fora e a variação do dólar frente ao real. Entre dezembro de 2023 e dezembro de 2026, o dólar subiu de R$ 4,9231 para R$ 5,7594 (+16,99%). Essa alta cambial foi o que segurou a rentabilidade positiva da carteira em reais.

{% include tufte_chart.liquid
   id="chart-decomposicao"
   title="Decomposição do retorno individual: ação nos EUA vs. BDR na B3 (dez/2023 – dez/2026)"
   subtitle="Retorno total em dólar (bruto) comparado ao retorno total do BDR em reais (com dividendos líquidos) e à alta do dólar"
   src="/assets/data/posts/bdr-dividendos-mensais-tres-anos/decomposicao-cambio.json"
   caption="Mondelez caiu 3,44% em dólar no período, mas fechou com +11,09% em reais exclusivamente por conta da valorização cambial."
   source="NYSE / Nasdaq / B3 / Yahoo Finance"
%}

Na tabela individual, vê-se que o grupo não andou junto. A Colgate carregou o trio com folga, enquanto o McDonald's patinou em dólar e a Mondelez fechou no vermelho na bolsa americana.

| Empresa / Ativo | Preço EUA (dez/23 → dez/26) | Retorno preço (USD) | Retorno total c/ div. (USD) | Preço BDR ajust. (BRL) | Retorno preço (BRL) | Retorno total c/ div. líq. (BRL) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| McDonald's (`MCD` / `MCDC34`) | US$ 285,96 → US$ 279,00 | -2,43% | +5,07% | R$ 69,77 → R$ 81,23 | +16,43% | +22,21% |
| Colgate (`CL` / `COLG34`) | US$ 77,17 → US$ 94,25 | +22,13% | +30,10% | R$ 54,30 → R$ 78,45 | +44,48% | +50,26% |
| Mondelez (`MDLZ` / `MDLZ34`) | US$ 70,70 → US$ 62,59 | -11,47% | -3,44% | R$ 58,20 → R$ 61,09 | +4,97% | +11,09% |

Além do desempenho morno de consumo básico frente ao S&P 500 nesse recorte, o veículo BDR cobra um pedágio silencioso sobre quem busca renda. Os dividendos já saem dos Estados Unidos com 30% retidos na fonte (que não voltam nem compensam no IR brasileiro como ocorreria em ações locais isentas) e ainda deixam mais uma fatia na conversão cambial do banco depositário. Em empresas cujo retorno vem mais de distribuição de caixa do que de crescimento acelerado, perder perto de um terço do dividendo todo mês pesa na conta composta de longo prazo.

---

### A trava prática da B3: lotes inteiros e o troco

Na simulação principal, usar frações teóricas serviu para medir a carteira sem viés de arredondamento. Mas como funciona na tela real do home broker, onde só se compra número inteiro de BDRs e o troco não investido vai sendo carregado para o mês seguinte?

Com R$ 500 por semana, a trava de lote inteiro praticamente desaparece. Em todos os 36 meses, o aporte comprou múltiplos inteiros de `MCDC34`, `COLG34` e `MDLZ34` sem falhar um único mês. Ao final de dezembro de 2026, a carteira real em lotes inteiros acumulou 239 cotas de `MCDC34`, 270 de `COLG34` e 326 de `MDLZ34` (já multiplicadas pelo split 3:1), somando R$ 60.510,81 em ativos mais R$ 82,87 de troco residual — total de R$ 60.593,68 (+12,21%, ou TIR de 7,51% ao ano), virtualmente idêntico aos R$ 60.609,75 do cálculo fracionado.

Já com os R$ 100 por semana sugeridos no vídeo, o atrito é real. Como o BDR da Mondelez custava R$ 174,60 na data inicial de 15 de dezembro de 2023 e chegou a R$ 211,88 antes do desdobramento de julho de 2026, quem colocava R$ 100 na terceira semana ficava sem conseguir comprar nada naquele mês, acumulando dinheiro parado até o mês seguinte juntar R$ 200. Nos 36 meses simulados com R$ 100/semana, a `MDLZ34` falhou a compra mensal em 13 de 36 meses. E se o sujeito seguiu o vídeo literalmente uma única vez (R$ 100 em cada empresa em dezembro de 2023), comprou 1 `MCDC34` (R$ 69,77), 1 `COLG34` (R$ 54,30) e zero `MDLZ34`, deixando R$ 175,93 parados de troco imediato na corretora (valor que terminou os três anos em R$ 183,11 somando os R$ 7,18 de dividendos acumulados).

---

### Vale a pena usar a estratégia?

Depende do que você espera dela. Se a ideia for usar um mecanismo simples para criar o hábito de investir toda semana em três marcas conhecidas e ver uma notificação de dividendo caindo todo mês, o desenho funciona no calendário e cumpre o papel comportamental. O problema aparece quando olhamos para retorno ajustado ao risco: concentrar a carteira em três BDRs americanos de consumo defensivo não protegeu o investidor da volatilidade (20,60% ao ano, acima dos 16,07% do `IVVB11`), produziu o maior drawdown da amostra (-27,03%) e fechou com Sharpe negativo (-0,07) frente ao CDI. Mesmo para quem faz questão de renda mensal em conta, uma única ação local como `ITUB4` cobriu os 37 meses pagando quase quatro vezes mais proventos e com eficiência risco-retorno superior (Sharpe de +0,31), enquanto o `IVVB11` entregou mais que o dobro do retorno anualizado com risco menor. Como peça isolada para proteger uma carteira brasileira via dólar (correlação negativa de -0,27 com `DIVO11` e `ITUB4`), o trio até faz sentido; como estratégia principal de renda passiva ou acúmulo de patrimônio, os dados dos últimos três anos não sustentam a promessa.

Os dados de mercado, a auditoria dos eventos de proventos e o código completo em Python para reproduzir este estudo estão versionados em `scripts/studies/bdr_dividendos_mensais_backtest.py` no repositório do projeto.
