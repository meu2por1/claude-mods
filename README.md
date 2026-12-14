# claude-mods

Mods do Claude Code.

## Prompt Master

Reescreve e melhora o seu prompt antes de enviar ao Claude.

- **Botão ✨ Prompt Master** (na faixa acima da caixa de prompt): reescreve o rascunho e devolve na caixa para você revisar e enviar.
- **Botão Auto: ON/OFF**: com o modo ligado, todo prompt digitado é reescrito sozinho antes de ir ao modelo (comandos `/` e mensagens com menos de 8 palavras, como "sim" ou "ok", passam intactos; se a reescrita falhar, vai o original).
- **Comando** `/prompt-master <texto>` reescreve e coloca na caixa; `/prompt-master auto on|off` liga/desliga o modo automático.

Cada reescrita é uma chamada extra ao Sonnet e entra no custo da sessão.

### Instalar

No prompt de uma sessão no terminal:

```
/plugin install prompt-master --marketplace meu2por1/claude-mods
```

Pelo shell:

```bash
claude plugin install prompt-master --marketplace meu2por1/claude-mods
```

No app desktop: clique no **+** ao lado da caixa de prompt → **Plugins** → **Add marketplace** com `meu2por1/claude-mods` → **Add plugin**.

Responda `y` para adicionar o marketplace e escolha o escopo **user** para valer em todas as sessões.

Repositório privado: a máquina precisa ter credencial git do GitHub (chave SSH, ou `gh auth login` e depois `gh auth setup-git`).
