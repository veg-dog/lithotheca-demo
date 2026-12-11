import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';

/** Open the dossier overlay for any entry id, preserving the current page. */
export function useOpenDossier() {
  const [params, setParams] = useSearchParams();
  return (id: string) => {
    const next = new URLSearchParams(params);
    next.set('s', id);
    setParams(next);
  };
}

/** Navigate to a page and open the dossier there. */
export function useGoTo() {
  const nav = useNavigate();
  const loc = useLocation();
  return (path: string, sid?: string) => nav({ pathname: path, search: sid ? `?s=${sid}` : '' }, { state: { from: loc.pathname } });
}
