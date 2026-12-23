# PADRÃO-ALVO — Promo Lux V2 (LUX IA)

Base: commit `57dc64e9`, o mesmo que está em produção na Vercel. Cada valor sai do que já predomina no código: a menor mudança que leva à consistência. As contagens são de `src/`, sem testes.

**Como ler.** A parte A é regra comum e pode ir para os outros sistemas. A parte B é própria deste sistema: cores e identidade. Matiz, peles e marca não mudam; só entram variações de luminosidade para o texto ficar legível.

---

## Parte A — Regras comuns

### A1. Texto: 8 papéis

Nenhum texto abaixo de 12 px. Em tela de trabalho, nada acima de 28 px. O tamanho não cresce com a largura da tela.

| Papel (utilitário) | Tamanho / linha | Peso | Espaçamento | Onde usar |
|---|---|---|---|---|
| `texto-apoio` | 12 / 16 px | 400 | 0 | data, legenda, dica, texto de selo |
| `texto-rotulo` | 12 / 16 px | 500 | 0 | rótulo de campo, cabeçalho de tabela, título de grupo do menu |
| `texto-corpo` | 14 / 20 px | 400 | 0 | padrão de toda tela de trabalho |
| `texto-enfase` | 14 / 20 px | 500 | 0 | nome do registro, botão, item de menu |
| `titulo-card` | 16 / 24 px | 600 | 0 | título de card e de painel |
| `titulo-secao` | 18 / 24 px | 600 | 0 | título de seção, modal e gaveta |
| `titulo-pagina` | 24 / 32 px | 600 | −0,01em | um por tela |
| `numero-destaque` | 28 / 32 px | 600 | −0,01em | indicador; sempre com `tabular-nums` |

- **Vitrine** (login, convite, redefinir senha, pesquisa pública): corpo de 16 px e título de até 30 px.
- **Celular:** campo de digitação com 16 px (`text-base md:text-sm`), para o iPhone não dar zoom ao tocar.
- **Caixa alta:** só no título de grupo do menu lateral. Cabeçalho de tabela e rótulo usam caixa normal.
- **Texto corrido:** largura máxima de 65 caracteres (`max-w-prose`).

### A2. Fonte

- Interface: Space Grotesk. Código, chave de API, identificador e log: JetBrains Mono.
- Número usa Space Grotesk com `tabular-nums`. Medido no navegador: "1111" e "8888" ocupam 66,9 e 99,7 px sem o recurso, e 99,2 px os dois com ele. A coluna alinha sem trocar de fonte.
- Pesos carregados: Space Grotesk 400, 500 e 600; JetBrains Mono 400. São 4 no total (hoje são 8). `font-bold` e `font-black` viram `font-semibold`.
- Reserva: `ui-sans-serif, system-ui, sans-serif` e `ui-monospace, monospace`. `font-display: swap` continua.

### A3. Espaço

Escala: 4, 8, 12, 16, 24, 32, 48 e 64 px (`1 2 3 4 6 8 12 16`). `0.5` (2 px) só na altura interna de selo.

| Papel | Valor |
|---|---|
| Margem da página | 16 px até 1023 px; 24 px a partir de 1024 px |
| Entre seções da página | 24 px |
| Entre cards da mesma grade | 16 px |
| Dentro do card | 16 px; 24 px em formulário |
| Entre campos | 16 px |
| Entre rótulo e campo | 8 px |
| Entre botões vizinhos | 8 px |
| Entre ícone e texto | 8 px; 4 px dentro de selo |

### A4. Largura e densidade

- O conteúdo ocupa a largura útil até 1600 px (`max-w-conteudo`), centralizado, igual em toda tela de trabalho.
- Formulário puro: até 768 px (`max-w-3xl`). Se sobrar tela, os grupos vão para duas colunas; não se estica o campo.
- Modal: 448 px (confirmação), 640 px (formulário) ou 896 px (detalhe). Altura máxima de `85dvh`, com o miolo rolando e o rodapé fixo.
- Gaveta: 480 px ou 640 px; 100% no celular.
- Tabela: linha de 40 px com uma linha de texto e 48 px com duas. Em 1366×768, o primeiro dado aparece até 300 px do topo e ao menos 8 linhas ficam visíveis.
- Estado vazio: até 240 px de altura, com ícone de 24 px, uma frase e uma ação.

### A5. Controles

| Tamanho | Altura | Uso |
|---|---|---|
| `xs` | 32 px | dentro de linha de tabela, barra densa, filtro |
| `sm` | 36 px | barra de ferramentas e cabeçalho de página |
| `default` | 40 px | formulário e modal |

- Botão de ícone: 32, 36 ou 40 px, sempre com `aria-label`. No toque, área de 44 px, estendida por `::after` quando o desenho é menor.
- Campo e botão na mesma linha têm a mesma altura.
- Um botão primário por tela. O secundário é `outline`, o terciário é `ghost` e apagar é `destructive`, sempre com confirmação que cita o nome do item.
- Rótulo de botão e selo não quebra linha (`whitespace-nowrap shrink-0`).

### A6. Ícone

Só `lucide-react` (já é assim). 16 px ao lado de texto de 14 px, 20 px ao lado de título, 24 px em estado vazio. Exceção justificada: 14 px ao lado de texto de 12 px em selo, onde 16 px ficaria maior que a letra. Traço padrão de 2.

### A7. Forma

| Token | Valor | Uso |
|---|---|---|
| `rounded` | 4 px | caixa de seleção, marcação pequena |
| `rounded-md` | 10 px | botão, campo, item de menu |
| `rounded-lg` | 12 px | card, modal, painel |
| `rounded-full` | — | selo, avatar, interruptor |

- **Sombra:** `shadow-sm` no card, `shadow-md` em menu e dica, `shadow-lg` em modal e gaveta. O brilho dourado (`glow-primary`) fica restrito ao item ativo do menu e ao botão primário.
- **Borda:** 1 px, `border-border`.
- **Camadas:** `z-fixo` 10 (cabeçalho de tabela), `z-barra` 30 (topo e barra inferior), `z-menu` 40 (menu lateral), `z-modal` 50, `z-aviso` 60 (toast), `z-acesso` 70 (pular para o conteúdo).

### A8. Movimento

`duracao-rapida` 150 ms (hover, foco), `duracao-padrao` 200 ms (abrir, fechar), `duracao-ampla` 250 ms (gaveta, troca de tela). Curva única `cubic-bezier(0.16, 1, 0.3, 1)`. Nada gira nem pulsa para sempre, exceto indicador de carregamento. `prefers-reduced-motion` vale também para o framer-motion, com `<MotionConfig reducedMotion="user">`.

### A9. Estados e retorno

- Busca de dados: esqueleto com a forma da tela, vazio com próxima ação e erro com "Tentar de novo".
- Ação: um aviso de sucesso ou falha, por um sistema de avisos só. O botão fica desabilitado, com indicador, enquanto processa.
- Estado nunca só por cor: cor com texto ou ícone.
- Foco: anel de 2 px `ring-ring` com afastamento de 2 px, sem mudar a forma do elemento.

### A10. Texto e formato

- Português do Brasil, só a primeira letra maiúscula em títulos e botões, e verbo no botão.
- Data `dd/mm/aaaa`; data e hora `dd/mm/aaaa HH:mm`; moeda `R$ 1.234,56`; porcentagem `12,5%`; número `1.284`.
- Um termo por conceito (tabela em B4).
- Número à direita na coluna. Texto longo trunca e mostra o completo na dica.

---

## Parte B — Próprio deste sistema

### B1. O que não muda

As 6 peles (dourada, azul, verde, vermelha, roxa e laranja), claro e escuro, o logo, Space Grotesk e o dourado como cor de ação. Todos os tokens de `src/index.css` continuam com o matiz atual.

### B2. Contraste: valores calculados

Cálculo por WCAG 2.x sobre `src/index.css`, com texto a 4,5:1 e borda de controle a 3:1. Cada valor muda só a luminosidade (L); matiz e saturação ficam.

**Tokens novos `--primary-text`, `--destructive-text`, `--success-text` e `--warning-text`**, para texto e ícone sobre card, fundo e o fundo tingido a 15%. Os tokens originais seguem valendo para preenchimento.

| Tema / pele | primary-text | destructive-text | success-text | warning-text | input (borda de campo) |
|---|---|---|---|---|---|
| escuro / dourada | igual | L 58 → 61 | igual | igual | L 20 → 42 |
| claro / dourada | L 38 → 29,5 | L 48 → 45 | L 32 → 28 | L 42 → 30,5 | L 82 → 51,5 |
| escuro / azul | igual | L 58 → 61,5 | igual | igual | L 20 → 41,5 |
| claro / azul | igual | L 45 → 44 | L 28 → 27 | L 38 → 30 | L 78 → 56,5 |
| escuro / verde | igual | L 58 → 62,5 | igual | igual | L 20 → 35 |
| claro / verde | L 30 → 26 | L 45 → 44 | L 28 → 27 | L 38 → 30 | L 78 → 51,5 |
| escuro / vermelha | L 58 → 62 | igual | igual | igual | L 20 → 41,5 |
| claro / vermelha | igual | L 45 → 35 | L 28 → 27 | L 38 → 30 | L 78 → 58,5 |
| escuro / roxa | L 60 → 66,5 | L 58 → 61,5 | igual | igual | L 20 → 43 |
| claro / roxa | igual | L 45 → 44 | L 28 → 27 | L 38 → 30 | L 78 → 59 |
| escuro / laranja | igual | L 58 → 62,5 | igual | igual | L 20 → 39 |
| claro / laranja | L 40 → 35 | L 45 → 44 | L 28 → 27 | L 38 → 27,5 | L 78 → 55,5 |

**Texto dentro do botão cheio** (`*-foreground`), trocar branco por tinta escura `222 30% 3%`:

| Token | Tema / pele | Hoje | Depois |
|---|---|---|---|
| `--destructive-foreground` | escuro: dourada, azul, verde, roxa, laranja | 3,96 | 5,10 |
| `--destructive-foreground` | escuro / vermelha | 2,49 | 8,10 |
| `--destructive-foreground` | claro / vermelha | 3,54 | 5,71 |
| `--primary-foreground` | claro / dourada | 3,48 | 5,79 |
| `--primary-foreground` | claro / verde | 4,40 | 4,59 |
| `--primary-foreground` | escuro / vermelha | 3,96 | 5,10 |
| `--success-foreground` | claro / dourada | 4,46 | 4,52 |

**Texto suave:** `text-muted-foreground` passa em 11 das 12 combinações. Na clara / verde, L 38 → 37,5. `text-muted-foreground/NN` reprova: a 60% o contraste cai para 2,48 a 3,41. Usar sempre sem opacidade.

### B3. Paleta crua → token

| Hoje | Token |
|---|---|
| `emerald-*`, `green-*`, `lime-*`, `teal-*` | `success` |
| `amber-*`, `yellow-*`, `orange-*` | `warning` |
| `red-*`, `rose-*` | `destructive` |
| `blue-*`, `sky-*`, `cyan-*`, `indigo-*` | `info` |
| `slate-*`, `gray-*`, `zinc-*` | `muted` / `muted-foreground` |
| `purple-*`, `violet-*`, `pink-*`, `fuchsia-*` | `accent`; em gráfico ou categoria, `categoria-1` a `categoria-6` |
| hex e `hsl()` soltos em gráfico | `categoria-1` a `categoria-6`, lidos do tema |

### B4. Um nome por conceito

| Conceito | Nome único | Deixa de aparecer |
|---|---|---|
| Tela inicial | Dashboard | Home |
| Captura no Google Maps | Raspagem | Scrape, Scraping |
| Lista de resultados | Resultados de raspagem | Resultados Raspagem |
| Funil comercial | Pipeline | Pipeline (Deals), Pipeline de Vendas |
| Oportunidade no funil | Negócio | Deal, deals |
| Lista de empresas | Empresas | Empresas Identificadas |
| Empresa cliente do sistema | Workspace | Organização, Org, Empresa (nesse sentido) |
| Chaves e webhooks | API & Webhooks | Integrações (no menu) |
| Assistente | Agente IA | IA, Abrir IA |
| Origem do dado | Google Maps, Lusha, Manual, LinkedIn | `google_maps`, `lusha` |

---

## Tabela de migração: valor atual → token

| Valor atual | Usos | Vira |
|---|---|---|
| `text-[8px]`, `text-[9px]`, `text-[10px]`, `text-[11px]` | 906 | `texto-apoio` (12 px) |
| `text-xs` | 1192 | `texto-apoio` ou `texto-rotulo` |
| `text-sm` | 626 | `texto-corpo` ou `texto-enfase` |
| `text-base` | 76 | `titulo-card`; em campo, `text-base md:text-sm` |
| `text-lg` | 56 | `titulo-secao` |
| `text-xl` | 27 | `titulo-secao` |
| `text-2xl` em título | 54 | `titulo-pagina` |
| `text-2xl`, `text-3xl`, `text-4xl` em número | 8 maiores que 24 px | `numero-destaque` |
| `text-6xl` | 1 (tela 404) | `titulo-pagina` |
| `font-bold`, `font-black` | 139 | `font-semibold` |
| `font-mono` em número | parte de 394 | `tabular-nums` |
| espaço `0.5` fora de selo | parte de 247 | `1` |
| espaço `1.5` | 529 | `1` ou `2` |
| espaço `2.5` | 82 | `2` ou `3` |
| espaço `5`, `7`, `9`, `10` | 130 | `4`/`6`, `6`, `8`, `12` |
| `rounded-xl` | 53 | `rounded-lg` (os dois já medem 12 px) |
| `rounded-2xl`, `rounded-3xl` | 43 | `rounded-lg` |
| `rounded-sm` | 13 | `rounded` |
| `shadow-xl`, `shadow-2xl`, `shadow-[…]` | 39 | `shadow-lg` ou `glow-primary` |
| `z-[60]` a `z-[300]` | 10 | escala nomeada de A7 |
| altura `h-7` em botão | parte de 136 | `size="xs"` (32 px) |
| ícone `h-2`, `h-2.5`, `h-3` | 509 | 14 px em selo, 16 px no resto |
| ícone `h-3.5` | 383 | 14 px em selo, 16 px no resto |
| `text-muted-foreground/NN` | 60 | `text-muted-foreground` |
| paleta crua | 492 | B3 |
| `transition-all` | 59 | `transition-colors` ou `transition-transform` |
| duração solta do framer-motion | 28 valores | `duracao-rapida`, `duracao-padrao` ou `duracao-ampla` |

## Tela aprovada

Nenhum espaço vazio, nenhuma quebra e nenhum elemento fora de proporção em 375, 1366 e 1920 px, com lista cheia, lista vazia, 1 item e conteúdo extremo (nome de 80 caracteres, valor de 9 dígitos).
