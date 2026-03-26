export class InteractionPrompt {
  private container: HTMLElement;
  private nameElement: HTMLElement;
  private actionElement: HTMLElement;
  private _isVisible = false;

  constructor() {
    this.container = this.createUI();
    this.nameElement = this.container.querySelector('.prompt-name')!;
    this.actionElement = this.container.querySelector('.prompt-action')!;
    document.getElementById('ui-root')!.appendChild(this.container);
  }

  private createUI(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'interaction-prompt';
    container.innerHTML = `
      <span class="prompt-icon">🪓</span>
      <div class="prompt-text">
        <span class="prompt-name">Tree</span>
        <span class="prompt-action">[E] Chop Tree</span>
      </div>
    `;

    const style = document.createElement('style');
    style.textContent = `
      .interaction-prompt {
        position: fixed;
        bottom: 120px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        align-items: center;
        gap: 12px;
        background: rgba(0, 0, 0, 0.75);
        padding: 12px 20px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.2);
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.15s ease, transform 0.15s ease;
        z-index: 100;
      }

      .interaction-prompt.visible {
        opacity: 1;
        pointer-events: auto;
      }

      .interaction-prompt::before {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: 8px;
        padding: 1px;
        background: linear-gradient(135deg, rgba(255,255,255,0.2), rgba(255,255,255,0.05));
        -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        -webkit-mask-composite: xor;
        mask-composite: exclude;
        animation: pulse 2s ease-in-out infinite;
      }

      @keyframes pulse {
        0%, 100% { opacity: 0.5; }
        50% { opacity: 1; }
      }

      .prompt-icon {
        font-size: 28px;
      }

      .prompt-text {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .prompt-name {
        font-size: 14px;
        font-weight: 600;
        color: #fff;
      }

      .prompt-action {
        font-size: 12px;
        color: rgba(255, 255, 255, 0.7);
      }

      .prompt-action::first-letter {
        color: #ffd700;
      }
    `;
    document.head.appendChild(style);

    return container;
  }

  /**
   * Shows the interaction prompt with the specified text
   */
  show(name: string, action: string): void {
    if (!this._isVisible) {
      this._isVisible = true;
      this.container.classList.add('visible');
    }
    this.nameElement.textContent = name;
    this.actionElement.textContent = `[E] ${action}`;
  }

  /**
   * Hides the interaction prompt
   */
  hide(): void {
    if (this._isVisible) {
      this._isVisible = false;
      this.container.classList.remove('visible');
    }
  }

  get isVisible(): boolean {
    return this._isVisible;
  }
}
