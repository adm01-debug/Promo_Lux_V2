#!/usr/bin/env bash
# Etapa 253 do docs/qa/04-PLANO.md (achado G3-1).
#
# Os comentarios do contexto de autenticacao tinham vindo de uma gravacao em
# Windows-1252 lida como UTF-8: "conexao" virava "conexÃ£o", o travessao virava (linha com o padrao proibido -- encoding-allow-mojibake)
# "â€”". O texto corrompido nao quebra o build, so envelhece errado na cara de
# quem le -- por isso o guard. Ele tambem pega o caso oposto: arquivo gravado em
# outro charset, que nem decodifica como UTF-8.
#
# O padrao so casa sequencia INEQUIVOCA de mojibake. Letra acentuada solta nao
# serve: "NÃO" e "ÚNICOS" sao UTF-8 correto e passariam como falso positivo se
# o guard olhasse so "Ã" ou "Â". O que denuncia a corrupcao e o par:
#   UTF-8 C3 83 ("Ã") seguido de C2 80..C2 BF  -> latin-1 leu os dois bytes
#   UTF-8 C3 82 ("Â") seguido de C2 80..C2 BF  -> idem, tipico de "Â "
#   UTF-8 E2 80 9x gravado em duplicidade         -> travessao/aspas "â€""
#
# E148 (achado A-179): em .md tambem reprova caractere de controle fora de tab e
# quebra de linha. Nasce de escape interpretado na gravacao (`r, `b, `v do
# PowerShell) ou de byte trocado, e o padrao de mojibake acima nao o enxerga.
#
# Uso: bash scripts/check-encoding.sh
# Saida: 0 sem achado; 1 com ::error:: listando arquivo:linha.
set -u

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$RAIZ" || exit 1

MOJIBAKE='Ã[\x{0080}-\x{00bf}]|Â[\x{0080}-\x{00bf}]|â€[\x{0093}\x{0094}\x{0099}\x{009c}\x{009d}]'

# CR so vale antes da quebra de linha (arquivo CRLF).
CONTROLE='[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]|\r(?!$)'

FALHOU=0
ARQUIVOS_COM_FALHA=0

# Escopo: o que e versionado e escrito por humano. Artefatos de build e
# lockfiles ficam fora.
while IFS= read -r arquivo; do
  [ -f "$arquivo" ] || continue

  # 1) Nao decodifica como UTF-8 -> arquivo gravado em outro charset.
  if ! iconv -f UTF-8 -t UTF-8 "$arquivo" >/dev/null 2>&1; then
    echo "::error file=$arquivo::arquivo nao e UTF-8 valido (gravado em outro charset)"
    ARQUIVOS_COM_FALHA=$((ARQUIVOS_COM_FALHA + 1))
    FALHOU=1
    continue
  fi

  # 2) Decodifica, mas o texto tem sequencia inequivoca de mojibake.
  # A isencao e por linha, com o marcador abaixo no proprio texto: a
  # documentacao da auditoria precisa CITAR o texto quebrado para explicar o
  # achado, e uma linha que cita nao e a corrupcao.
  ACHADO=$(grep -naP "$MOJIBAKE" "$arquivo" | grep -v "encoding-allow-mojibake" | head -5)
  if [ -n "$ACHADO" ]; then
    while IFS= read -r linha; do
      NUM="${linha%%:*}"
      echo "::error file=$arquivo,line=$NUM::texto corrompido (UTF-8 lido como Latin-1)"
    done <<< "$ACHADO"
    ARQUIVOS_COM_FALHA=$((ARQUIVOS_COM_FALHA + 1))
    FALHOU=1
  fi

  # 3) Caractere de controle em .md.
  case "$arquivo" in
    *.md) ;;
    *) continue ;;
  esac
  LINHAS=$(LC_ALL=C grep -naP "$CONTROLE" "$arquivo" | cut -d: -f1)
  [ -n "$LINHAS" ] || continue
  # CONTRIBUTING.md esta na PR aberta #834: as 4 linhas quebradas que ele ja tem
  # ficam toleradas. Uma quinta reprova. Corrigidas as 4, apague a excecao.
  TOLERADO=0
  [ "$arquivo" = "CONTRIBUTING.md" ] && TOLERADO=4
  if [ "$(wc -l <<< "$LINHAS")" -gt "$TOLERADO" ]; then
    for NUM in $LINHAS; do
      echo "::error file=$arquivo,line=$NUM::caractere de controle no texto (so tab e quebra de linha)"
    done
    ARQUIVOS_COM_FALHA=$((ARQUIVOS_COM_FALHA + 1))
    FALHOU=1
  else
    echo "::warning file=$arquivo::caractere de controle ainda pendente (PR #834) nas linhas: $(echo $LINHAS)"
  fi
done <<< "$(git ls-files \
  'src/*.ts' 'src/*.tsx' 'src/*.css' \
  'supabase/*.ts' 'supabase/*.sql' \
  'docs/*.md' 'scripts/*.sh' \
  '*.md' '*.json' '*.yml' '*.yaml' \
  | grep -v -e 'package-lock.json' -e 'tsconfig.tsbuildinfo' 2>/dev/null)"

if [ "$FALHOU" -ne 0 ]; then
  echo "::error::$ARQUIVOS_COM_FALHA arquivo(s) com encoding corrompido -- converta para UTF-8 sem BOM"
  exit 1
fi

echo "OK: nenhum texto corrompido nos arquivos versionados."
