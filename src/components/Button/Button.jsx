import styles from './Button.module.css';

const VARIANTES = [
  'principal',
  'secundario',
  'sutil',
  'contorno',
  'apoyo',
  'peligro',
  'peligro-lleno',
];

function estaInactivo(valor) {
  return valor === true || valor === 'true';
}

/**
 * Acción de la pantalla: botón (<button>) o, si navega, enlace (<a>) con el mismo estilo.
 * El texto dice qué pasa al tocarlo («Postularme a Frontend», no «Enviar»). Una acción principal por pantalla.
 * Lo distinguen de un StatusPill (U3) el relleno o el contorno de 1,5 px, el alto de 44 a 48 px y el cambio
 * al pasar el puntero: el estado es una píldora fina, sin hover.
 *
 * Props
 * - `variante`   'principal' | 'secundario' (por defecto) | 'sutil' | 'contorno' | 'apoyo' | 'peligro' |
 *                'peligro-lleno'.
 *                · principal: la acción que la pantalla espera (verde lleno).
 *                · secundario: la alternativa («Cancelar», «Volver al inicio»), relleno neutro.
 *                · sutil: la acción liviana junto a un dato («Ver y postularme»), contorno verde (el «tonal»
 *                  de la maqueta).
 *                · contorno: la acción contraria o de apoyo («Rechazar», «Reintentar»), contorno neutro.
 *                · apoyo: acento miel o mostaza, solo para el segundo botón de rol de la portada y del registro.
 *                · peligro: lo que abre una confirmación («Finalizar proyecto»), rojo suave.
 *                · peligro-lleno: la confirmación definitiva dentro del diálogo («Sí, eliminar»), rojo lleno.
 * - `tamano`     'normal' (por defecto, 48 px de alto) | 'chico' (44 px, el mínimo; para tarjetas y filas).
 * - `icono`      nodo React que va antes del texto, p. ej. `icono={<Icon nombre="pin" />}`. Es decorativo: el
 *                botón se entiende por su texto.
 * - `cargando`   la acción está en curso. El botón sigue en su lugar, con el foco y el mismo ancho, no hace nada
 *                al tocarlo y se marca aria-busy y aria-disabled. Va junto con `textoCargando`.
 * - `textoCargando` lo que se ve y se anuncia mientras dura («Enviando postulación…»). Siempre en gerundio y
 *                diciendo qué pasa, sin «Cargando…» suelto.
 * - `anchoCompleto` ocupa todo el ancho de su contenedor (botón principal de un formulario en el celular).
 * - `href`       con `href` se dibuja un <a>. Un enlace no se deshabilita: si la acción no está disponible,
 *                usá un botón.
 * - `as`         componente o etiqueta a dibujar; para el enlace del enrutador: `<Button as={Link} to="/x">`.
 * - `type`       'button' (por defecto) | 'submit' | 'reset'. Solo para el <button>.
 * - `disabled`   deshabilitado nativo: no recibe foco. Solo para lo que no se puede hacer y no hace falta
 *                explicar. Si hay que decir por qué (cupo lleno, decisión 20), usá `aria-disabled="true"` junto
 *                con `aria-describedby` apuntando a la nota: sigue alcanzable con Tab y el clic no hace nada.
 *                Todo botón inactivo (`disabled` o `aria-disabled`) va acompañado de una nota que dice por qué
 *                (lineamientos, sección 4).
 * - `onClick`, `className` y el resto de las props van al elemento.
 *
 * Ejemplos
 *   <Button variante="principal" type="submit" cargando={enviando} textoCargando="Enviando postulación…">
 *     Postularme a Frontend
 *   </Button>
 *   <Button href="/proyectos/12" variante="sutil" tamano="chico">Ver y postularme</Button>
 */
export default function Button({
  variante = 'secundario',
  tamano = 'normal',
  icono,
  cargando = false,
  textoCargando,
  anchoCompleto = false,
  as,
  href,
  type,
  className,
  onClick,
  children,
  ...rest
}) {
  const Etiqueta = as ?? (href === undefined ? 'button' : 'a');
  const variantePedida = VARIANTES.includes(variante) ? variante : 'secundario';
  const inactivo = cargando || estaInactivo(rest['aria-disabled']);

  const propsPorEtiqueta = {};
  if (Etiqueta === 'button') propsPorEtiqueta.type = type ?? 'button';
  if (href !== undefined) propsPorEtiqueta.href = href;
  if (inactivo) propsPorEtiqueta['aria-disabled'] = 'true';
  if (cargando) propsPorEtiqueta['aria-busy'] = 'true';

  function alTocar(evento) {
    // Con aria-disabled el botón sigue recibiendo foco y clics (para que el foco no se pierda): no hace nada.
    if (inactivo) {
      evento.preventDefault();
      return;
    }
    onClick?.(evento);
  }

  const clases = [
    styles.boton,
    cargando && styles.cargando,
    anchoCompleto && styles.completo,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  // Se reservan los dos textos en la misma celda: el botón mide lo mismo ocupado que en reposo.
  const texto =
    textoCargando === undefined ? (
      <span>{children}</span>
    ) : (
      <span className={styles.texto}>
        <span className={cargando ? styles.reserva : undefined} aria-hidden={cargando || undefined}>
          {children}
        </span>
        <span
          className={cargando ? undefined : styles.reserva}
          aria-hidden={cargando ? undefined : true}
        >
          {textoCargando}
        </span>
      </span>
    );

  // El indicador ocupa el lugar del ícono, así el botón no cambia de ancho cuando hay uno.
  const marca = (icono || cargando) && (
    <span className={styles.marca} aria-hidden="true">
      {icono && <span className={cargando ? styles.reserva : undefined}>{icono}</span>}
      {cargando && <span className={styles.giro} />}
    </span>
  );

  return (
    <>
      <Etiqueta
        {...rest}
        {...propsPorEtiqueta}
        className={clases}
        data-variante={variantePedida}
        data-tamano={tamano === 'chico' ? 'chico' : 'normal'}
        onClick={alTocar}
      >
        {marca}
        {texto}
      </Etiqueta>
      {textoCargando !== undefined && (
        <span role="status" className="visually-hidden">
          {cargando ? textoCargando : ''}
        </span>
      )}
    </>
  );
}
