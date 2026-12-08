import { test as base, expect } from '@playwright/test';
import { CotacaoFlow } from '../flows/CotacaoFlow';
import { EmissaoFlow } from '../flows/EmissaoFlow';
import { ConsultaFlow } from '../flows/ConsultaFlow';
import { EndossoFlow } from '../flows/EndossoFlow';
import { CancelamentoFlow } from '../flows/CancelamentoFlow';
import { SegurosApi } from '../api/SegurosApi';
import { novoSegurado } from '../data/factories';
import { Segurado } from '../data/types';
import { criarContextoAutocura } from '../utils/resilient-locator';
import { AutomovelCotacaoFlow } from '../flows/produtos/automovel/AutomovelCotacaoFlow';

/**
 * Fixtures: o teste recebe pronto o que precisa, sem "new" e sem setup repetido.
 * ➜ Use SEMPRE este "test" (e não o do @playwright/test) nos specs.
 */
type Fixtures = {
  cotacao: CotacaoFlow;
  emissao: EmissaoFlow;
  consulta: ConsultaFlow;
  endosso: EndossoFlow;
  cancelamento: CancelamentoFlow;
  segurado: Segurado;
  api: SegurosApi;
  automovel: AutomovelCotacaoFlow;
};

type WorkerFixtures = {
  autocuraExecucaoId: string;
};

export const test = base.extend<Fixtures, WorkerFixtures>({
  autocuraExecucaoId: [async ({}, use) => {
    const execucaoId = process.env.AUTOCURA_EXECUCAO_ID;
    if (!execucaoId) throw new Error('ID da execução de autocura ausente; carregue a configuração do Playwright.');
    await use(execucaoId);
  }, { scope: 'worker' }],

  cotacao: async ({ page, autocuraExecucaoId }, use, testInfo) => {
    const autocura = criarContextoAutocura(testInfo, 'cotacao', autocuraExecucaoId);
    await use(new CotacaoFlow(page, autocura));
  },
  emissao: async ({ page, autocuraExecucaoId }, use, testInfo) => {
    const autocura = criarContextoAutocura(testInfo, 'emissao', autocuraExecucaoId);
    await use(new EmissaoFlow(page, autocura));
  },
  consulta: async ({ page, autocuraExecucaoId }, use, testInfo) => {
    const autocura = criarContextoAutocura(testInfo, 'consulta', autocuraExecucaoId);
    await use(new ConsultaFlow(page, autocura));
  },
  endosso: async ({ page, autocuraExecucaoId }, use, testInfo) => {
    const autocura = criarContextoAutocura(testInfo, 'endosso', autocuraExecucaoId);
    await use(new EndossoFlow(page, autocura));
  },
  cancelamento: async ({ page, autocuraExecucaoId }, use, testInfo) => {
    const autocura = criarContextoAutocura(testInfo, 'cancelamento', autocuraExecucaoId);
    await use(new CancelamentoFlow(page, autocura));
  },

  // Massa nova a cada teste
  segurado: async ({}, use) => use(novoSegurado()),

  // Só autentica na API se o teste pedir a fixture "api"
  api: async ({}, use) => {
    const api = await SegurosApi.autenticado('corretor');
    await use(api);
    await api.dispose();
  },

  automovel: async ({ page }, use) => {
    await use(new AutomovelCotacaoFlow(page));
  },
});

export { expect };
