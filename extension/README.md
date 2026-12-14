# LUX Connector — extensão do Chrome (LinkedIn → LUX)

Extensão Manifest V3 que envia o perfil (`/in/`) ou a empresa (`/company/`) aberto no LinkedIn
para a base do Promo LUX: a empresa é criada ou reaproveitada e a pessoa entra como decisor
vinculado a ela.

## Instalação (5 passos)

1. Baixe o repositório (`Code > Download ZIP`) e extraia — a pasta usada é esta, `extension/`.
2. Abra `chrome://extensions` e ligue o **Modo desenvolvedor**.
3. Clique em **Carregar sem compactação** e selecione a pasta `extension`.
4. No app, vá em **API & Webhooks › Extensão Chrome**, copie a URL do projeto e gere uma
   **API key com scope `extension`**.
5. Abra o popup da extensão, cole os dois valores, clique em **Salvar**.

Depois disso: entre em qualquer perfil do LinkedIn e clique em **Enviar página atual para o LUX**.

## O que é enviado

| Campo                  | Origem no LinkedIn                                           |
| ---------------------- | ------------------------------------------------------------ |
| `linkedin_url`         | URL canônica do perfil/empresa (sem query string)            |
| `full_name`            | `h1` do card principal                                       |
| `headline`             | cargo + empresa do card (`Head of Sales na Acme`)            |
| `location`             | linha de localização do card                                 |
| `about`                | seção "Sobre"                                                |
| `avatar_url`           | foto do card                                                 |
| `company_name`         | experiência atual (perfil) ou título (empresa)               |
| `company_linkedin_url` | link `/company/` da experiência atual                        |
| `company_website`      | não vem da página — preenchido manualmente depois, se quiser |

A deduplicação é feita no servidor: empresa por `linkedin_url` (ou site) e pessoa por
`linkedin_url` dentro da organização. Reenviar o mesmo perfil só atualiza os campos.

## Segurança

- A API key fica em `chrome.storage.local` (nunca em `sync`, que replicaria para outros
  dispositivos do operador).
- A chave só precisa do scope `extension`; pode ser revogada em **API Keys** a qualquer momento.
- A extensão não lê cookies, não faz login e não envia nada além dos campos acima.
- A edge `extension-ingest` aplica a quota de 300 requisições/hora da própria chave.

## Limitações conhecidas

- Os seletores do LinkedIn mudam sem aviso; se um campo vier vazio, o envio continua com o resto.
- Perfis que exigem login (fora da sua rede) não são lidos pelo LinkedIn — a extensão envia o
  que a página mostra.
