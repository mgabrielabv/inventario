# Verificación móvil — Ivoria (ronda 2, Fase 2)

Generado: 2026-12-03T22:27:35.061Z. Se recorrieron 10 viewports × 2 temas × 14 rutas sobre el HTML único con `file://` y Chrome sin cabecera, con `hasTouch: true` en teléfono/tablet y puntero fino en escritorio.

## Resumen por viewport

| Viewport | Dispositivo | Claro | Oscuro | Desborde máx. | Objetivos <44 px | Campos <16 px | CLS máx. |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 320x568 | Teléfono pequeño | 2/14 rutas con hallazgos | 2/14 rutas con hallazgos | 0 px | 6 | 0 | 0.0000 |
| 360x740 | Android | 2/14 rutas con hallazgos | 2/14 rutas con hallazgos | 0 px | 6 | 0 | 0.0000 |
| 390x844 | iPhone | 2/14 rutas con hallazgos | 2/14 rutas con hallazgos | 0 px | 6 | 0 | 0.0000 |
| 412x915 | Android grande | 2/14 rutas con hallazgos | 2/14 rutas con hallazgos | 0 px | 6 | 0 | 0.0000 |
| 430x932 | iPhone grande | 2/14 rutas con hallazgos | 2/14 rutas con hallazgos | 0 px | 6 | 0 | 0.0000 |
| 844x390 | Apaisado | 2/14 rutas con hallazgos | 2/14 rutas con hallazgos | 0 px | 6 | 0 | 0.0000 |
| 768x1024 | Tablet | 2/14 rutas con hallazgos | 2/14 rutas con hallazgos | 0 px | 6 | 0 | 0.0000 |
| 820x1180 | Tablet grande | 2/14 rutas con hallazgos | 2/14 rutas con hallazgos | 0 px | 6 | 0 | 0.0000 |
| 1280x800 | Escritorio | 2/14 rutas con hallazgos | 2/14 rutas con hallazgos | 0 px | 6 | 0 | 0.0000 |
| 1440x900 | Escritorio grande | 2/14 rutas con hallazgos | 2/14 rutas con hallazgos | 0 px | 6 | 0 | 0.0000 |

## Hallazgos confirmados

| ID | Archivo / selector | Problema | Viewports | Severidad | Estado |
| --- | --- | --- | --- | --- | --- |
| M2 | interactivos compartidos | Objetivos táctiles < 44 px | 320x568, 360x740, 390x844, 412x915, 430x932, 844x390, 768x1024, 820x1180, 1280x800, 1440x900 | alta | Confirmado en 40 combinaciones: 320x568|light|pedido (a.public-brand «Ivoria, volver al inicio»); 320x568|light|seguimiento (a.public-brand «Ivoria, volver al inicio»); 320x568|dark|pedido (a.public-brand «Ivoria, volver al inicio») |

## Análisis estático de CSS

```json
{
  "breakpoints": [
    360,
    479,
    480,
    481,
    767,
    768,
    1023,
    1024,
    1280,
    1281
  ],
  "vh100": 4,
  "safeAreaUses": 5,
  "hoverRules": 78,
  "hoverRulesGuarded": 75,
  "fsUi": "16",
  "colorLiteralsOutsideTokens": "ver check:palette"
}
```

## Errores, peticiones externas y problemas

- Errores de consola/página: **0**
- Peticiones externas (sin contar las fotos importadas): **0**
- Problemas que hicieron fallar la auditoría: **1**
- Hallazgo M2 sin corregir

Las capturas de la matriz representativa están en `docs/capturas/movil/`. El detalle por ruta y tema está en `docs/verificacion-movil.json`.
