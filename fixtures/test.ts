import { test as base, expect } from '@playwright/test';
import { CotacaoFlow } from '../flows/CotacaoFlow';
import { EmissaoFlow } from '../flows/EmissaoFlow';
import { ConsultaFlow } from '../flows/ConsultaFlow';
import { EndossoFlow } from '../flows/EndossoFlow';
import { CancelamentoFlow } from '../flows/CancelamentoFlow';
import { SegurosApi } from '../api/SegurosApi';
import { novoSegurado } from '../data/factories';
import { Segurado } from '../data/types';
import { criarContextoSelfHealing } from '../utils/self-healing';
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
  selfHealingExecucaoId: string;
};

export const test = base.extend<Fixtures, WorkerFixtures>({
  selfHealingExecucaoId: [async ({}, use) => {
    const execucaoId = process.env.SELF_HEALING_EXECUCAO_ID;
    if (!execucaoId) throw new Error('ID da execução de self-healing ausente; carregue a configuração do Playwright.');
    await use(execucaoId);
  }, { scope: 'worker' }],

  cotacao: async ({ page, selfHealingExecucaoId }, use, testInfo) => {
    const selfHealing = criarContextoSelfHealing(testInfo, 'cotacao', selfHealingExecucaoId);
    await use(new CotacaoFlow(page, selfHealing));
  },
  emissao: async ({ page, selfHealingExecucaoId }, use, testInfo) => {
    const selfHealing = criarContextoSelfHealing(testInfo, 'emissao', selfHealingExecucaoId);
    await use(new EmissaoFlow(page, selfHealing));
  },
  consulta: async ({ page, selfHealingExecucaoId }, use, testInfo) => {
    const selfHealing = criarContextoSelfHealing(testInfo, 'consulta', selfHealingExecucaoId);
    await use(new ConsultaFlow(page, selfHealing));
  },
  endosso: async ({ page, selfHealingExecucaoId }, use, testInfo) => {
    const selfHealing = criarContextoSelfHealing(testInfo, 'endosso', selfHealingExecucaoId);
    await use(new EndossoFlow(page, selfHealing));
  },
  cancelamento: async ({ page, selfHealingExecucaoId }, use, testInfo) => {
    const selfHealing = criarContextoSelfHealing(testInfo, 'cancelamento', selfHealingExecucaoId);
    await use(new CancelamentoFlow(page, selfHealing));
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
