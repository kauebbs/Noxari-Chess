# Noxari Chess

App de xadrez para **Android e navegador** (antes chamado Chess Analyzer). Joga contra bots com
personalidade, enfrenta amigos online, organiza torneios e analisa partidas com o **Stockfish 19**,
com um professor (a capivara) explicando cada lance.

A versão web e a versão Android são **o mesmo app**, feito com Expo / React Native. Como as duas usam
o mesmo projeto Firebase, elas se conectam: quem está no navegador entra nas mesmas salas, convites e
torneios de quem está no celular.

## Funcionalidades

- **Análise de partidas** com Stockfish 19, rodando no próprio aparelho ou navegador (sem servidor).
  - Importação por PGN ou direto do **Chess.com** e do **Lichess** pelo nome de usuário.
  - **Escanear tabuleiro**: tire uma foto (ou escolha um print) e a posição vai para o app. Tudo roda
    **no aparelho, sem internet**: um modelo acha os cantos do tabuleiro (dá para ajustar arrastando) e outro
    lê as 64 casas. Antes de analisar dá para corrigir as peças à mão. Treino em `noxari-app/train/`.
  - Classificação de cada lance: brilhante, ótimo, melhor, excelente, bom, livro, imprecisão, erro,
    chance perdida e capivarada.
  - Precisão e rating estimado de cada jogador, gráfico de avaliação e momentos-chave.
  - Revisão lance a lance com o professor explicando o que aconteceu.
  - Variantes livres no tabuleiro, com avaliação do motor.
- **Jogar contra bots**: 20 bots de 400 a 3000, cada um com personalidade, chat e uma "mania" (repertório
  de aberturas próprio). Também dá para escolher qualquer rating no nível livre.
- **Torneios** contra bots e online, em pontos corridos ou mata-mata (com disputa de 3º lugar), e séries
  melhor de 3 e melhor de 5.
- **Imagem para compartilhar** no fim de cada partida e do torneio (vencedor, tabuleiro final, pódio).
- **Jogo online** com amigos por código ou link de convite, inclusive séries e torneios.
- **Treino de aberturas** a partir de um repertório.
- **Voz** opcional para o professor e os bots (voz do próprio aparelho).
- **Versão para computador** no navegador: menu lateral, tabuleiro grande com painel de lances ao lado e
  atalhos de teclado (← → para passar os lances).
- Temas claro e escuro, vários tabuleiros e conjuntos de peças.

## Estrutura do repositório

```text
Noxari-Chess/
├── noxari-app/        App (Android + web): todo o código fica aqui
│   ├── App.tsx
│   ├── src/           telas, componentes, motor, bots, online
│   ├── public/engine/ Stockfish 19 (WebAssembly) usado na versão web
│   ├── firebase/      regras do banco de dados
│   └── ONLINE.md      como funciona o jogo online e a publicação da versão web
└── noxari-web/        Servidor local da versão web (serve o build do app)
    └── server.js
```

## Requisitos

- [Node.js](https://nodejs.org/) 22 ou mais novo (com npm).
- Para o Android: conta no [Expo](https://expo.dev/) e o EAS CLI (`npm install -g eas-cli`).

## Rodar no navegador

```bash
cd noxari-app
npm install

cd ../noxari-web
npm install
npm run web
```

`npm run web` gera a versão web do app e abre o servidor em <http://localhost:3000>.
Para usar outra porta, defina a variável `PORT`.

Durante o desenvolvimento, dá para usar também `npx expo start --web` dentro de `noxari-app`, que
recarrega sozinho a cada mudança.

## Publicar na internet

A versão web é publicada no Firebase Hosting, no mesmo projeto usado pelo jogo online:

```bash
cd noxari-app
npx firebase-tools login     # só na primeira vez
npm run web:deploy
```

O site fica em `https://chess-analyzer-571ad.web.app`. Detalhes (incluindo como fazer os convites
saírem com esse link) estão em [`noxari-app/ONLINE.md`](noxari-app/ONLINE.md).

## Rodar no Android

```bash
cd noxari-app
npm install
eas build --profile development --platform android   # gera o APK de desenvolvimento
npx expo start                                       # liga o app instalado ao seu PC
```

Depois de instalar o APK no celular, abra o app e escaneie o QR code que aparece no terminal.

## Tecnologias

- Expo SDK 58, React Native 0.88 e TypeScript
- react-native-web (versão web)
- Stockfish 19 (stockfish.js, WebAssembly)
- chess.js
- Firebase (login anônimo e Realtime Database)

## Observações

- Precisão e rating estimado são calculados pelo próprio app e não são classificações oficiais.
- O histórico e as configurações ficam salvos em cada aparelho ou navegador. O que é compartilhado
  entre web e Android são as partidas online, os convites e os torneios.

## Autor

Desenvolvido por [kauebbs](https://github.com/kauebbs).

[github.com/kauebbs/Noxari-Chess](https://github.com/kauebbs/Noxari-Chess)

[github.com/kauebbs/Chess-Analyzer](https://github.com/kauebbs/Chess-Analyzer)