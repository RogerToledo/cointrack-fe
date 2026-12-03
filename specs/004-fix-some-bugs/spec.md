# Spec Frontend: Correção de Bugs (Financiamento e Consolidação em Ganhos)

## 1. Objetivo

Ajustar a experiência de pagamento de compras do tipo **Financiamento** para permitir o lançamento do valor efetivamente pago e da data real de pagamento, além de despoluir a tela e o seletor de **Ganhos** consolidando os registros de **Cofrinho** e **Transferências** com atalhos diretos para seus respectivos extratos.

---

## 2. Bug 1: Pagamento de Parcelas de Financiamento (Valor Estimado vs. Valor Pago)

### Contexto
Financiamentos (como tabela SAC) possuem parcelas decrescentes ao longo do tempo. Como o sistema não calcula automaticamente essa amortização, o usuário precisa informar quanto realmente pagou no ato da baixa.

### Requisitos de UI / UX
* **Ação de Pagar Compra (`tipo = Financiamento`):**
  * Ao clicar em **Pagar** em uma compra/parcela do tipo **Financiamento**, o sistema **não deve** efetivar a baixa diretamente.
  * Deve abrir um **Modal de Confirmação de Pagamento** contendo:
    * **Valor Estimado** *(somente leitura / informativo, se aplicável para referência do usuário)*.
    * **Valor Pago:** Campo monetário em `R$` obrigatório (`> 0`), podendo vir pré-preenchido com o valor estimado para facilitar o ajuste.
    * **Data de Pagamento:** Seletor/máscara de data no formato `dd/mm/YYYY` obrigatório (padrão: data atual).
    * **Botões:** **Cancelar** e **Confirmar Pagamento**.
* **Exibição na Listagem / Detalhes de Compras:**
  * Exibir de forma clara o **Valor Estimado** (`estimated_amount`) e, após o pagamento, o **Valor Pago** (`amount`) junto à **Data de Pagamento** (`payment_date`).
* **Compras que não são Financiamento:**
  * Mantêm o fluxo atual de pagamento sem alteração.

---

## 3. Bug 2: Despoluição de Ganhos e Navegação para Extratos

### Contexto
Hoje cada movimentação individual de **Cofrinho** (e **Transferências**) gera um registro na listagem/select de **Ganhos**, poluindo a seleção e dificultando a busca de receitas reais.

### Requisitos de UI / UX
* **Ordenação e Exibição na Tela de Ganhos:**
  * Renderizar a listagem respeitando a ordenação enviada pelo Backend:
    1. Primeiro, os lançamentos normais da tabela de **Ganhos**.
    2. Por último (ao final da lista), os **2 registros consolidados do mês**: um representando o saldo/somatória de **Cofrinho** e outro de **Transferências**.
* **Ações nos Registros Consolidados (Cofrinho e Transferências):**
  * Nas linhas referentes a **Cofrinho** e **Transferências** dentro da tela de **Ganhos**:
    * Ocultar/desabilitar ações de edição e exclusão direta (já que são registros consolidados).
    * Exibir um botão **Extrato** que redireciona o usuário para a tela correspondente:
      * Registro de **Cofrinho** $\rightarrow$ navega para a tela de **Cofrinho** (preferencialmente já filtrada no mês visualizado).
      * Registro de **Transferências** $\rightarrow$ navega para a tela de **Transferências** (preferencialmente já filtrada no mês visualizado).
* **Select de Ganhos (em outros formulários):**
  * Garantir que o componente de `Select` de Ganhos consuma apenas os ganhos reais (ou não exiba os consolidados de Cofrinho/Transferências, conforme contrato da API).

---

## 4. Critérios de Aceite (Frontend)

* [x] Clicar em pagar uma compra do tipo **Financiamento** abre o modal solicitando **Valor Pago** e **Data de Pagamento**.
* [x] Confirmar o modal envia `amount` (valor pago) e `payment_date` para a API e atualiza a listagem.
* [x] Na tela de **Ganhos**, os ganhos reais aparecem primeiro, seguidos pelos registros consolidados de **Cofrinho** e **Transferências**.
* [x] Os registros de **Cofrinho** e **Transferências** na tela de **Ganhos** exibem o botão **Extrato** e redirecionam corretamente para suas respectivas telas.
* [x] O `Select` de **Ganhos** não fica mais poluído com lançamentos individuais de Cofrinho/Transferências.