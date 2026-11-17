import { createSearchParams, useNavigate } from 'react-router-dom';
import Button from '../../components/Button/Button.jsx';
import Field from '../../components/Field/Field.jsx';
import styles from './ProjectSearch.module.css';

/**
 * Buscador de la portada (patrón de ecommerce: buscador arriba). Lleva a Explorar con la búsqueda en la URL y en
 * la vista Lista: `/proyectos?q=turnos&vista=lista` (decisión 65). Quien escribió un texto busca proyectos que lo
 * nombren: la lista muestra cuáles son, con su título y su descripción, y el mapa solo diría cuántos hay en cada
 * provincia. Sin texto lleva a `/proyectos` (nunca a `?q=` vacío), como el enlace a Explorar de la cabecera: abre en
 * la vista por defecto del ancho (la Lista en el celular, el Mapa desde 48em; decisión 74). Es un <form> con rol de búsqueda; el envío lo resuelve el enrutador, sin recargar la página.
 *
 * El texto se busca en el título y en la descripción del proyecto (filtro `q` de GET /proyectos): la ayuda lo dice,
 * así nadie espera que encuentre un colectivo o una provincia. El filtro por provincia (`?provincia=` de GET
 * /proyectos, X-05) ya existe, pero se elige en Explorar con su chip: la portada no tiene campo de provincia.
 *
 * Props
 * - `conAyuda`  agrega «No hace falta cuenta para mirar.» a la ayuda. Solo tiene sentido sin sesión.
 */
export default function ProjectSearch({ conAyuda = false }) {
  const navigate = useNavigate();

  function buscar(evento) {
    evento.preventDefault();
    const texto = String(new FormData(evento.currentTarget).get('q') ?? '').trim();
    navigate(
      texto ? `/proyectos?${createSearchParams({ q: texto, vista: 'lista' })}` : '/proyectos'
    );
  }

  return (
    <form
      className={styles.buscador}
      action="/proyectos"
      method="get"
      role="search"
      aria-label="Buscar proyectos"
      onSubmit={buscar}
    >
      <Field
        etiqueta="¿Qué querés buscar?"
        type="search"
        name="q"
        placeholder="Ej.: biblioteca, turnos, huerta"
        autoComplete="off"
        maxLength={100}
        ayuda={
          conAyuda
            ? 'Se busca en el título y la descripción de cada proyecto. No hace falta cuenta para mirar.'
            : 'Se busca en el título y la descripción de cada proyecto.'
        }
      />
      <Button type="submit" variante="principal" anchoCompleto>
        Buscar proyectos
      </Button>
    </form>
  );
}
