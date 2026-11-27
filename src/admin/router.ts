import { useEffect, useState } from 'preact/hooks';

/**
 * Rutas del panel con hash (#/productos, #/productos/borguir-doble…): el sitio es estático,
 * así que no hace falta configurar redirecciones en el servidor.
 */
export type Route =
  | { name: 'products' }
  | { name: 'product'; id: string | null }
  | { name: 'toppings' }
  | { name: 'categories' }
  | { name: 'promos' }
  | { name: 'business' }
  | { name: 'more' };

const SECTIONS: Record<string, Route> = {
  toppings: { name: 'toppings' },
  categorias: { name: 'categories' },
  promos: { name: 'promos' },
  negocio: { name: 'business' },
  mas: { name: 'more' },
};

export function parseRoute(hash: string): Route {
  const [section = '', param] = hash.replace(/^#\/?/, '').split('/');
  if (section === 'productos' && param) {
    return { name: 'product', id: param === 'nuevo' ? null : decodeURIComponent(param) };
  }
  return SECTIONS[section] ?? { name: 'products' };
}

export const navigate = (path: string): void => {
  window.location.hash = path;
};

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parseRoute(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
