// Piezas del teléfono que en la demo hace el navegador.
export const useFonts = () => [true, null] as const;
export const StatusBar = () => null;
export const Inter_400Regular = 0, Inter_600SemiBold = 0, Inter_700Bold = 0, BricolageGrotesque_800ExtraBold = 0;
const m = new Map<string, string>();
export default { getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v); }, removeItem: async (k: string) => { m.delete(k); } };

const cargar = (src: string) => new Promise<HTMLImageElement>((si, no) => { const i = new Image(); i.onload = () => si(i); i.onerror = () => no(new Error('No se pudo leer la foto.')); i.src = src; });
export const launchImageLibraryAsync = (_?: object) => new Promise<{ canceled: boolean; assets: { uri: string; width: number; height: number }[] }>((si, no) => {
  const e = document.createElement('input'); e.type = 'file'; e.accept = 'image/*';
  e.oncancel = () => si({ canceled: true, assets: [] });
  e.onchange = () => { const f = e.files?.[0]; if (!f) return si({ canceled: true, assets: [] }); const uri = URL.createObjectURL(f); cargar(uri).then((i) => si({ canceled: false, assets: [{ uri, width: i.naturalWidth, height: i.naturalHeight }] }), no); };
  e.click();
});
export const SaveFormat = { JPEG: 'jpeg' };
export const reducidas = new Map<string, Blob>();
export const ImageManipulator = { manipulate(uri: string) {
  let tam: { width?: number; height?: number } = {};
  return { resize(t: typeof tam) { tam = t; }, renderAsync: async () => ({ saveAsync: async (_: object) => {
    const i = await cargar(uri), e = tam.width ? tam.width / i.naturalWidth : tam.height ? tam.height / i.naturalHeight : 1, c = document.createElement('canvas');
    c.width = i.naturalWidth * e; c.height = i.naturalHeight * e; c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height);
    const b = await new Promise<Blob>((si) => c.toBlob((x) => si(x!), 'image/jpeg', 0.8)), id = `demo-foto:${crypto.randomUUID()}`; reducidas.set(id, b); URL.revokeObjectURL(uri); return { uri: id };
  } }) };
} };
