import type { Page } from '@playwright/test';

type Stage = 'Lead' | 'Qualified' | 'Proposal' | 'Won' | 'Lost';

export class DealBoardPage {
  constructor(private readonly page: Page) {}

  goto() {
    return this.page.goto('/deals');
  }

  column(stage: Stage) {
    return this.page.getByRole('region', { name: stage });
  }

  card(title: string) {
    return this.page.getByRole('listitem').filter({ has: this.page.getByRole('link', { name: title }) });
  }

  // Drag with the mouse, as a person would on a computer
  dragTo(title: string, stage: Stage) {
    return this.card(title).dragTo(this.column(stage));
  }

  // The keyboard and phone route: the Stage box on the card
  moveWithSelect(title: string, stage: Stage) {
    return this.page.getByLabel(`Stage of ${title}`).selectOption({ label: stage });
  }
}