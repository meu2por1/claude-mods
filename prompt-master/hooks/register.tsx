import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Status } from '../types'

const auto = atom({ plugin: 'prompt-master', key: 'auto' } as const, false)
const status = atom({ plugin: 'prompt-master', key: 'status' } as const, 'idle' as Status)
const note = atom({ plugin: 'prompt-master', key: 'note' } as const, '')

// Mensagens com menos palavras que isto não são reescritas no modo Auto.
const MIN_WORDS = 8

const SYSTEM = `Você é o Prompt Master: um engenheiro de prompts sênior.
Reescreva o prompt do usuário para que um agente de código (Claude Code) o execute melhor.
Regras:
- Mantenha o idioma do original (português do Brasil por padrão) e a intenção exata. Nunca invente requisitos, dados, nomes ou valores.
- Estruture com clareza: Objetivo, Contexto (só o que o usuário deu), Requisitos/Restrições, Entregável esperado, Critério de pronto.
- Deixe explícito o que estava implícito; se faltar informação crítica, inclua no fim uma linha "Se faltar dado, pergunte antes de: ..." em vez de inventar.
- Preserve literalmente caminhos de arquivo, código, URLs, comandos e menções a @arquivos.
- Seja conciso: sem floreio, sem explicar o que mudou.
Responda APENAS com o prompt reescrito, sem aspas, sem preâmbulo.`

async function rewrite($: EngineInterface, text: string): Promise<string | undefined> {
  const r = await $.model.complete({
    model: 'sonnet',
    system: SYSTEM,
    prompt: `<prompt_original>\n${text}\n</prompt_original>`,
    maxTokens: 2000,
  })
  if (r.isAnswered && r.text.trim()) return r.text.trim()
  return undefined
}

async function improveDraft($: EngineInterface): Promise<void> {
  if ((await read($, status)) === 'busy') return
  const box = await $.prompt.read()
  const text = box.text.trim()
  if (!text) {
    $.ui.toast('Prompt Master: escreva algo na caixa primeiro')
    return
  }
  if (text.startsWith('/')) {
    $.ui.toast('Prompt Master: comandos / não são reescritos')
    return
  }
  await update($, status, () => 'busy' as Status)
  await update($, note, () => '')
  try {
    const better = await rewrite($, text)
    if (!better) {
      await update($, status, () => 'error' as Status)
      await update($, note, () => 'sem resposta do modelo; prompt mantido')
      return
    }
    await $.prompt.fill({ text: better, mode: 'replace' })
    await update($, status, () => 'idle' as Status)
    await update($, note, () => 'reescrito: revise e envie')
  } catch {
    await update($, status, () => 'error' as Status)
    await update($, note, () => 'falhou; prompt mantido')
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'prompt-master',
      description: 'Reescreve um prompt (/prompt-master <texto>) ou liga/desliga o modo automático (/prompt-master auto on|off)',
    })
    return next(e)
  })

  on('command.run', { command: 'prompt-master' }, async ($, e) => {
    const args = e.args.trim()
    const m = args.match(/^auto\s*(on|off)?$/i)
    if (m) {
      const on_ = m[1] ? m[1].toLowerCase() === 'on' : !(await read($, auto))
      await update($, auto, () => on_)
      return { text: `Prompt Master automático: ${on_ ? 'LIGADO (todo prompt é reescrito antes de enviar)' : 'DESLIGADO'}` }
    }
    if (!args) {
      return { text: 'Uso: /prompt-master <seu prompt>  ·  /prompt-master auto on|off  ·  ou use o botão ✨ Prompt Master acima da caixa' }
    }
    const better = await rewrite($, args)
    if (!better) return { text: 'Prompt Master: o modelo não respondeu; tente de novo.' }
    await $.prompt.fill({ text: better, mode: 'replace' })
    return { text: 'Prompt reescrito e colocado na caixa. Revise e envie.' }
  })

  // Modo automático: reescreve o que a pessoa digitou antes de ir ao modelo.
  on('prompt.submit', async ($, e, next) => {
    const isPerson = e.origin.kind === 'composer' || e.origin.kind === 'bridge'
    const text = e.text.trim()
    // Respostas curtas ("sim", "ok", "agora não") passam sem reescrita.
    const isShort = text.split(/\s+/).filter(Boolean).length < MIN_WORDS
    if (!isPerson || e.isMeta || e.command || !text || isShort || text.startsWith('/') || !(await read($, auto))) {
      return next(e)
    }
    await update($, status, () => 'busy' as Status)
    let better: string | undefined
    try {
      better = await rewrite($, text)
    } catch {
      better = undefined
    }
    await update($, status, () => 'idle' as Status)
    await update($, note, () => (better ? 'último prompt enviado reescrito' : 'falhou; enviado o original'))
    return next(better ? { ...e, text: better } : e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const { Box, Button, Text } = $.ui.resolve(e)
    const isAuto = await read($, auto)
    const st = await read($, status)
    const msg = await read($, note)

    return (
      <Box>
        <Button
          key="pm"
          variant="primary"
          label={st === 'busy' ? '⏳ Reescrevendo…' : '✨ Prompt Master'}
          onPress={() => improveDraft($)}
        />
        <Text> </Text>
        <Button
          key="auto"
          label={isAuto ? 'Auto: ON' : 'Auto: OFF'}
          onPress={() => update($, auto, v => !v)}
        />
        {msg ? <Text dimColor> {msg}</Text> : null}
      </Box>
    )
  })
}
