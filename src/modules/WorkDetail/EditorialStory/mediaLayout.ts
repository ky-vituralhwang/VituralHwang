/** Stable layout calculations; no dependency on the currently displayed item. */
export function mediaRatio(value:unknown,custom:unknown):string|undefined {
  if(value==="Custom"&&typeof custom==="number"&&Number.isFinite(custom)&&custom>=.1&&custom<=20)return String(custom);
  if(typeof value==="string"&&/^[1-9]\d*:[1-9]\d*$/.test(value))return value.replace(":"," / ");
  return undefined;
}
function dimension(value:unknown):number|undefined {
  const n=typeof value==="number"?value:typeof value==="string"&&value.trim()?Number(value):NaN;
  return Number.isFinite(n)&&n>0?n:undefined;
}
export function assetRatio(asset:unknown):number|undefined {
  if(!asset||typeof asset!=="object")return undefined;
  const a=asset as Record<string,unknown>;
  const dimensions=(a.dimensions&&typeof a.dimensions==="object"?a.dimensions:a) as Record<string,unknown>;
  const width=dimension(dimensions.width),height=dimension(dimensions.height);
  return width&&height?width/height:undefined;
}
/** Original with multiple slides uses the tallest known asset for a single
 * shared contain frame. With unknown metadata, reserve a 16:9 stage up front.
 * Single assets can retain natural height because they never change slides. */
export function galleryRatio(value:unknown,custom:unknown,ratios:ReadonlyArray<number|undefined>):string|undefined {
  const configured=mediaRatio(value,custom);
  if(configured)return configured;
  if(ratios.length===1)return ratios[0]?String(ratios[0]):undefined;
  if(ratios.length>1&&ratios.every((r):r is number=>typeof r==="number"&&Number.isFinite(r)&&r>0)){
    return String(Math.min(...ratios));
  }
  return "16 / 9";
}
/** For two natural-aspect contained assets, equal height can be achieved
 * without cropping by giving their columns proportional widths. */
export function naturalPairColumns(ratios:ReadonlyArray<number|undefined>):string|undefined {
  if(ratios.length!==2||!ratios.every((r):r is number=>typeof r==="number"&&Number.isFinite(r)&&r>0))return undefined;
  return ratios.map(r=>"minmax(0,"+r+"fr)").join(" ");
}
