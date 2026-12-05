// Legacy text colours are named after paper windows. The surrounding surface
// supplies their semantic meaning so the same helper copy stays readable in
// both the dark world HUD and a light journal card.
import { createContext } from 'react';

const TextSurfaceContext = createContext('paper');
export default TextSurfaceContext;
