// Typst in the browser: takes the data files and options of one book, gives back its PDF.
import { createTypstCompiler, loadFonts, wrapper } from './vendor/typst.mjs';

const FONTS = ['EBGaramond-Regular.otf', 'EBGaramond-SemiBold.otf', 'EBGaramond-Italic.otf', 'EBGaramond-SemiBoldItalic.otf', 'Cinzel-Regular.ttf', 'Cinzel-Bold.ttf', 'LibertinusSerif-Regular.otf',
  'LibertinusSerif-Semibold.otf', 'CharisSIL-Regular.ttf', 'CharisSIL-Bold.ttf'];
const at = p => new URL(p, import.meta.url).href;

const ready = (async () => {
  const compiler = createTypstCompiler();
  const [layout] = await Promise.all([
    fetch(at('book.typ')).then(r => r.text()),
    compiler.init({
      getWrapper: async () => wrapper,
      getModule: () => ({ module_or_path: at('vendor/typst.wasm') }),
      beforeBuild: [loadFonts(FONTS.map(f => at('fonts/' + f)), { assets: false })],
    }),
  ]);
  return { compiler, layout };
})();
ready.then(() => postMessage({ ready: true }), e => postMessage({ error: String(e) }));

onmessage = async ({ data: { files, inputs } }) => {
  try {
    const { compiler, layout } = await ready;
    await compiler.resetShadow();
    compiler.addSource('/book.typ', layout);
    for (const [path, text] of Object.entries(files)) compiler.mapShadow(path, new TextEncoder().encode(text));
    const r = await compiler.compile({ mainFilePath: '/book.typ', format: 1, inputs, diagnostics: 'unix' });
    if (!r.result) throw new Error((r.diagnostics || ['no PDF']).join('\n'));
    postMessage({ pdf: r.result }, [r.result.buffer]);
  } catch (e) {
    postMessage({ error: String(e.message || e) });
  }
};
