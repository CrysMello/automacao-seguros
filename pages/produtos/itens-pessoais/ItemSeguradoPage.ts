import { BasePage } from '../../BasePage';
import { SelectCustomizado } from '../../../components/SelectCustomizado';
import { ItemSegurado } from '../../../data/types';

/** Tela exclusiva de Itens Pessoais: dados do bem segurado. */
export class ItemSeguradoPage extends BasePage {
  private readonly select = new SelectCustomizado(this.page);

  /** Na cotação: tipo e valor do item (influenciam o prêmio). */
  async preencherCotacao(item: ItemSegurado): Promise<void> {
    await this.select.selecionar('Tipo do item', item.tipo);
    await this.page.getByLabel(/valor do item/i).fill(item.valor.toFixed(2).replace('.', ','));
  }

  /** Na proposta: identificação do bem + nota fiscal. */
  async preencherProposta(item: ItemSegurado): Promise<void> {
    await this.page.getByLabel('Marca').fill(item.marca);
    await this.page.getByLabel('Modelo').fill(item.modelo);
    await this.page.getByLabel(/nota fiscal/i).setInputFiles({
      name: 'nota-fiscal.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\n% nota fiscal de teste\n'),
    });
    await this.avancar();
  }
}
