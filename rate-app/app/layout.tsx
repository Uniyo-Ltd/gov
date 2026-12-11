import type {ReactNode} from 'react';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '../../src/rate-study/studio.css';
import '../../public/mp-directory/sprint-tokens.css';
import '../../src/rate-study/surfaces.css';
export const metadata={title:'Rate Study — Project hiring calculator',description:'Compare a direct independent hire and an agency-managed project with transparent assumptions.'};
export default function Layout({children}:{children:ReactNode}){return <html lang="en"><body>{children}</body></html>}
