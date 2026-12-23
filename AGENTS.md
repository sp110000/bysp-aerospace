# Guía para agentes

Lee CLAUDE.md (directiva completa) y NEXT_SESSION.md (punto exacto de continuidad).

```bash
node pruebas.cjs --e2e
```
```bash
pip install -r tools/requirements.txt && python build_c19.py --check && python tools/interferencias_c19.py
```

- Los datos del Cóndor se editan en `projects/condor/registro.js`. Después: `python3 tools/condor_fem.py` y `node tests/condor.test.cjs`.
- Los datos del C19 se editan en `projects/c19/registro.js`.
- Geometría nueva implica revisión nueva e historial.
- Tras cambiar el registro, ejecuta `python tools/cad_c19.py` y después `--check`, `--variante` y `python tools/test_cad_c19.py`.
- No subas la madurez sin la evidencia que pide `core/madurez.js`.
- No inventes precios, medidas ni ensayos. Usa `null`, que se imprime como "Sin dato".
- Fusionar en `main` publica el sitio.
