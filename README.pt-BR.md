# electron-vibrakit

**Vibração de iPhone em apps Electron, no trackpad do Mac. Sem precisar do dedo.**

![O app de exemplo: toques, vibrações e navigator.vibrate](Docs/demo.png)

[Read in English](README.md)

O trackpad de um MacBook consegue vibrar como um iPhone. Este pacote leva isso para o Electron, com o [VibraKit](https://github.com/Halqq/VibraKit) fazendo o trabalho: impactos, sucesso e erro, vibrações de toque, os arquivos AHAP do Core Haptics e um `navigator.vibrate` que finalmente faz alguma coisa no Mac.

```js
const haptics = require('electron-vibrakit')

haptics.play('success')
haptics.play('heartbeat', { every: 0.9 })   // até haptics.stop()
```

## Instalar

```sh
npm install https://github.com/Halqq/electron-vibrakit/releases/download/1.0.0/electron-vibrakit-1.0.0.tgz
```

Não há nada para compilar. O mesmo módulo nativo serve para Apple silicon e Intel, e para qualquer versão do Electron.

Para vibrar, precisa de macOS 13 e de um trackpad que clica vibrando: qualquer MacBook com Force Touch, ou Magic Trackpad 2 em diante. **No Windows e no Linux ele instala do mesmo jeito e as chamadas não fazem nada**, então seu código não precisa de `if`.

## Nas suas janelas

No processo principal, no topo do seu arquivo main:

```js
require('electron-vibrakit').expose()
```

Só isso. Não precisa mexer no seu preload, e janelas em sandbox funcionam. Suas páginas passam a ter `haptics`:

```js
botaoSalvar.onclick = async () => {
  const salvou = await salvar()
  haptics.play(salvou ? 'success' : 'error')
}
```

E o `navigator.vibrate`, que o Chromium tem no Mac mas não faz nada, agora vibra, inclusive para as bibliotecas que já o chamam:

```js
navigator.vibrate([80, 60, 80, 60, 300])
```

Ele segue as regras dos navegadores: espera o primeiro clique ou tecla, e só funciona com a página visível. Até 30 ms é um toque, mais forte quanto mais longo, porque é isso que `vibrate(10)` quer dizer em todo lugar.

Janelas com páginas que você não controla devem ter uma sessão própria. Só a sessão padrão recebe a vibração, além das que você pedir com `expose({ session })`.

## O que tocar

**Toques**: `light` `medium` `heavy` `soft` `rigid` `selection` `success` `warning` `error`

**Vibrações**: `accent` `alert` `heartbeat` `quick` `rapid` `sos` `staccato` `symphony` `ring` `knock` `gallop` `riser`

**As suas**, feitas de batidas e zumbidos. Os tempos são em segundos, e o resto vai de 0 a 1:

```js
haptics.play([
  { time: 0, intensity: 1, sharpness: 0.2 },
  { time: 0.1, duration: 1.2, intensity: 0.8, sharpness: 0.3 }
])
```

**Com curvas**, que moldam a vibração enquanto ela toca:

```js
haptics.play({
  events: [{ duration: 1.5, sharpness: 0.2 }],
  curves: [{ parameter: 'intensity', points: [{ time: 0, value: 0 }, { time: 1.5, value: 1 }] }]
})
```

**Arquivos AHAP**, os mesmos dos apps de iPhone. Sons dentro deles são ignorados:

```js
haptics.play(JSON.parse(fs.readFileSync('explosao.ahap', 'utf8')))
```

## Tudo

| No processo principal | |
|---|---|
| `play(padrao, { intensity, every })` | Toca, cortando o que estava tocando. A promessa termina junto com a vibração. `intensity` muda a força, `every` repete a cada tantos segundos |
| `stop()` | |
| `vibrate(padrao)` | Igual ao `navigator.vibrate` |
| `isSupported()` | Se existe um trackpad para vibrar |
| `prepare()` | Acorda o motor, para a primeira vibração não atrasar. O `expose()` já faz isso |
| `expose({ session })` | Dá a vibração para as suas janelas |
| `presets` | Cada vibração pronta como dado, para desenhar, ou mudar e tocar |

Na página, `haptics` tem `play`, `stop`, `vibrate`, `isSupported` e `presets()`, e todos devolvem uma promessa. O que estiver repetindo para sozinho quando a página some.

Com TypeScript, o lado da página vem com `/// <reference types="electron-vibrakit/renderer" />`.

## Empacotar seu app

Funciona dentro de um asar, onde os empacotadores deixam o módulo nativo do lado de fora. Se você empacota o processo principal com webpack, Vite ou esbuild, deixe este pacote de fora com a opção `external`, como qualquer módulo nativo.

## Bom saber

- **Usa um framework privado do macOS.** Uma atualização pode quebrar sem aviso, e a Mac App Store não aceita. Onde não funciona, as chamadas não fazem nada.
- **Testado em uma máquina só, por enquanto**: MacBook Air M1 com macOS 26.2, com Electron 28 e 45. A parte Intel só rodou pelo Rosetta. [Abra uma issue](https://github.com/Halqq/electron-vibrakit/issues) e conte como foi no seu.
- **O motor é um só**, então vale a última vibração pedida, venha da janela que vier.
- Apertar o trackpad já faz um clique. Toque a resposta a esse aperto um instante depois, ou ela some embaixo do clique.
- **Também funciona no Node puro**, sem Electron: um `haptics.play('success')` no fim de um script dá tempo de ser sentido.

Como o motor funciona, com os limites dele, está no [readme do VibraKit](https://github.com/Halqq/VibraKit#under-the-hood) (em inglês).

## Compilar você mesmo

Num Mac com Swift 6, que vem com as ferramentas de linha de comando do Xcode:

```sh
git clone https://github.com/Halqq/electron-vibrakit && cd electron-vibrakit
npm install
npm run build            # o módulo nativo, para os dois tipos de Mac
npm start                # o app da foto
npm test && npm run test:electron
```

Os pacotes anexados às versões são compilados pelo [GitHub Actions](.github/workflows/release.yml), a partir do código que está aqui.

## Licença

[MIT](LICENSE). Sem vínculo com a Apple, nem com o Electron e a OpenJS Foundation. iPhone, Mac, Core Haptics e Force Touch são marcas da Apple Inc.
