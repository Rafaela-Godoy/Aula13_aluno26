// ============================================================================
// AULA 13 - PROGRAMAÇÃO BACK-END I: INTEGRAÇÃO EXPRESS + SUPABASE
// ALUNO 26 | TEMA: Lavanderia Express (Pedidos)
// ============================================================================

const express = require('express');
const cors = require('cors');
const supabase = require('./supabaseClient');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares essenciais para interpretar JSON no req.body
app.use(cors());
app.use(express.json());

// ----------------------------------------------------------------------------
// [R] READ - Listar todos os pedidos de lavagem
// ----------------------------------------------------------------------------
app.get('/api/lavagens', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('lavagens')
      .select('*')
      .order('id', { ascending: true });

    if (error) return res.status(400).json({ erro: error.message });

    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ erro: 'Falha interna ao buscar pedidos de lavagem.' });
  }
});

// ----------------------------------------------------------------------------
// [C] CREATE - Cadastrar um novo pedido de lavagem
// ----------------------------------------------------------------------------
app.post('/api/lavagens', async (req, res) => {
  try {
    const { cliente, qtd_pecas, valor_total, pronto } = req.body;

    if (!cliente || qtd_pecas === undefined || valor_total === undefined) {
      return res.status(400).json({
        erro: 'Campos obrigatórios: cliente, qtd_pecas e valor_total.'
      });
    }

    const { data, error } = await supabase
      .from('lavagens')
      .insert([{
        cliente,
        qtd_pecas,
        valor_total,
        pronto: pronto !== undefined ? pronto : false
      }])
      .select();

    if (error) return res.status(400).json({ erro: error.message });

    return res.status(201).json({
      mensagem: 'Pedido de lavagem cadastrado com sucesso!',
      lavagem: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Falha interna ao criar pedido de lavagem.' });
  }
});

// ----------------------------------------------------------------------------
// [U] UPDATE TOTAL (PUT) - Substitui todos os dados do pedido pelo ID
// ----------------------------------------------------------------------------
app.put('/api/lavagens/:id', async (req, res) => {
  try {
    const { id } = req.params; // Captura o ID da URL
    const { cliente, qtd_pecas, valor_total, pronto } = req.body;

    // 1. O Porteiro: Validação básica do ID e campos obrigatórios do PUT
    if (isNaN(Number(id))) {
      return res.status(400).json({ erro: 'O ID informado na URL deve ser numérico.' });
    }
    if (!cliente || qtd_pecas === undefined || valor_total === undefined) {
      return res.status(400).json({
        erro: 'No método PUT, envie todos os campos: cliente, qtd_pecas e valor_total.'
      });
    }

    // 2. Execução com Mira Cirúrgica (.eq) + .select() para confirmar alteração
    const { data, error } = await supabase
      .from('lavagens')
      .update({
        cliente,
        qtd_pecas,
        valor_total,
        pronto: pronto !== undefined ? pronto : false
      })
      .eq('id', id) // TRAVA DE SEGURANÇA OBRIGATÓRIA!
      .select();

    if (error) return res.status(400).json({ erro: error.message });

    // 3. O Arquivista: Verifica se algum registro foi realmente encontrado
    if (data.length === 0) {
      return res.status(404).json({
        erro: `Pedido de lavagem com ID ${id} não encontrado para atualização!`
      });
    }

    return res.status(200).json({
      mensagem: 'Pedido de lavagem atualizado por completo (PUT)!',
      lavagem: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ----------------------------------------------------------------------------
// [U] UPDATE PARCIAL (PATCH) - Altera apenas os campos enviados no JSON
// Ideal para o exemplo do exercício: { "valor_total": 75.00, "pronto": true }
// ----------------------------------------------------------------------------
app.patch('/api/lavagens/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const camposParaAtualizar = req.body;

    if (isNaN(Number(id))) {
      return res.status(400).json({ erro: 'ID inválido.' });
    }
    if (!camposParaAtualizar || Object.keys(camposParaAtualizar).length === 0) {
      return res.status(400).json({ erro: 'Envie ao menos um campo no corpo da requisição.' });
    }

    const { data, error } = await supabase
      .from('lavagens')
      .update(camposParaAtualizar)
      .eq('id', id) // TRAVA DE SEGURANÇA OBRIGATÓRIA!
      .select();

    if (error) return res.status(400).json({ erro: error.message });

    if (data.length === 0) {
      return res.status(404).json({ erro: `Pedido de lavagem ID ${id} não encontrado.` });
    }

    return res.status(200).json({
      mensagem: 'Pedido de lavagem atualizado com sucesso (PATCH)!',
      lavagem: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ----------------------------------------------------------------------------
// [D] DELETE CIRÚRGICO - Exclui um pedido cancelado antes da lavagem iniciar
// ----------------------------------------------------------------------------
app.delete('/api/lavagens/:id', async (req, res) => {
  try {
    const { id } = req.params; // Captura o ID da URL

    if (isNaN(Number(id))) {
      return res.status(400).json({ erro: 'O ID deve ser um número válido.' });
    }

    // Executa exclusão garantindo que afete APENAS o ID correto
    const { data, error } = await supabase
      .from('lavagens')
      .delete()
      .eq('id', id) // SEM ISSO, APAGARIA A TABELA INTEIRA!
      .select();    // Retorna a linha apagada para sabermos se ela existia

    if (error) return res.status(400).json({ erro: error.message });

    // Se data vier vazio, o ID não existia no banco
    if (data.length === 0) {
      return res.status(404).json({
        erro: `Pedido de lavagem com ID ${id} não encontrado para exclusão!`
      });
    }

    return res.status(200).json({
      mensagem: 'Pedido de lavagem cancelado e excluído com sucesso!',
      lavagem_apagada: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Falha interna ao excluir pedido.' });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor da Lavanderia Express rodando em http://localhost:${PORT}`);
});
