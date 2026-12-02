# Web SAHP

## 1. Publicar la web
1. Crea un repositorio en GitHub y sube `index.html` y `data.json` (a la raíz).
2. Settings → Pages → Source: `main` / root. En unos minutos tendrás la web en `https://tuusuario.github.io/repo/`.

## 2. Editar contenido
Todo el contenido está en `data.json`. Añade secciones en `secciones` y textos en `entradas`.

## 3. Bot de Discord (comandos `/añadir` y `/borrar`)
1. Crea la aplicación en https://discord.com/developers/applications, añade un bot e invítalo con el scope `applications.commands` + `bot`.
2. Crea un token de GitHub (Fine-grained) con permiso **Contents: Read and write** solo para tu repo.
3. En `bot/`: copia `.env.example` a `.env`, rellénalo, y ejecuta `npm install` y `npm start` (Node 20+).
4. Si cambias las secciones en `data.json`, actualiza también `SECCIONES` en `bot/index.js`.

Nunca subas `.env` a GitHub. El bot necesita estar encendido (VPS, Railway, tu PC…) para responder a los comandos.
