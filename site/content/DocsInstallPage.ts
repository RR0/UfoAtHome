import { DocsSection } from "./DocsSection.js"
import { Licence } from "../Licence.js"
import type { PageMeta, Said, SiteLanguage } from "../SitePage.js"

/**
 * Getting the sources: cloning, running, testing and building UFO@home, and rebuilding its data. It used to close the documentation hub;
 * it is one of the ways to extend UFO@home, for whoever wants to change its code rather than add a module beside it (see DocsModulesPage).
 */
export class DocsInstallPage extends DocsSection {

  readonly meta: PageMeta = {
    slug: "docs/install",
    navLabel: { en: "Sources", fr: "Sources", es: "Código fuente", it: "Sorgenti" },
    title: { en: "Getting the sources", fr: "Installer les sources", es: "Obtener el código fuente", it: "Ottenere i sorgenti" },
    description: {
      en: "Clone UFO@home, run it locally, test it, build its bundles and rebuild its data from their public sources.",
      fr: "Cloner UFO@home, le lancer localement, le tester, construire ses bundles et reconstruire ses données depuis leurs sources publiques.",
      es: "Clonar UFO@home, ejecutarlo localmente, probarlo, construir sus bundles y reconstruir sus datos a partir de sus fuentes públicas.",
      it: "Clonare UFO@home, eseguirlo in locale, testarlo, costruirne i bundle e ricostruirne i dati dalle loro fonti pubbliche."
    },
    asideFromNav: true
  }

  private readonly lede: Said<string> = {
    en: "To debug a behaviour, change something, or take this code and make it your own.",
    fr: "Pour déboguer un comportement, changer quelque chose, ou partir de ce code et en faire le vôtre.",
    es: "Para depurar un comportamiento, cambiar algo, o partir de este código y hacerlo tuyo.",
    it: "Per fare il debug di un comportamento, cambiare qualcosa, o partire da questo codice e farlo tuo."
  }

  render(language: SiteLanguage): string {
    return this.hero(language, this.meta.title, this.lede) + `
<section class="band">
  <div class="wrap prose-wide">
    <h2>${({ en: "Clone and run", fr: "Cloner et lancer", es: "Clonar y ejecutar", it: "Clonare ed eseguire" })[language]}</h2>
    <pre><code>git clone https://github.com/RR0/UfoAtHome.git
npm install
npm run dev          # ${({
      en: "local demo, Vite dev server",
      fr: "démo locale, serveur de développement Vite",
      es: "demo local, servidor de desarrollo Vite",
      it: "demo locale, server di sviluppo Vite"
    })[language]}
npm test             # vitest
npm run build:all    # ${({
      en: "the three embed bundles",
      fr: "les trois bundles d'intégration",
      es: "los tres bundles de integración",
      it: "i tre bundle di integrazione"
    })[language]}</code></pre>

    <h2>${({ en: "Rebuilding the data", fr: "Reconstruire les données", es: "Reconstruir los datos", it: "Ricostruire i dati" })[language]}</h2>
    <p>${({
      en: `The catalogues are generated, not committed by hand: <code>npm run build:stars</code> (HYG),
         <code>npm run build:comets</code> (JPL Horizons), <code>npm run build:novae</code> (AAVSO
         light curves and the historical supernovae) and <code>npm run build:satellites</code>
         (CelesTrak's SATCAT) each rebuild theirs from its public source, so the data is reproducible
         as well as readable. <code>npm run build:tle</code> reduces a local copy of Laurent Chabin's
         orbital element archive (<a href="https://ufowaves.org/gp/my_tles/">ufowaves.org</a>) to the
         weekly files served under <code>/tle/</code>.`,
      fr: `Les catalogues sont engendrés, pas saisis à la main : <code>npm run build:stars</code> (HYG),
         <code>npm run build:comets</code> (JPL Horizons), <code>npm run build:novae</code> (les
         courbes AAVSO et les supernovae historiques) et <code>npm run build:satellites</code>
         (le SATCAT de CelesTrak) reconstruisent chacun le sien depuis sa source publique : les données
         sont donc reproductibles, et pas seulement lisibles. <code>npm run build:tle</code> transforme une copie
         locale de l'archive d'éléments orbitaux de Laurent Chabin
         (<a href="https://ufowaves.org/gp/my_tles/">ufowaves.org</a>) en fichiers hebdomadaires,
         servis sous <code>/tle/</code>.`,
      es: `Los catálogos se generan, no se escriben a mano: <code>npm run build:stars</code> (HYG),
         <code>npm run build:comets</code> (JPL Horizons), <code>npm run build:novae</code> (las
         curvas de luz de la AAVSO y las supernovas históricas) y <code>npm run build:satellites</code>
         (el SATCAT de CelesTrak) reconstruyen cada uno el suyo a partir de su fuente pública, de modo que
         los datos son reproducibles además de legibles. <code>npm run build:tle</code> reduce una copia
         local del archivo de elementos orbitales de Laurent Chabin
         (<a href="https://ufowaves.org/gp/my_tles/">ufowaves.org</a>) a los ficheros semanales
         servidos en <code>/tle/</code>.`,
      it: `I cataloghi sono generati, non scritti a mano: <code>npm run build:stars</code> (HYG),
         <code>npm run build:comets</code> (JPL Horizons), <code>npm run build:novae</code> (le
         curve di luce dell'AAVSO e le supernove storiche) e <code>npm run build:satellites</code>
         (il SATCAT di CelesTrak) ricostruiscono ciascuno il proprio dalla sua fonte pubblica, così che
         i dati sono riproducibili oltre che leggibili. <code>npm run build:tle</code> riduce una copia
         locale dell'archivio di elementi orbitali di Laurent Chabin
         (<a href="https://ufowaves.org/gp/my_tles/">ufowaves.org</a>) ai file settimanali
         serviti sotto <code>/tle/</code>.`
    })[language]}</p>
    <h2>${({ en: "Contributing", fr: "Contribuer", es: "Contribuir", it: "Contribuire" })[language]}</h2>
    <p>${({
      en: `These pages are the reference. The <a href="https://github.com/RR0/UfoAtHome#readme">README</a>
         says what contributing takes: installing, rebuilding the data, testing, debugging, releasing;
         the reasoning behind each choice is in the code comments. Everything is ${Licence.mit()} — see <a href="/faq/">the FAQ</a> for what that lets you do.`,
      fr: `Ces pages sont la référence. Le <a href="https://github.com/RR0/UfoAtHome#readme">README</a>
         dit ce qu'il faut pour contribuer : installer, reconstruire les données, tester, déboguer,
         publier ; le raisonnement derrière chaque choix est dans les commentaires du code. Tout est en ${Licence.mit()} : <a href="/faq/">la FAQ</a> dit ce que cela vous
         permet de faire.`,
      es: `Estas páginas son la referencia. El <a href="https://github.com/RR0/UfoAtHome#readme">README</a>
         dice lo que hace falta para contribuir: instalar, reconstruir los datos, probar, depurar, publicar;
         el razonamiento detrás de cada decisión está en los comentarios del código. Todo está bajo ${Licence.mit()} — consulta <a href="/faq/">las preguntas frecuentes</a> para saber lo que eso te permite.`,
      it: `Queste pagine sono il riferimento. Il <a href="https://github.com/RR0/UfoAtHome#readme">README</a>
         dice cosa serve per contribuire: installare, ricostruire i dati, testare, fare il debug, pubblicare;
         il ragionamento dietro ogni scelta è nei commenti del codice. Tutto è sotto licenza ${Licence.mit()} — vedi <a href="/faq/">le FAQ</a> per sapere cosa ti consente di fare.`
    })[language]}</p>
  </div>
</section>
`
  }
}
