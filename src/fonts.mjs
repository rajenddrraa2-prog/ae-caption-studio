import fs from 'node:fs/promises';
import path from 'node:path';

export const FONT_FILES = {
  'montserrat-900-normal': path.resolve('./node_modules/@fontsource/montserrat/files/montserrat-latin-900-normal.woff2'),
  'montserrat-900-italic': path.resolve('./node_modules/@fontsource/montserrat/files/montserrat-latin-900-italic.woff2'),
  'anton-400-normal': path.resolve('./node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2'),
  'bebas-400-normal': path.resolve('./node_modules/@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2'),
  'poppins-800-normal': path.resolve('./node_modules/@fontsource/poppins/files/poppins-latin-800-normal.woff2'),
  'poppins-900-normal': path.resolve('./node_modules/@fontsource/poppins/files/poppins-latin-900-normal.woff2'),
  'poppins-900-italic': path.resolve('./node_modules/@fontsource/poppins/files/poppins-latin-900-italic.woff2'),
};

export async function buildEmbeddedFontCss() {
  const b64 = {};
  for (const [key, filePath] of Object.entries(FONT_FILES)) {
    b64[key] = (await fs.readFile(filePath)).toString('base64');
  }
  return `
    @font-face { font-family: 'Montserrat'; font-weight: 900; font-style: normal; src: url(data:font/woff2;base64,${b64['montserrat-900-normal']}) format('woff2'); }
    @font-face { font-family: 'Montserrat'; font-weight: 900; font-style: italic; src: url(data:font/woff2;base64,${b64['montserrat-900-italic']}) format('woff2'); }
    @font-face { font-family: 'Anton'; font-weight: 400; font-style: normal; src: url(data:font/woff2;base64,${b64['anton-400-normal']}) format('woff2'); }
    @font-face { font-family: 'Bebas Neue'; font-weight: 400; font-style: normal; src: url(data:font/woff2;base64,${b64['bebas-400-normal']}) format('woff2'); }
    @font-face { font-family: 'Poppins'; font-weight: 800; font-style: normal; src: url(data:font/woff2;base64,${b64['poppins-800-normal']}) format('woff2'); }
    @font-face { font-family: 'Poppins'; font-weight: 900; font-style: normal; src: url(data:font/woff2;base64,${b64['poppins-900-normal']}) format('woff2'); }
    @font-face { font-family: 'Poppins'; font-weight: 900; font-style: italic; src: url(data:font/woff2;base64,${b64['poppins-900-italic']}) format('woff2'); }
  `;
}

export function buildServedFontCss() {
  return `
    @font-face { font-family: 'Montserrat'; font-weight: 900; font-style: normal; src: url('/fonts/montserrat-900-normal.woff2') format('woff2'); }
    @font-face { font-family: 'Montserrat'; font-weight: 900; font-style: italic; src: url('/fonts/montserrat-900-italic.woff2') format('woff2'); }
    @font-face { font-family: 'Anton'; font-weight: 400; font-style: normal; src: url('/fonts/anton-400-normal.woff2') format('woff2'); }
    @font-face { font-family: 'Bebas Neue'; font-weight: 400; font-style: normal; src: url('/fonts/bebas-400-normal.woff2') format('woff2'); }
    @font-face { font-family: 'Poppins'; font-weight: 800; font-style: normal; src: url('/fonts/poppins-800-normal.woff2') format('woff2'); }
    @font-face { font-family: 'Poppins'; font-weight: 900; font-style: normal; src: url('/fonts/poppins-900-normal.woff2') format('woff2'); }
    @font-face { font-family: 'Poppins'; font-weight: 900; font-style: italic; src: url('/fonts/poppins-900-italic.woff2') format('woff2'); }
  `;
}
