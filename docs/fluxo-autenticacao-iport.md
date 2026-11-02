# Fluxo de Autenticação — Ambiente de Homologação iPort (COPI)

Documento referente ao card **`[Back-end] Validar autenticação no ambiente de homologação iPort`** da **Sprint 1**.

---

## 1. Visão Geral do Protocolo
A API de Integração da COPI/iPort utiliza autenticação baseada em **Bearer Token (OAuth2 / IdentityServer)**.
- **URL de Homologação (Token):** `https://hml-autenticacao.copiporto.com.br/identity/connect/token`
- **Método HTTP:** `POST`
- **Formato de Envio:** `application/x-www-form-urlencoded`

### Escopo de Acesso por Empresa (Regra Crítica)
Conforme a página 4 da documentação oficial (*COPI - API Integração de Movimentação Rodoviária - v1.0*):
- Cada token gerado é vinculado **exclusivamente a uma única empresa/unidade** (`COPISI`, `VM` ou `TIPA`).
- Um token gerado para a `COPISI` **não tem permissão** para consultar dados da `VM`.
- **Entrada Rodoviária (`TipoMovimentacao = 1`):** Disponível **somente** para a unidade **VM**.
- **Saída/Expedição Rodoviária (`TipoMovimentacao = 2`):** Disponível para as unidades **COPISI, VM e TIPA**.

---

## 2. Armazenamento Seguro de Credenciais (`.env`)
Nenhuma credencial ou token é salvo no código-fonte ou enviado ao GitHub.
As variáveis ficam no arquivo local `backend/.env` (ignorado pelo `.gitignore`), baseadas no template `backend/.env.example`:

```env
IPORT_AUTH_URL=https://hml-autenticacao.copiporto.com.br/identity/connect/token
IPORT_GRANT_TYPE=password
IPORT_CLIENT_ID=
IPORT_CLIENT_SECRET=
IPORT_SCOPE=

# Credenciais por Unidade
IPORT_VM_USERNAME=seu_usuario_vm
IPORT_VM_PASSWORD=sua_senha_vm

IPORT_COPISI_USERNAME=seu_usuario_copisi
IPORT_COPISI_PASSWORD=sua_senha_copisi

IPORT_TIPA_USERNAME=seu_usuario_tipa
IPORT_TIPA_PASSWORD=sua_senha_tipa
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
        A->>I: POST /identity/connect/token (x-www-form-urlencoded)
        alt Credenciais válidas (HTTP 200)
            I-->>A: { access_token, expires_in, token_type: "Bearer" }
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
1. Preencha as credenciais de homologação no arquivo `backend/.env`.
2. Execute no terminal dentro da pasta `backend/`:
   ```bash
   npm run test:auth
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

## 5. Registro de Testes, Erros e Bloqueios Encontrados
*(Seção atualizada automaticamente durante a execução dos testes no ambiente de homologação)*

| Data | Unidade Testada | Resultado | Detalhes / Observações Técnicas |
| :--- | :--- | :--- | :--- |
| 02/11/2026 | Estrutura / Validação Local | ✅ Sucesso | Serviço `iportAuthService.js` e script `npm run test:auth` validados. |
| 02/11/2026 | `VM`, `COPISI`, `TIPA` | ⚠️ Bloqueio (`HTTP 400: invalid_client`) | O servidor `hml-autenticacao.copiporto.com.br` está acessível e respondeu `HTTP 400: {"error": "invalid_client"}`. Isso confirma que a comunicação de rede com a homologação está funcionando, porém o IdentityServer exige o `client_id` / `client_secret` / `scope` especificados no **Manual de Solicitação de Token** (citado na pág. 4 da doc da API) além do `username` e `password` da empresa. |

