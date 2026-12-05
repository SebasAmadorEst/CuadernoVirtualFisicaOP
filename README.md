# Cuaderno Interactivo de Óptica · Física III

Cuaderno digital para estudiar óptica geométrica y ondulatoria mediante teoría, ejemplos resueltos, diagramas, imágenes editoriales y simulaciones. Reúne la ley de Snell, reflexión interna total, espejos y fenómenos de interferencia en una experiencia de navegación con formato de libro.

Es una aplicación web estática: no necesita backend, base de datos, instalación de paquetes ni proceso de compilación.

## 1. Objetivo y alcance

El cuaderno conecta tres formas de aprendizaje:

1. **Conceptual:** modelos de rayos, reflexión, refracción, índice de refracción y formación de imágenes.
2. **Cuantitativa:** ecuaciones, convenciones de signos, ejercicios resueltos y comprobaciones físicas.
3. **Experimental:** laboratorios virtuales para explorar Snell, Fresnel, espejos planos y curvos e interferencia.

El contenido se centra en interfaces planas entre medios transparentes y en espejos esféricos bajo la aproximación paraxial, salvo cuando se discuten explícitamente sus límites.

## 2. Características principales

### Experiencia de cuaderno

- Portada visual, índice navegable y 20 páginas de contenido.
- Pliegos de dos páginas en escritorio y páginas individuales en pantallas pequeñas.
- Botones de navegación, selector de página, accesos al inicio y al final.
- Navegación con teclado y gestos táctiles.
- Diseño adaptable y control de pantalla completa.

### Contenido e interactividad

- Teoría, diagramas SVG, imágenes editoriales, tablas y ejemplos resueltos.
- Línea de tiempo de la óptica y tema de óptica ondulatoria: interferencia, difracción y polarización.
- Laboratorio de Snell integrado, con medios personalizables y registro de mediciones.
- Laboratorio externo de Snell con análisis de Fresnel, polarización y exportación CSV.
- Simulador integrado de espejos cóncavos y convexos con trazado de rayos en Canvas.
- Laboratorio independiente de espejos planos, cóncavos, convexos y parabólicos, con resultados en LaTeX, registro y exportación CSV.
- Simulación de doble rendija con controles de longitud de onda, separación y distancia a pantalla.
- Fórmulas del cuaderno y de los laboratorios presentadas mediante MathJax a partir de notación LaTeX.
- Ejercicios resueltos y cuestionario autocorregible.
- Glosario y referencias recomendadas.

## 3. Recorrido de las páginas

| Página | Contenido |
|---|---|
| Portada | Cubierta del cuaderno |
| 1 | Índice y ruta de aprendizaje |
| 2 | Naturaleza de la luz y óptica geométrica |
| 3 | Reflexión y convenciones angulares |
| 4 | Rapidez e índice de refracción |
| 5 | Ley de Snell-Descartes |
| 6 | Laboratorio virtual de Snell |
| 7 | Reflexión interna total y ángulo crítico |
| 8 | Dispersión, color y prismas |
| 9 | Geometría de los espejos esféricos |
| 10 | Ecuación del espejo, aumento y foco |
| 11 | Cinco posiciones del objeto en un espejo cóncavo |
| 12 | Espejo convexo e imágenes virtuales |
| 13 | Simulador interactivo de espejos |
| 14 | Trazado de rayos y lectura de imágenes |
| 15 | Aplicaciones, aberración esférica y límites del modelo |
| 16 | Ejercicios resueltos |
| 17 | Práctica y autoevaluación |
| 18 | Glosario, formulario y referencias |
| 19 | Línea de tiempo de la óptica |
| 20 | Óptica ondulatoria: interferencia, difracción y polarización |

## 4. Laboratorios y simuladores

### Laboratorio de Snell integrado

Está en la página 6 e incluye:

- Selección de medios o ingreso de índices personalizados.
- Control del ángulo de incidencia.
- Cálculo del ángulo transmitido y del ángulo crítico.
- Diagrama dinámico de rayos incidente, reflejado y refractado.
- Registro, consulta y reinicio de mediciones.
- Comparación de ambos lados de la ley de Snell.

### Laboratorio avanzado de Snell

Abre `laboratorio-snell.html` desde el botón superior del cuaderno o desde la página 6. Incluye:

- Control de medios, longitud de onda, polarización e intensidad incidente.
- Diagrama óptico y gráfica de reflectancia s, p y no polarizada.
- Cálculos de Fresnel, ángulo de Brewster y reflexión interna total.
- Registro de mediciones y generación de una serie automática de ángulos.
- Ajuste lineal, comparación con el valor teórico y exportación de datos CSV.
- Enlace para volver al cuaderno.

### Simulador de espejos

En la página 13 se puede alternar entre espejo cóncavo y convexo y ajustar distancia focal, distancia y altura del objeto. El diagrama Canvas muestra los rayos principales, la posición y naturaleza de la imagen y el aumento calculado.

### Laboratorio de espejos y ondas
Abre `laboratorio-espejos.html` desde el índice o desde la página 13. Permite:

- Alternar entre espejos planos, cóncavos, convexos y parabólicos; ajustar \(f\), \(d_o\) y \(h_o\) cuando corresponde.
- Explorar seis configuraciones predefinidas, ver el trazado y observar \(d_i\), \(m\), \(h_i\) y la clasificación de la imagen.
- Registrar configuraciones, compararlas en una tabla y exportarlas a CSV.
- Comparar la ecuación del espejo curvo con el caso plano \(d_i=-d_o,\ m=+1\).
- Cambiar la longitud de onda, separación entre rendijas y distancia a la pantalla para explorar las franjas de doble rendija.
- Consultar las ecuaciones ópticas renderizadas desde LaTeX.

## 5. Modelo físico y convenciones

- Las expresiones matemáticas del cuaderno y los laboratorios se escriben en LaTeX y se presentan con MathJax.
- La refracción se calcula con la ley de Snell: \(n_1\sin\theta_1=n_2\sin\theta_2\).
- El laboratorio avanzado usa una aproximación de Cauchy para modelar la dispersión de algunos materiales. Los índices personalizados permanecen fijos.
- Los coeficientes de Fresnel distinguen polarización s y p. En el modelo ideal no absorbente, la reflectancia y transmitancia satisfacen \(R+T=1\).
- La reflexión interna total requiere que la luz pase de un medio de mayor índice a uno de menor índice y que supere el ángulo crítico.
- En los espejos se usa la convención cartesiana indicada en la página 9: \(f>0\) para cóncavo y \(f<0\) para convexo; el signo de la distancia de imagen distingue imágenes reales y virtuales.
- El espejo plano cumple \(d_i=-d_o\) y \(m=+1\). La ecuación del espejo y \(f=\frac{R}{2}\) corresponden a espejos esféricos bajo la aproximación paraxial; el espejo parabólico concentra rayos paralelos en su foco ideal.
- Para doble rendija, la separación entre máximos se aproxima por \(\Delta y=\frac{\lambda L}{d}\) cuando los ángulos son pequeños.

Los modelos son simulaciones educativas; no representan una medición de laboratorio real ni incorporan todas las pérdidas, imperfecciones o aberraciones de un sistema óptico.

## 6. Arquitectura y estructura de archivos

La aplicación usa HTML semántico, CSS y JavaScript nativo. Canvas dibuja los simuladores; los archivos SVG presentan los diagramas geométricos.

```text
Fisica3OP/
├── index.html
├── laboratorio-snell.html
├── laboratorio-espejos.html
├── README.md
├── css/
│   ├── laboratorio-espejos.css
│   ├── laboratorio-snell.css
│   ├── notebook.css
│   └── styles.css
├── js/
│   ├── app.js
│   ├── laboratorio-espejos.js
│   └── laboratorio-snell.js
└── imagenes/
    ├── portada.png
    ├── plantilla_contenido.png
    ├── plantilla_contenido.webp
    ├── laboratorio-optica-ai.jpg
    ├── *.svg
    └── *.png
```

### Módulos principales

- **`js/app.js`:** navegación del libro, selector de páginas, controles, laboratorio integrado de Snell, simulador de espejos y cuestionario.
- **`js/laboratorio-snell.js`:** cálculos ópticos, diagramas y gráficas Canvas, mediciones, regresión y exportación CSV.
- **`js/laboratorio-espejos.js`:** modelos de espejos, trazado Canvas, interferencia de doble rendija, registro y exportación CSV.
- **`css/styles.css`:** estilos generales del cuaderno.
- **`css/notebook.css`:** páginas, pliegos, navegación y diseño adaptable.
- **`css/laboratorio-snell.css`:** presentación del laboratorio externo.
- **`css/laboratorio-espejos.css`:** presentación del laboratorio de espejos.

## 7. Recursos visuales

Las imágenes editoriales complementan las páginas 2–10, 12 y 14. Incluyen escenas sobre reflexión especular y difusa, ondas en medios, refracción, fibras ópticas y espejos.

Los diagramas SVG son la referencia para interpretar la geometría de los rayos. La página 11 ya contiene los cinco casos del espejo cóncavo y la página 13 ofrece el simulador dinámico. El laboratorio externo conserva su imagen de fondo original.

## 8. Instalación y ejecución

No se requiere instalar dependencias ni compilar el proyecto.

### Apertura directa

Abre `index.html` en un navegador moderno. El cuaderno y sus simuladores funcionan localmente. Las ecuaciones se renderizan con MathJax y requieren conexión a Internet; las tipografías externas también cargan desde Google Fonts.

### Servidor local opcional

Desde la carpeta `Fisica3OP/`, ejecuta:

```bash
python3 -m http.server 8000
```

Luego abre `http://localhost:8000/`. Servir el proyecto por HTTP facilita la revisión de enlaces y recursos locales.

## 9. Verificación recomendada

### Sintaxis JavaScript

Si Node.js está instalado:

```bash
node --check js/app.js
node --check js/laboratorio-snell.js
node --check js/laboratorio-espejos.js
```

### Revisión manual

- Abrir el cuaderno y recorrer páginas en escritorio y móvil.
- Cambiar los controles del laboratorio de Snell y registrar mediciones.
- Probar reflexión interna total y la exportación CSV en el laboratorio avanzado.
- Cambiar el tipo y los parámetros del espejo en el simulador.
- Abrir `laboratorio-espejos.html`, probar los seis preajustes y los cuatro tipos de espejo, cambiar los parámetros de onda, registrar configuraciones y exportar el CSV.
- Revisar el cuestionario, los enlaces entre laboratorio y cuaderno y el modo de pantalla completa.
- Confirmar que las imágenes y los diagramas se carguen.

## 10. Consideraciones de mantenimiento

- Mantén los nombres y rutas relativas de los recursos dentro de `imagenes/`, `css/` y `js/`.
- Al agregar una página, actualiza `index.html`, la navegación generada por `app.js` y esta documentación.
- Los diagramas SVG deben conservarse como referencia geométrica precisa; las imágenes editoriales son complementarias.
- El proyecto no incluye backend, gestor de paquetes, service worker ni instalación PWA.
