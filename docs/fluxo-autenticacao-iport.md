# Fluxo de Autenticação — Ambiente de Homologação iPort (COPI)

Documento referente ao card **`[Back-end] Validar autenticação no ambiente de homologação iPort`**, atualizado conforme o **Manual de Solicitação de Token oficial da iPort Solutions**.

---

## 1. Visão Geral do Protocolo (Conforme Manual Oficial iPort)
A API de Integração da COPI/iPort utiliza autenticação baseada em **Bearer Token (OAuth2 / IdentityServer)**.
- **URL de Homologação (Token):** `https://hml-autenticacao.copiporto.com.br/identity/connect/token`
- **Método HTTP:** `POST`
- **Headers Obrigatórios:**
  - `Authorization`: `Basic aVBvcnRTb2x1dGlvbnNfQXBpX1BhZHJhbzpzZWNyZXQ=`
  - `Content-Type`: `application/x-www-form-urlencoded`
- **Request Body (`x-www-form-urlencoded`):**
  - `grant_type`: `password`
  - `username`: `<Identificador do usuário da empresa>`
  - `password`: `<Senha do usuário da empresa>`
  - `scope`: `offline_access`

### Escopo de Acesso por Empresa (Regra Crítica)
Conforme a página 4 da documentação oficial (*COPI - API Integração de Movimentação Rodoviária - v1.0*):
- Cada token gerado é vinculado **exclusivamente a uma única empresa/unidade** (`COPISI`, `VM` ou `TIPA`).
- Um token gerado para a `COPISI` **não tem permissão** para consultar dados da `VM`.
- **Entrada Rodoviária (`TipoMovimentacao = 1`):** Disponível **somente** para a unidade **VM**.
- **Saída/Expedição Rodoviária (`TipoMovimentacao = 2`):** Disponível para as unidades **COPISI, VM e TIPA**.

---

## 2. Armazenamento Seguro de Credenciais (`.env`)
Nenhuma credencial ou token é salvo no código-fonte ou enviado ao GitHub.
As variáveis ficam no arquivo local `backend/.env` (ignorado pelo `.gitignore`), baseadas no template `backend/.env.example`.

> **Atenção:** Sempre envolva as senhas entre **aspas duplas (`"..."`)** no arquivo `.env`, pois senhas que contêm o caractere `#` (como a da unidade `VM`) são interpretadas como comentário pelo `dotenv` se estiverem sem aspas.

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

## 3. Fluxo de Funcionamento no Back-end (`iportAuthService.js`)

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
            A->>A: Salva token em cache por unidade até expirar
            A-->>C: Retorna accessToken
        else Erro de autenticação (HTTP 400 / 401)
            I-->>A: { error, error_description }
            A-->>C: Lança erro detalhando unidade e motivo HTTP
        end
    end
```

---

## 4. Como Executar o Teste de Autenticação

### Opção 1: Via Script de Terminal (Recomendado)
1. Preencha as credenciais no arquivo `backend/.env` (com as senhas entre aspas duplas).
2. Execute no terminal:
   ```bash
   npm run test:auth --prefix backend
   ```
3. O script testará cada unidade configurada e exibirá o resultado sem expor a senha ou o token completo no terminal.

### Opção 2: Via Endpoint da API Local
Com o servidor rodando (`npm run dev`), faça uma requisição `POST` para `http://localhost:3000/api/auth/token`:
```json
{
  "unidade": "VM",
  "forceRefresh": true
}
```

---

## 5. Registro de Testes no Ambiente de Homologação

| Data | Unidade Testada | Resultado | Detalhes / Observações Técnicas |
| :--- | :--- | :--- | :--- |
| 02/11/2026 | Estrutura / Validação Local | ✅ Sucesso | Serviço `iportAuthService.js` e script `npm run test:auth` validados. |
| 02/11/2026 | `VM`, `COPISI`, `TIPA` | ⚠️ Bloqueio (`HTTP 400: invalid_client`) | Faltava o cabeçalho `Authorization: Basic` do Manual de Solicitação de Token. |
| 11/11/2026 | `VM`, `COPISI` e `TIPA` | ✅ **SUCESSO (`HTTP 200 OK` nas 3 unidades)** | Após aplicar o cabeçalho `Basic aVBvcnRTb2x1dGlvbnNfQXBpX1BhZHJhbzpzZWNyZXQ=`, `scope=offline_access` e envolver a senha com `#` entre aspas no `.env`, todas as 3 unidades (`VM`, `COPISI` e `TIPA`) autenticaram e retornaram `Bearer Token` válido (`expires_in: 3600`). |
