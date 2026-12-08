import pool from '../db.js'
import { hashPassword } from '../auth.js'
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'

function perguntarSenha(rotulo) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    return Promise.reject(new Error('Execute este comando em um terminal interativo.'))
  }

  stdout.write(rotulo)
  stdin.setRawMode(true)
  stdin.resume()

  return new Promise((resolve, reject) => {
    let valor = ''
    const finalizar = (erro = null) => {
      stdin.off('data', aoDigitar)
      stdin.setRawMode(false)
      stdin.pause()
      stdout.write('\n')
      if (erro) reject(erro)
      else resolve(valor)
    }
    const aoDigitar = (entrada) => {
      for (const caractere of entrada.toString()) {
        if (caractere === '\u0003') return finalizar(new Error('Operação cancelada.'))
        if (caractere === '\r' || caractere === '\n') return finalizar()
        if (caractere === '\u007f' || caractere === '\b') valor = valor.slice(0, -1)
        else if (caractere >= ' ') valor += caractere
      }
    }
    stdin.on('data', aoDigitar)
  })
}

const prompt = createInterface({ input: stdin, output: stdout })
let exitCode = 1

try {
  const nome = (await prompt.question('Nome do administrador: ')).trim()
  const email = (await prompt.question('E-mail da conta: ')).trim().toLowerCase()
  prompt.close()

  if (nome.length < 2 || nome.length > 120) throw new Error('O nome deve ter de 2 a 120 caracteres.')
  if (email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Informe um e-mail válido.')

  const senha = await perguntarSenha('Senha (mínimo 6 caracteres): ')
  const confirmacao = await perguntarSenha('Confirme a senha: ')
  if (senha.length < 6 || Buffer.byteLength(senha, 'utf8') > 128) {
    throw new Error('A senha deve ter pelo menos 6 caracteres e até 128 bytes.')
  }
  if (senha !== confirmacao) throw new Error('As senhas não conferem.')

  const senhaHash = await hashPassword(senha)
  const [existentes] = await pool.execute('SELECT id FROM usuarios WHERE email = ?', [email])
  if (existentes.length) {
    await pool.execute(
      'UPDATE usuarios SET nome = ?, senha_hash = ?, perfil = ? WHERE id = ?',
      [nome, senhaHash, 'admin', existentes[0].id]
    )
    stdout.write('Conta existente promovida a administrador.\n')
  } else {
    await pool.execute(
      'INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES (?, ?, ?, ?)',
      [nome, email, senhaHash, 'admin']
    )
    stdout.write('Administrador criado.\n')
  }
  exitCode = 0
} catch (error) {
  console.error(error.message || 'Não foi possível criar o administrador.')
} finally {
  prompt.close()
  await pool.end()
  process.exitCode = exitCode
}
