export type StatusItem = 'certo' | 'errado' | null;

export interface ChecklistState {
  pecaCorreta: StatusItem;
  item1: StatusItem; // Colarinho e Barbatana
  item2: StatusItem; // Vista e Caseados
  item3: StatusItem; // Punhos e Carcelas
  item4: StatusItem; // Etiqueta Física
}

export type TelaStatus = 'scanner' | 'checklist' | 'sucesso' | 'recusado';

export const NOMES_ITENS: Record<keyof Omit<ChecklistState, 'pecaCorreta'>, string> = {
  item1: 'Colarinho e Barbatana',
  item2: 'Vista e Caseados',
  item3: 'Punhos e Carcelas',
  item4: 'Etiqueta Física de Tamanho',
};