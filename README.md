# Operations API (Node + AWS-first)

> Objetivo: expor `POST /operations` idempotente, persistindo resultados e evitando processamento duplicado mesmo com concorrencia. Codigo focado em clareza; nao precisa rodar.

## Abordagem
- **Stack**: Node/Express apenas como expressao da logica; em AWS real, API Gateway + Lambda com o mesmo handler e DynamoDB como armazenamento.
- **Separacao de responsabilidades**: `routes` (I/O HTTP), `services` (regras de idempotencia), `repositories` (DynamoDB), `validation` (inputs), `config` (ambiente), `db` (cliente). Facilita teste e evolucao.
- **Idempotencia e concorrencia**: DynamoDB `PutItem` com `ConditionExpression attribute_not_exists(external_id)` garante que apenas a primeira escrita de um `external_id` seja aceita; se outra requisicao chegar (retry ou corrida), retornamos o registro ja persistido.
- **Persistencia**: Tabela DynamoDB `operations` com chave primaria `external_id` (PK). Campos sugeridos: `amount` (Number), `currency` (String), `status` (String), `processed_at` (ISO timestamp). TTL opcional para limpar historico de idempotencia.
- **Modelo de falha**: Erros de validacao retornam 400. Conflitos de idempotencia retornam 200 com `idempotent: true`. Erros inesperados retornam 500.

## Infra as code (SAM)
- Template em `infrastructure/template.yaml` cria DynamoDB e Lambda + API Gateway para `POST /operations`.
- Billing mode pay-per-request para simplicidade; TTL desativado mas já configurado para ligacao futura.
- Variaveis de ambiente propagam `OPERATIONS_TABLE` para o handler.

## Fluxo do endpoint
1. Valida `external_id` (string), `amount` (number) e `currency` (USD|EUR|BRL).
2. Monta `operation` com status `processed` e `processed_at` timestamp.
3. Tenta `Put` condicional na tabela. Se passar, responde 201.
4. Se ocorrer `ConditionalCheckFailedException`, faz `Get` e retorna 200 com a operacao existente (idempotente).

## Escala e resiliencia
- **DynamoDB**: idempotencia via condicao evita locks e funciona bem sob alta concorrencia. Usar chave bem distribuida (`external_id` fornecido pelo chamador). Ajustar RCU/WCU provisionado ou on-demand.
- **Lambda/API Gateway**: sem estado; pode escalar horizontalmente. Configurar timeouts curtos e retries no cliente apenas para erros 5xx.
- **Filas e retriable work**: para processamento assinc mais pesado, publicar em SQS FIFO com deduplication id (o `external_id`), mantendo ordem e deduplicacao sem custo extra. DLQ para eventos envenenados.
- **Observabilidade**: CloudWatch Logs e métricas (5xx, latencia, taxa de condicional falha). Alarmes em erro e throttling.
- **Recuperacao**: reprocessar mensagens a partir da fila ou reemitir com o mesmo `external_id` para manter idempotencia.

## Trade-offs
- **DynamoDB condicional** vs. cache/bloqueio: opcao escolhida evita coordenacao externa e funciona sob concorrencia; custo é a dependência no throughput da tabela.
- **API Gateway + Lambda** vs. ECS/EC2: Lambda reduz operacao e escala automaticamente; ECS daria mais controle de rede/latencia mas exige gestao de capacidade.
- **On-demand** vs. provisionado** (DynamoDB): on-demand simplifica custo inicial; provisionado com auto-scaling pode ser mais barato em trafego previsivel.

## Como testar (opcional)
1. Definir variaveis: `AWS_REGION`, `OPERATIONS_TABLE=operations`.
2. Subir uma tabela DynamoDB (ou DynamoDB Local) com PK `external_id` (String).
3. `npm install` e `npm start` (ou `npm run dev`); enviar `POST http://localhost:3000/operations` com body:
```json
{
  "external_id": "op-123",
  "amount": 1250.50,
  "currency": "USD"
}
```
Repetir com o mesmo `external_id` deve retornar 200 e `idempotent: true`.
4. Para empacotar via SAM: `sam build` e `sam deploy --guided` usando `infrastructure/template.yaml`.

## Arquivos principais
- `src/app.js`: boot Express e registra rotas.
- `src/handler.js`: wrapper para Lambda via serverless-express (API Gateway).
- `src/routes/operationsRoutes.js`: entrada HTTP e serializacao de respostas.
- `src/services/operationsService.js`: regra de idempotencia e montagem da operacao.
- `src/repositories/operationsRepository.js`: escrita condicional e leitura no DynamoDB.
- `src/validation/operation.js`: validacao basica do payload.
- `package.json`: dependencias e script de start para referencia.

## Futuras melhorias
- Validacao com JSON Schema (Ajv) e lista completa de moedas.
- TTL ou tabela de idempotencia separada para controlar retencao.
- Circuit breaker e retries exponenciais no client DynamoDB.
- Tracing distribuido (X-Ray) e metricas customizadas por status/idempotencia.
