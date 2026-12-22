import { byId } from './dom';

/** Datos que la página deja en <script type="application/json" id="page-data">. */
export function readPageData<T>(): T {
  const data: unknown = JSON.parse(byId('page-data', HTMLScriptElement).textContent ?? '');
  return data as T;
}
