# Fluxo de Autenticação OAuth2 — Integração iPort Solutions (COPI)

Especificação técnica do fluxo de autenticação OAuth2 implementado em [`backend/src/services/iportAuthService.js`](../backend/src/services/iportAuthService.js), conforme o **Manual de Solicitação de Token oficial da iPort Solutions**.

---

## 1. Visão Geral do Protocolo

A API de Integração da COPI/iPort utiliza autenticação baseada em **Bearer Token (OAuth2 / IdentityServer)** com credenciais independentes por unidade operacional (`VM`, `COPISI` e `TIPA`).

- **URL de Autenticação (Homologação):** `https://hml-autenticacao.copiporto.com.br/identity/connect/token`
- **Método HTTP:** `POST`
- **Headers Obrigatórios:**
  - `Authorization`: `Basic aVBvcnRTb2x1dGlvbnNfQXBpX1BhZHJhbzpzZWNyZXQ=`
  - `Content-Type`: `application/x-www-form-urlencoded`
- **Request Body (`x-www-form-urlencoded`):**
  - `grant_type`: `password`
  - `username`: `<Identificador do usuário da unidade>`
  - `password`: `<Senha do usuário da unidade>`
  - `scope`: `offline_access`

### Escopo de Acesso por Unidade (Regra da Documentação da API)

Conforme a especificação oficial (*COPI - API Integração de Movimentação Rodoviária - v1.0*, pág. 3 e 4):

- Cada token gerado é vinculado **exclusivamente a uma única unidade** (`VM`, `COPISI` ou `TIPA`).
- **Entrada Rodoviária (`TipoMovimentacao = 1`):** Disponível para consulta na unidade **`VM`**.
- **Saída / Expedição Rodoviária (`TipoMovimentacao = 2`):** Disponível para consulta nas unidades **`VM`**, **`COPISI`** e **`TIPA`**.

---

## 2. Configuração de Credenciais (`.env`)

Nenhuma credencial real ou token é versionado no repositório. As variáveis são carregadas a partir de `backend/.env` (ignorado pelo `.gitignore`), seguindo o modelo de [`backend/.env.example`](../backend/.env.example).

> [!IMPORTANT]
> **Senhas com caractere `#`:** Sempre envolva as senhas entre **aspas duplas (`"..."`)** no arquivo `backend/.env`. Senhas que contêm `#` (como a credencial de homologação da unidade `VM`) são interpretadas como início de comentário pelo `dotenv` caso não estejam entre aspas.

```env
IPORT_AUTH_URL=https://hml-autenticacao.copiporto.com.br/identity/connect/token
IPORT_GRANT_TYPE=password
IPORT_BASIC_AUTH=aVBvcnRTb2x1dGlvbnNfQXBpX1BhZHJhbzpzZWNyZXQ=
IPORT_SCOPE=offline_access

# Credenciais por Unidade (sempre usar aspas duplas nas senhas)
IPORT_VM_USERNAME="seu_usuario_vm"
IPORT_VM_PASSWORD="sua_senha_vm"

IPORT_COPISI_USERNAME="seu_usuario_copisi"
IPORT_COPISI_PASSWORD="sua_senha_copisi"

IPORT_TIPA_USERNAME="seu_usuario_tipa"
IPORT_TIPA_PASSWORD="sua_senha_tipa"
```

---

## 3. Arquitetura de Cache e Renovação (`iportAuthService.js`)

```mermaid
sequenceDiagram
    participant C as Cliente / Rota Back-end
    participant A as iportAuthService.js
    participant I as IdentityServer COPI (HML)

    C->>A: obterToken(unidade = "VM")
    alt Token válido em cache (faltando > 30s para expirar)
        A-->>C: Retorna accessToken do cache em memória
    else Sem token ou expirado
        A->>A: Lê IPORT_<UNIDADE>_USERNAME e PASSWORD do .env
        A->>I: POST /identity/connect/token (Header Basic + grant_type=password + scope=offline_access)
        alt Credenciais válidas (HTTP 200)
            I-->>A: { access_token, expires_in: 3600, token_type: "Bearer", refresh_token }
            A->>A: Armazena token em cache isolado por unidade
            A-->>C: Retorna accessToken
        else Erro de autenticação (HTTP 400 / 401)
            I-->>A: { error, error_description }
            A-->>C: Lança erro detalhando unidade e status HTTP
        end
    end
```

---

## 4. Como Testar a Autenticação e a Integração

### 4.1. Testar a geração de Token OAuth2 nas 3 unidades (`VM`, `COPISI`, `TIPA`)

```bash
npm run test:auth --prefix backend
```

Valida o login das três unidades no servidor `hml-autenticacao.copiporto.com.br` e exibe o status HTTP, tempo de expiração (`3600s`) e prévia mascarada do token gerado.

### 4.2. Testar Token + Chamada ao Endpoint de Movimentação Rodoviária

```bash
npm run test:api --prefix backend
```

Executa o diagnóstico completo em duas etapas:

1. Obtém o `Bearer Token` real de cada unidade (`VM`, `COPISI` e `TIPA`).
2. Realiza a chamada `POST` autenticada para `https://hml-api.copiporto.com.br/IntegracaoMovimentacaoRodoviaria`.

### 4.3. Via Endpoint REST Local

Com o servidor iniciado (`npm run dev --prefix backend`), envie um `POST` para `http://localhost:3000/api/auth/token`:

```json
{
  "unidade": "VM",
  "forceRefresh": true
}
```
