import { BasePage } from '../BasePage';
import { Segurado } from '../../data/types';

export class PropostaPage extends BasePage {
  async preencherDadosPessoais(segurado: Segurado): Promise<void> {
    await this.page.getByLabel(/nome completo/i).fill(segurado.nome);
    await this.page.getByLabel(/e-mail/i).fill(segurado.email);
    await this.page.getByLabel(/celular|telefone/i).fill(segurado.celular);
    await this.page.getByLabel(/número/i).fill(segurado.endereco.numero);
    await this.avancar();
  }
}
