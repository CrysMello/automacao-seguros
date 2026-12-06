import { BasePage } from '../../BasePage';
import { SelectCustomizado } from '../../../components/SelectCustomizado';
import { Beneficiario } from '../../../data/types';
import { formatarData } from '../../../utils/formatadores';

/** Tela exclusiva de Saúde: inclusão de beneficiário (dependente) no endosso. */
export class BeneficiarioPage extends BasePage {
  private readonly select = new SelectCustomizado(this.page);

  async incluir(b: Beneficiario): Promise<void> {
    await this.page.getByRole('button', { name: /adicionar beneficiário/i }).click();
    await this.page.getByLabel(/nome do beneficiário/i).fill(b.nome);
    await this.page.getByLabel(/cpf do beneficiário/i).fill(b.cpf);
    await this.page.getByLabel(/nascimento do beneficiário/i).fill(formatarData(b.dataNascimento));
    await this.select.selecionar('Parentesco', b.parentesco);
  }
}
