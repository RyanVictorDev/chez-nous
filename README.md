# Chez Nous

Um café parisiense em 3D, no navegador, pra jogar conversa fora com os amigos.

Dá pra criar um personagem (ou usar uma skin de Minecraft), abrir uma sala pública ou privada, escolher clima e horário, sentar, conversar por texto ou voz e ver YouTube na TV do café.

## Rodar no computador

Não tem build. Basta servir a pasta:

```sh
npx serve .
```

Com `?local` no endereço, as salas funcionam só entre abas do mesmo navegador, o que ajuda nos testes.

## Publicar

É um site estático. Na Vercel, importe o repositório e toque em Deploy, sem mudar as configurações.

## Como funciona

| Arquivo | O que faz |
| --- | --- |
| `js/main.js` | Telas, salas, chat, controles e câmera |
| `js/world.js` | O café, a rua e o rio |
| `js/weather.js` | Céu, chuva, neve, poças e vidro embaçado |
| `js/avatar.js` | Personagens e animações |
| `js/skin.js` | Leitura das skins de Minecraft |
| `js/net.js` | Conexão entre os jogadores |
| `js/voice.js` | Voz ao vivo |
| `js/tv.js` | TV com YouTube sincronizado |
| `js/audio.js` | Sons e música, gerados na hora |

Os jogadores se conectam direto um no outro por WebRTC, com a biblioteca [Trystero](https://github.com/dmotz/trystero) (MIT). Por isso, quem está na mesma sala consegue descobrir o IP dos outros, e em algumas redes a conexão pode falhar.
