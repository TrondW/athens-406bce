// The slabs of the present cut: figure and ground are one stone, the paint a thin glaze (pipeline/reliefs/carve.py, one_stone).
// Only these are set out. A place that asks for another gets a kindred one of these, or stays empty until its own is cut again.
// Written by pipeline/reliefs/pack.py from the marks in assets/reliefs/reliefs.json.
export const cutSlabs=new Set(['armed-dancers','basket-dancers','grave-mirror','horos-agora','maenads','owl-olive','well-dancers']);
/** Friezes of the temples and the owl on its column are carved by other rules. */
export const isCut=name=>cutSlabs.has(name)||name==='owl'||name.startsWith('frieze-')||name.startsWith('pf-')||name.startsWith('statue:');
