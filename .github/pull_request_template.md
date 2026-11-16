## Qué cambia y por qué

<!-- Una o dos frases. Citá el ítem del backlog (N-xxx) o el issue: «Cierra #123». -->

Ítem: N-

## Cómo probarlo

<!-- Pasos para ver el cambio funcionando, y en qué pantalla o variante de /catalogo mirar. -->

1.
2.

## Pantalla lista

Esta lista aplica solo si el PR toca interfaz. Si no la toca, borrá esta sección y escribí «No toca interfaz».

- [ ] Usa solo tokens y componentes del catálogo.
- [ ] Se ve en todos sus estados (`?estado=…` en la maqueta, vista de estados de `/catalogo` en React) con el texto de la ficha, si la pantalla tiene ficha.
- [ ] Ningún texto promete algo que la API no hace.
- [ ] Pasa el chequeo automático a 320, 375, 768, 1280 y 1920 px, en claro y en oscuro: axe sin problemas serios, nada desbordado, controles de 44 px o más y contraste AA.
- [ ] Se puede usar entera con teclado y el foco nunca se pierde.
- [ ] La acción principal se ve sin scroll a 360×640.
- [ ] Se pasó por WAVE, que es la herramienta que cita la cátedra.

## Revisión

- [ ] El chequeo de UI del CI (job `ui`, N-110) está en verde.
- [ ] La vista de estados en `/catalogo` con MSW muestra: con datos, vacío, cargando, error de red, sin permiso y no existe.
- [ ] Si es un PR de pantallas de Tomás o Bruno, Nico revisó la interfaz y la lista de arriba está completa antes de mergear (N-209).

Al cerrar un lote de pantallas hay además una revisión con ojos frescos: otra persona del grupo o el revisor `ux-ui-reviewer`. Las observaciones se marcan como **bloqueante** (se arregla antes de seguir) o **sugerencia**.
