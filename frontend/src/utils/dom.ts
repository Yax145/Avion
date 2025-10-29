export function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, any> = {}, children: (Node | string)[] = []) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'class') node.className = String(v);
    else if (k.startsWith('on') && typeof v === 'function') (node as any)[k.toLowerCase()] = v;
    else node.setAttribute(k, String(v));
  });
  children.forEach(c => node.append(c instanceof Node ? c : document.createTextNode(c)));
  return node;
}

export function qs<T extends Element = Element>(sel: string, root: Document | Element = document) { const x = root.querySelector(sel); if (!x) throw new Error(`No match for ${sel}`); return x as T; }
export function qsa<T extends Element = Element>(sel: string, root: Document | Element = document) { return Array.from(root.querySelectorAll(sel)) as T[]; }
