// Servidor da versão web do Noxari Chess.
// A versão web é o MESMO app do celular (pasta ../noxari-app), exportado para o navegador
// com `npm run build`. Por isso as duas versões usam o mesmo Firebase: contas, salas online,
// convites e torneios funcionam entre o navegador e o Android.
const express = require('express');
const path = require('path');
const fs = require('fs');

const PORT = process.env.PORT || 3000;
const SITE = path.join(__dirname, '..', 'noxari-app', 'dist');

const app = express();

app.use(express.static(SITE, { extensions: ['html'] }));

// O app cuida das próprias rotas (ex.: /?jogo=ABC123), então tudo volta para o index.html.
app.use((_req, res) => {
  const index = path.join(SITE, 'index.html');
  if (fs.existsSync(index)) return res.sendFile(index);
  res
    .status(503)
    .type('html')
    .send(
      '<h1>Versão web ainda não gerada</h1>' +
        '<p>Na pasta <code>noxari-web</code>, rode <code>npm run build</code> e depois <code>npm start</code>.</p>'
    );
});

app.listen(PORT, () => {
  console.log(`Noxari Chess (web) em http://localhost:${PORT}`);
  if (!fs.existsSync(path.join(SITE, 'index.html'))) {
    console.log('Aviso: a versão web ainda não foi gerada. Rode "npm run build" antes.');
  }
});
