import { LitElement } from 'lit';
import { property } from 'lit/decorators.js';

export class MyElement extends LitElement {
  @property({ type: Number }) duration = Infinity;
  @property({ type: Boolean, attribute: 'is-open', reflect: true }) open;
}

customElements.define('my-element', MyElement);
