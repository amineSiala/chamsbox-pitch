// Démarrage : la présentation, ou la fenêtre présentateur si l'adresse contient ?presenter.
import './styles/tokens.css';
import './styles/base.css';
import './styles/slides.css';
import { bootDeck } from './deck';

// Feuilles de style des modules 3D et présentateur (chargées si elles existent).
import.meta.glob('./styles/three.css', { eager: true });

type PresenterModule = { bootPresenter(root: HTMLElement): void };
const presenterMods = import.meta.glob<PresenterModule>('./presenter/presenter.ts', { eager: true });

const app = document.getElementById('app') as HTMLElement;
const params = new URLSearchParams(location.search);

if (params.has('presenter')) {
  const mod = Object.values(presenterMods)[0];
  if (mod) mod.bootPresenter(app);
  else app.textContent = 'Fenêtre présentateur indisponible dans cette version.';
} else {
  void bootDeck(app);
}
